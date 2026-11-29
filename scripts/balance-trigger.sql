-- Run once on the EXISTING database (SQL Editor). Safe to run again.
-- 1. balance trigger  2. new onboarding function  3. recategorise old starting
-- balance rows  4. recompute every balance from its transactions.
begin;
lock table public.transactions in share row exclusive mode;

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

update public.transactions set category = 'opening_balance'
where category = 'other_income' and description = 'Starting balance';

update public.accounts a
set balance = coalesce((
  select sum(case t.type when 'INCOME' then t.amount else -t.amount end)
  from public.transactions t
  where t.account_id = a.id and t.status = 'COMPLETED'
), 0);

commit;
