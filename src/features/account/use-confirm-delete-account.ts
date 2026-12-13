import { useUser } from "@clerk/expo";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  countAccountTransactions,
  deleteAccount,
} from "@/features/account/api";
import type { Account } from "@/features/account/types";
import { queryKeys } from "@/lib/query/keys";
import { useConfirm } from "@/providers/confirm-provider";
import { useSupabase } from "@/providers/supabase-provider";
import { useToast } from "@/providers/toast-provider";

function deleteMessage(name: string, count: number) {
  if (count === 0) return `"${name}" will be removed.`;
  const noun = count === 1 ? "transaction" : "transactions";
  return `"${name}" and its ${count} ${noun} will be permanently deleted.`;
}

/**
 * Returns `confirmDelete(account)`: counts what would be lost, asks, deletes,
 * then reports.
 */
export function useConfirmDeleteAccount() {
  const { user } = useUser();
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const toast = useToast();

  const { mutateAsync } = useMutation({
    mutationFn: (accountId: string) => {
      if (!user) throw new Error("Not signed in");
      return deleteAccount(supabase, user.id, accountId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts(user?.id) });
      // The cascade removed this account's transactions.
      queryClient.invalidateQueries({
        queryKey: queryKeys.allTransactions(user?.id),
      });
    },
  });

  return async (account: Account) => {
    try {
      const count = await countAccountTransactions(supabase, account.id);
      const deleted = await confirm({
        title: "Delete account?",
        message: deleteMessage(account.name, count),
        confirmLabel: "Delete",
        destructive: true,
        action: () => mutateAsync(account.id),
      });
      if (deleted) toast.success("Account deleted");
    } catch (error) {
      console.error("Error deleting account:", error);
      toast.error("Couldn't delete the account. Please try again.");
    }
  };
}
