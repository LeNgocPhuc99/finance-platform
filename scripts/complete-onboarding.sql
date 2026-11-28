-- Finishes onboarding in ONE transaction: sets the currency, records the
-- starting balance and updates the default account. Safe to call again: once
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
      (v_user, v_account, 'INCOME', p_starting_balance, 'other_income', 'Starting balance');

    update public.accounts set balance = balance + p_starting_balance
    where id = v_account;
  end if;

  return p_currency;
end;
$$;

revoke execute on function public.complete_onboarding(text, numeric) from public, anon;
grant execute on function public.complete_onboarding(text, numeric) to authenticated;
