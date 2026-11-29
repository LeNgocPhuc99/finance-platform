import { getCategoryConfig, type CategoryKey } from "@/constants/categories";
import type { Transaction } from "@/features/transaction/types";

export type CategoryTotal = {
  category: CategoryKey;
  amount: number;
  label: string;
  color: string;
};

/** Income, expense and expense per category (largest first). */
export function summarizeTransactions(transactions: Transaction[]) {
  let income = 0;
  let expense = 0;
  const byCategory = new Map<CategoryKey, number>();

  for (const tx of transactions) {
    // Money the user already had is neither income nor expense.
    if (tx.category === "opening_balance") continue;
    if (tx.type === "INCOME") {
      income += tx.amount;
      continue;
    }
    expense += tx.amount;
    byCategory.set(tx.category, (byCategory.get(tx.category) ?? 0) + tx.amount);
  }

  const breakdown: CategoryTotal[] = [...byCategory]
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount]) => {
      const { label, color } = getCategoryConfig(category);
      return { category, amount, label, color };
    });

  return { income, expense, breakdown };
}
