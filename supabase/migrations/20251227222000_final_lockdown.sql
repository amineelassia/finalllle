-- Final Security Lock & Schema Alignment

-- 1. Align anti_cheat_flags table with code
ALTER TABLE public.anti_cheat_flags RENAME COLUMN reason TO flag_type;

-- 2. Restrict Direct Public Access (Force use of Backend Server)
-- This ensures users can't use the anon key to bypass anti-cheat logic
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
GRANT SELECT ON public.tasks TO anon, authenticated; -- Everyone can see tasks

-- 3. Allow Service Role (Backend) everything
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- 4. Specific permissions for admins (if they use direct Supabase client)
GRANT SELECT ON public.admins TO authenticated;
GRANT SELECT ON public.users TO authenticated; -- RLS will handle isolation

-- 5. Harden Withdrawals (Ensure only pending can be processed)
create or replace function public.approve_withdrawal_rpc(p_withdrawal_id uuid, p_admin_id uuid, p_tx_hash text)
returns boolean as $$
declare
  v_role text;
begin
  -- RBAC Check
  select role into v_role from public.admins where user_id = p_admin_id;
  if v_role is null or v_role not in ('SUPERADMIN', 'ADMIN') then
    raise exception 'Unauthorized';
  end if;

  update public.withdrawals
  set status = 'APPROVED',
      tx_hash = p_tx_hash,
      updated_at = now()
  where id = p_withdrawal_id and status = 'PENDING';

  return found;
end;
$$ language plpgsql security definer;
