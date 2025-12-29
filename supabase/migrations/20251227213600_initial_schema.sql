-- Extended Schema for TMA Airdrop

-- 1. BALANCES Table (Separate ledger if balance column in users is not enough, but we'll use it as a mirroring table or primary)
create table if not exists public.balances (
  user_id uuid primary key references public.users(id) on delete cascade,
  amount numeric default 0,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. WITHDRAWALS Table
create table if not exists public.withdrawals (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  amount numeric not null,
  status text default 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'
  wallet_address text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. ADMINS Table
create table if not exists public.admins (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade unique,
  role text default 'MODERATOR', -- 'SUPERADMIN', 'MODERATOR', 'SUPPORT'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. ADMIN_LOGS Table
create table if not exists public.admin_logs (
  id uuid primary key default extensions.uuid_generate_v4(),
  admin_id uuid references public.admins(id) on delete set null,
  action text not null,
  target_id text,
  details jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. ANTI_CHEAT_FLAGS Table
create table if not exists public.anti_cheat_flags (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  reason text not null,
  severity text default 'LOW', -- 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'
  is_resolved boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. Indexes
create index if not exists idx_withdrawals_user_id on public.withdrawals(user_id);
create index if not exists idx_anti_cheat_user_id on public.anti_cheat_flags(user_id);
create index if not exists idx_transactions_user_id on public.transactions(user_id);

-- 7. Enable RLS
alter table public.users enable row level security;
alter table public.balances enable row level security;
alter table public.referrals enable row level security;
alter table public.tasks enable row level security;
alter table public.user_tasks enable row level security;
alter table public.withdrawals enable row level security;
alter table public.admins enable row level security;
alter table public.admin_logs enable row level security;
alter table public.anti_cheat_flags enable row level security;

-- 8. RLS Policies

-- Users: can only see their own profile
create policy "Users can view own data" on public.users
  for select using (auth.uid() = id);

-- Balances: can only see their own balance
create policy "Users can view own balance" on public.balances
  for select using (auth.uid() = user_id);

-- Withdrawals: can only see their own withdrawals
create policy "Users can view own withdrawals" on public.withdrawals
  for select using (auth.uid() = user_id);

-- Tasks: everyone can see active tasks
create policy "Anyone can view active tasks" on public.tasks
  for select using (is_active = true);

-- Admins: only superadmins can view admin list? 
-- For now, let's say admins can see researchers
create policy "Admins can view admins" on public.admins
  for select using (exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- RLS for Edge Functions (Service Role usually bypasses but good to have)
-- We'll allow service_role to do everything, which is default.

-- Trigger for syncing balances table with users table (optional but requested to have both)
create or replace function public.sync_user_balance()
returns trigger as $$
begin
  insert into public.balances (user_id, amount)
  values (NEW.id, NEW.balance)
  on conflict (user_id) do update
  set amount = EXCLUDED.amount, updated_at = now();
  return NEW;
end;
$$ language plpgsql security definer;

create trigger tr_sync_user_balance
after insert or update of balance on public.users
for each row execute function public.sync_user_balance();
