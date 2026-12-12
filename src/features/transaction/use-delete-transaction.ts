import { useUser } from "@clerk/expo";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteTransaction } from "@/features/transaction/api";
import { queryKeys } from "@/lib/query/keys";
import { useSupabase } from "@/providers/supabase-provider";

/** Deletes a transaction; `mutate(transactionId)` takes the id. */
export function useDeleteTransaction() {
  const { user } = useUser();
  const supabase = useSupabase();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (transactionId: string) => {
      if (!user) throw new Error("Not signed in");
      return deleteTransaction(supabase, user.id, transactionId);
    },
    onSuccess: () => {
      // Lists and month totals (chart, budget progress) share this prefix.
      queryClient.invalidateQueries({
        queryKey: queryKeys.allTransactions(user?.id),
      });
      // The DB trigger gave the amount back to the account.
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts(user?.id) });
    },
  });
}
