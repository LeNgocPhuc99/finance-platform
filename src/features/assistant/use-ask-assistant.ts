import { useUser } from "@clerk/expo";
import { useMutation } from "@tanstack/react-query";
import { addMonths, startOfMonth } from "date-fns";

import { askAssistant } from "@/features/assistant/api";
import { buildContext, contextStart } from "@/features/assistant/context";
import type { ChatMessage } from "@/features/assistant/types";
import { getBudget } from "@/features/budget/api";
import { getTransactionsBetween } from "@/features/transaction/api";
import { useUserStore } from "@/features/user/store";
import { useSupabase } from "@/providers/supabase-provider";

/** `mutate(history)` answers the last message from freshly loaded data. */
export function useAskAssistant() {
  const { user } = useUser();
  const supabase = useSupabase();
  const currency = useUserStore((s) => s.currency);

  return useMutation({
    mutationFn: async (history: ChatMessage[]) => {
      if (!user) throw new Error("Not signed in");
      const now = new Date();

      // Loaded directly, not from the query cache: a failed load must fail the
      // question instead of answering it from missing or old data.
      const [transactions, budget] = await Promise.all([
        getTransactionsBetween(
          supabase,
          user.id,
          contextStart(now).toISOString(),
          addMonths(startOfMonth(now), 1).toISOString(),
        ),
        getBudget(supabase, user.id),
      ]);

      const context = buildContext(transactions, budget, currency, now);
      return askAssistant(supabase, context, history);
    },
  });
}
