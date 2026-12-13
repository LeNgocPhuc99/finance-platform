import { buildSearchFilter } from "@/features/transaction/search";
import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  NewTransaction,
  Transaction,
  TransactionFilters,
} from "@/features/transaction/types";

export const TRANSACTIONS_PAGE_SIZE = 50;

// Aliases map snake_case columns to the fields of `Transaction`.
const TRANSACTION_COLUMNS =
  "id, userId:user_id, accountId:account_id, type, amount, category, description, date, status, inputMethod:input_method, voiceTranscript:voice_transcript, isFlagged:is_flagged, flagReason:flag_reason, createdAt:created_at, updatedAt:updated_at";

/** One page of transactions, last added first. `page` starts at 0. */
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

  const search = filters.search?.trim();
  if (search) query = query.or(buildSearchFilter(search));

  const from = page * TRANSACTIONS_PAGE_SIZE;
  const { data, error } = await query
    // By creation, so a backdated receipt still shows up at the top.
    .order("created_at", { ascending: false })
    // Tie-breaker so rows created together never move between pages.
    .order("id", { ascending: false })
    .range(from, from + TRANSACTIONS_PAGE_SIZE - 1);

  if (error) throw error;
  return data as Transaction[];
}

// PostgREST returns at most 1000 rows per request.
const BATCH_SIZE = 1000;

/** Every transaction with `from <= date < to`, newest first (for totals). */
export async function getTransactionsBetween(
  supabase: SupabaseClient,
  userId: string,
  from: string,
  to: string,
) {
  const rows: Transaction[] = [];
  for (let start = 0; ; start += BATCH_SIZE) {
    const { data, error } = await supabase
      .from("transactions")
      .select(TRANSACTION_COLUMNS)
      .eq("user_id", userId)
      .gte("date", from)
      .lt("date", to)
      .order("date", { ascending: false })
      .order("id", { ascending: false })
      .range(start, start + BATCH_SIZE - 1);
    if (error) throw error;
    rows.push(...(data as Transaction[]));
    if (data.length < BATCH_SIZE) return rows;
  }
}

/**
 * Inserts a transaction. The `transactions_apply_balance` trigger updates the
 * account, so the balance must not be touched here.
 */
export async function createTransaction(
  supabase: SupabaseClient,
  payload: NewTransaction,
) {
  const { data, error } = await supabase
    .from("transactions")
    .insert(payload)
    .select(TRANSACTION_COLUMNS)
    .single();

  if (error) throw error;
  return data as Transaction;
}

/**
 * Deletes one transaction. The `transactions_apply_balance` trigger gives the
 * amount back to the account, so the balance must not be touched here.
 */
export async function deleteTransaction(
  supabase: SupabaseClient,
  userId: string,
  transactionId: string,
) {
  const { data, error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", transactionId)
    .eq("user_id", userId)
    .select("id");

  if (error) throw error;
  // RLS or a stale id deletes nothing without an error; report it.
  if (data.length === 0) throw new Error("Transaction not found");
}
