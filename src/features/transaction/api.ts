import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  Transaction,
  TransactionFilters,
} from "@/features/transaction/types";

export const TRANSACTIONS_PAGE_SIZE = 50;

// Aliases map snake_case columns to the fields of `Transaction`.
const TRANSACTION_COLUMNS =
  "id, userId:user_id, accountId:account_id, type, amount, category, description, date, status, inputMethod:input_method, voiceTranscript:voice_transcript, isFlagged:is_flagged, flagReason:flag_reason, createdAt:created_at, updatedAt:updated_at";

/** One page of transactions, newest first. `page` starts at 0. */
export async function getTransactions(
  supabase: SupabaseClient,
  userId: string,
  filters: TransactionFilters = {},
  page = 0,
) {
  let query = supabase
    .from("transactions")
    .select(TRANSACTION_COLUMNS)
    .eq("user_id", userId);

  if (filters.type) query = query.eq("type", filters.type);
  if (filters.accountId) query = query.eq("account_id", filters.accountId);

  const from = page * TRANSACTIONS_PAGE_SIZE;
  const { data, error } = await query
    .order("date", { ascending: false })
    // Tie-breaker so rows with the same date never move between pages.
    .order("id", { ascending: false })
    .range(from, from + TRANSACTIONS_PAGE_SIZE - 1);

  if (error) throw error;
  return data as Transaction[];
}
