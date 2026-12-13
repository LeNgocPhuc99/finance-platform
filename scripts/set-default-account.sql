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
