import type { Transaction } from "@/features/transaction/types";
import { useDeleteTransaction } from "@/features/transaction/use-delete-transaction";
import { useConfirm } from "@/providers/confirm-provider";
import { useToast } from "@/providers/toast-provider";

/** Returns `confirmDelete(transaction)`: asks, shows progress, then reports. */
export function useConfirmDeleteTransaction() {
  const confirm = useConfirm();
  const toast = useToast();
  const { mutateAsync } = useDeleteTransaction();

  return async (transaction: Transaction) => {
    // Outside `try`: React Compiler cannot handle `||` inside it.
    const message =
      transaction.description || "This transaction will be removed.";
    try {
      const deleted = await confirm({
        title: "Delete transaction?",
        message,
        confirmLabel: "Delete",
        destructive: true,
        action: () => mutateAsync(transaction.id),
      });
      if (deleted) toast.success("Transaction deleted");
    } catch (error) {
      console.error("Error deleting transaction:", error);
      toast.error("Couldn't delete the transaction. Please try again.");
    }
  };
}
