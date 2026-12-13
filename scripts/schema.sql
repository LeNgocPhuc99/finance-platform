-- Full current schema for Welth. Run this once against a fresh Supabase project.
--
-- Auth: Clerk is configured as a Third-Party Auth provider in the Supabase
-- dashboard, so auth.jwt()->>'sub' resolves to the Clerk user id. No Supabase
-- JWT template is used.

-- ── Users ────────────────────────────────────────────────────────────────

create table users (
  clerk_id text primary key,
  email text not null,
  name text,
  image_url text,
  currency text, -- null until the user completes onboarding
  created_at timestamp with time zone default now()
);

alter table users enable row level security;

create policy "Users can insert own row"
on users for insert
with check (clerk_id = auth.jwt()->>'sub');

create policy "Users can read own row"
on users for select
using (clerk_id = auth.jwt()->>'sub');

create policy "Users can update own row"
on users for update
using (clerk_id = auth.jwt()->>'sub');

-- ── Accounts ─────────────────────────────────────────────────────────────

create table accounts (
  id uuid default gen_random_uuid() primary key,
  user_id text not null references users(clerk_id) on delete cascade,
  name text not null,
  type text not null, -- 'CASH' | 'BANK' | 'CREDIT_CARD' | 'SAVINGS'
  balance numeric not null default 0,
  is_default boolean not null default false,
  created_at timestamp with time zone default now()
);

alter table accounts enable row level security;

create policy "Users can manage own accounts"
on accounts for all
using (user_id = auth.jwt()->>'sub')
with check (user_id = auth.jwt()->>'sub');

-- ── Transactions ─────────────────────────────────────────────────────────

create table transactions (
  id uuid default gen_random_uuid() primary key,
  user_id text not null references users(clerk_id) on delete cascade,
  account_id uuid not null references accounts(id) on delete cascade,
  type text not null, -- 'INCOME' | 'EXPENSE'
  amount numeric not null,
  category text not null,
  description text,
  date timestamp with time zone not null default now(),
  status text not null default 'COMPLETED',
  input_method text not null default 'MANUAL', -- 'MANUAL' | 'RECEIPT_SCAN' | 'VOICE'
  voice_transcript text,
  is_flagged boolean not null default false,
  flag_reason text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table transactions enable row level security;

create policy "Users can manage own transactions"
on transactions for all
using (user_id = auth.jwt()->>'sub')
with check (user_id = auth.jwt()->>'sub');

-- ── Budgets ──────────────────────────────────────────────────────────────
-- One simple monthly budget per user.

create table budgets (
  id uuid default gen_random_uuid() primary key,
  user_id text not null unique references users(clerk_id) on delete cascade,
  amount numeric not null,
  last_alert_sent timestamp with time zone,
  last_alert_threshold numeric, -- last budget-usage % (e.g. 80 or 100) an email was sent for, resets each calendar month
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table budgets enable row level security;

create policy "Users can manage own budget"
on budgets for all
using (user_id = auth.jwt()->>'sub')
with check (user_id = auth.jwt()->>'sub');

-- ── Data API grants ──────────────────────────────────────────────────────
-- New tables in `public` are not exposed automatically; RLS above still
-- decides which rows each user can see.

grant select, insert, update, delete
  on users, accounts, transactions, budgets to authenticated;

-- ── Constraints & indexes ────────────────────────────────────────────────

-- At most one default account per user.
create unique index accounts_one_default on accounts (user_id) where is_default;

-- A transaction can only point at an account owned by the same user.
alter table accounts add constraint accounts_id_user_key unique (id, user_id);
alter table transactions
  add constraint transactions_account_owner_fk
  foreign key (account_id, user_id)
  references accounts (id, user_id) on delete cascade;

create index transactions_user_date on transactions (user_id, date desc);
-- ── Onboarding ───────────────────────────────────────────────────────────

-- Finishes onboarding in ONE transaction: sets the currency, records the
-- starting balance (the balance trigger updates the account). Safe to call again: once
-- the currency is set, nothing is written. Returns the stored currency.
-- SECURITY INVOKER (default), so RLS still applies to the caller.
create or replace function public.complete_onboarding(
  p_currency text,
  p_starting_balance numeric
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user text := auth.jwt()->>'sub';
  v_account uuid;
  v_currency text;
begin
  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception 'invalid currency';
  end if;
  if p_starting_balance is null or p_starting_balance < 0
     or p_starting_balance >= 1000000000000 then
    raise exception 'invalid starting balance';
  end if;

  -- Only the first call matches; the row lock serialises concurrent calls.
  update public.users set currency = p_currency
  where clerk_id = v_user and currency is null;

  if not found then
    select currency into v_currency from public.users where clerk_id = v_user;
    if v_currency is null then
      raise exception 'user not found';
    end if;
    return v_currency;
  end if;

  select id into v_account from public.accounts
  where user_id = v_user and is_default
  limit 1;
  if v_account is null then
    raise exception 'default account not found';
  end if;

  if p_starting_balance > 0 then
    insert into public.transactions
      (user_id, account_id, type, amount, category, description)
    values
      (v_user, v_account, 'INCOME', p_starting_balance, 'opening_balance', 'Starting balance');
    -- accounts.balance is updated by the transactions_apply_balance trigger.
  end if;

  return p_currency;
end;
$$;

revoke execute on function public.complete_onboarding(text, numeric) from public, anon;
grant execute on function public.complete_onboarding(text, numeric) to authenticated;

-- ── Default account ──────────────────────────────────────────────────────

-- Makes one account the default, in ONE transaction, so a user can never be
-- left with zero or two default accounts. Safe to run more than once.
-- SECURITY INVOKER (default), so RLS still applies to the caller.
create or replace function public.set_default_account(p_account_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user text := auth.jwt()->>'sub';
begin
  -- Lock the user's accounts so concurrent calls run one after another.
  perform 1 from public.accounts where user_id = v_user order by id for update;

  if not exists (
    select 1 from public.accounts where id = p_account_id and user_id = v_user
  ) then
    raise exception 'account not found';
  end if;

  -- Unset first: the one-default unique index is checked row by row.
  update public.accounts set is_default = false
  where user_id = v_user and is_default and id <> p_account_id;

  update public.accounts set is_default = true
  where id = p_account_id and user_id = v_user;
end;
$$;

revoke execute on function public.set_default_account(uuid) from public, anon;
grant execute on function public.set_default_account(uuid) to authenticated;

-- ── Balance trigger ──────────────────────────────────────────────────────


-- Keeps accounts.balance equal to the sum of the account's COMPLETED
-- transactions. App code must never add or subtract the balance itself.
-- SECURITY INVOKER (default), so RLS still applies to the caller.
create or replace function public.apply_transaction_to_balance()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Undo the old row, then apply the new one: covers edits of amount, type,
  -- status and account.
  if tg_op in ('UPDATE', 'DELETE') then
    if old.status = 'COMPLETED' then
      update public.accounts
      set balance = balance - case old.type when 'INCOME' then old.amount else -old.amount end
      where id = old.account_id;
    end if;
  end if;

  if tg_op in ('INSERT', 'UPDATE') then
    if new.status = 'COMPLETED' then
      update public.accounts
      set balance = balance + case new.type when 'INCOME' then new.amount else -new.amount end
      where id = new.account_id;
    end if;
  end if;

  return null;
end;
$$;

drop trigger if exists transactions_apply_balance on public.transactions;
create trigger transactions_apply_balance
after insert or delete or update of amount, type, status, account_id
on public.transactions
for each row execute function public.apply_transaction_to_balance();

-- The sign comes from `type`, so only these two values are valid.
alter table public.transactions drop constraint if exists transactions_type_check;
alter table public.transactions
  add constraint transactions_type_check check (type in ('INCOME', 'EXPENSE'));

-- The sign comes from `type`; a negative amount would reverse the balance.
alter table public.transactions drop constraint if exists transactions_amount_check;
alter table public.transactions
  add constraint transactions_amount_check check (amount > 0);
