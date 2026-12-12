import { useUser } from "@clerk/expo";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { upsertBudget } from "@/features/budget/api";
import { queryKeys } from "@/lib/query/keys";
import { useSupabase } from "@/providers/supabase-provider";

/** Creates or updates the monthly budget; `mutate(amount)` takes a number. */
export function useUpsertBudget() {
  const { user } = useUser();
  const supabase = useSupabase();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (amount: number) => {
      if (!user) throw new Error("Not signed in");
      return upsertBudget(supabase, user.id, amount);
    },
    onSuccess: (budget) => {
      // The mutation already returned the stored row, so show it right away.
      queryClient.setQueryData(queryKeys.budget(user?.id), budget);
    },
  });
}
