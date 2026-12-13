import type { SupabaseClient } from "@supabase/supabase-js";

import type { Account, AccountInput } from "@/features/account/types";

// Aliases map snake_case columns to the fields of `Account`.
const ACCOUNT_COLUMNS =
  "id, userId:user_id, name, type, balance, isDefault:is_default, createdAt:created_at";

export async function getAccounts(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("accounts")
    .select(ACCOUNT_COLUMNS)
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data as Account[];
}

export async function createAccount(
  supabase: SupabaseClient,
  userId: string,
  { name, type }: AccountInput,
) {
  const { data, error } = await supabase
    .from("accounts")
    .insert({ user_id: userId, name, type, balance: 0, is_default: false })
    .select(ACCOUNT_COLUMNS)
    .single();

  if (error) throw error;
  return data as Account;
}

/** Runs in one database transaction: see `scripts/set-default-account.sql`. */
export async function setDefaultAccount(
  supabase: SupabaseClient,
  accountId: string,
) {
  const { error } = await supabase.rpc("set_default_account", {
    p_account_id: accountId,
  });
  if (error) throw error;
}

export async function updateAccount(
  supabase: SupabaseClient,
  userId: string,
  accountId: string,
  { name, type }: AccountInput,
) {
  const { data, error } = await supabase
    .from("accounts")
    .update({ name, type })
    .eq("id", accountId)
    .eq("user_id", userId)
    .select(ACCOUNT_COLUMNS)
    .single();

  if (error) throw error;
  return data as Account;
}

/** How many transactions deleting the account would also delete. */
export async function countAccountTransactions(
  supabase: SupabaseClient,
  accountId: string,
) {
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("account_id", accountId);

  if (error) throw error;
  return count ?? 0;
}

/**
 * Deletes an account and, by cascade, its transactions. The default account is
 * never deleted: the app always needs one.
 */
export async function deleteAccount(
  supabase: SupabaseClient,
  userId: string,
  accountId: string,
) {
  const { data, error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", accountId)
    .eq("user_id", userId)
    .eq("is_default", false)
    .select("id");

  if (error) throw error;
  // RLS, a stale id or a default account deletes nothing without an error.
  if (data.length === 0) throw new Error("Account not found or is the default");
}
