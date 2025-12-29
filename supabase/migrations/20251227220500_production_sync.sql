-- Final Production Hardening & Security Sync

-- 1. Hardened Start Mining (Add safety checks)
create or replace function public.start_mining(p_user_id uuid)
returns jsonb as $$
declare
  v_user_data jsonb;
  v_is_banned boolean;
  v_risk_score integer;
begin
  select is_banned, risk_score into v_is_banned, v_risk_score from public.users where id = p_user_id;
  
  if v_is_banned then raise exception 'Access denied: Banned'; end if;
  if v_risk_score >= 100 then raise exception 'Access denied: Suspicious activity'; end if;

  update public.users
  set mining_active = true,
      mining_end_time = (extract(epoch from now())::bigint + (4 * 60 * 60)), -- 4 hours
      claimable_amount = 0,
      last_mining_sync = extract(epoch from now())::bigint,
      updated_at = now()
  where id = p_user_id and mining_active = false;
  
  select to_jsonb(u.*) into v_user_data from public.users u where id = p_user_id;
  return v_user_data;
end;
$$ language plpgsql security definer;

-- 2. Enhanced RLS for Admins (Use JWT metadata or role column)
-- Allow admins to see everything
create policy "Admins can view everything" on public.users
  for select using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create policy "Admins can update users" on public.users
  for update using (exists (select 1 from public.admins a where a.user_id = auth.uid() and a.role in ('SUPERADMIN', 'ADMIN')));

-- 3. Maintenance Logic (Global Config in DB)
create table if not exists public.game_settings (
  key text primary key,
  value jsonb,
  updated_at timestamp with time zone default now()
);

insert into public.game_settings (key, value)
values 
  ('maintenance_mode', 'false'::jsonb),
  ('withdrawals_enabled', 'true'::jsonb),
  ('rewards_enabled', 'true'::jsonb),
  ('mining_rate', '1.0'::jsonb)
on conflict (key) do nothing;

-- 4. Set first admin (Telegram ID of the owner if known)
-- Replace 12345678 with actual Telegram ID
-- UPDATE public.admins SET role = 'SUPERADMIN' WHERE user_id IN (SELECT id FROM public.users WHERE telegram_id = ...);
