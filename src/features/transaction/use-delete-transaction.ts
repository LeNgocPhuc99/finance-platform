import { Alert } from "react-native";

import type { Transaction } from "@/features/transaction/types";

/**
 * Placeholder: asks for confirmation, but does not delete anything yet.
 * TODO: add `deleteTransaction` to `api.ts`, call it from a `useMutation`
 * here, then invalidate `queryKeys.transactions`, `queryKeys.monthTransactions`
 * and `queryKeys.accounts` (the DB trigger updates the account balance).
 */
export function useDeleteTransaction() {
  return (transaction: Transaction) => {
    Alert.alert(
      "Delete transaction?",
      transaction.description || "This transaction will be removed.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            // TODO: run the delete mutation.
          },
        },
      ],
    );
  };
}
