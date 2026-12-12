import { TransactionFilters } from "@/features/transaction/types";

export const queryKeys = {
  accounts: (userId?: string) => ["accounts", userId] as const,
  /** Prefix of every transactions query (lists and month totals). */
  allTransactions: (userId?: string) => ["transactions", userId] as const,
  transactions: (userId?: string, filters: TransactionFilters = {}) =>
    ["transactions", userId, filters] as const,
  // Starts with "transactions" so invalidating that prefix refreshes it too.
  monthTransactions: (userId: string | undefined, monthStart: string) =>
    ["transactions", userId, "month", monthStart] as const,
  budget: (userId?: string) => ["budget", userId] as const,
};
