-- ==================================================
-- 1) INITIAL SETUP
-- ==================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ==================================================
-- 2) TABLES & CONSTRAINTS
-- ==================================================

-- ADMINS (Linked to Supabase Auth)
create table public.admins (
  id uuid references auth.users not null primary key,
  email text unique not null,
  role text default 'moderator' check (role in ('super_admin', 'admin', 'moderator')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- USERS (Core Identity)
create table public.users (
  id uuid default uuid_generate_v4() primary key, 
  telegram_id bigint unique not null,
  username text,
  full_name text,
  wallet_address text,
  
  is_banned boolean default false,
  is_shadow_banned boolean default false,
  
  referral_code text unique,
  referrer_id uuid references public.users(id),
  total_referrals int default 0,
  
  risk_score int default 0,
  flags jsonb default '{}'::jsonb, -- { "multi_account": true, "auto_clicker": true }
  last_ip text,
  last_login timestamp with time zone,
  
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- BALANCES (Separated for Security)
create table public.balances (
  user_id uuid references public.users(id) not null primary key, 
  amount numeric default 0 not null check (amount >= 0),
  currency text default 'POINTS',
  energy numeric default 1000,
  max_energy numeric default 1000,
  mining_active boolean default false,
  mining_end_time bigint,
  claimable_amount numeric default 0,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- GAME SETTINGS
create table public.game_settings (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- WITHDRAWALS
create table public.withdrawals (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) not null,
  amount numeric not null check (amount > 0),
  currency text default 'TON',
  wallet_address text not null,
  status text default 'PENDING', 
  tx_hash text,
  admin_note text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  processed_at timestamp with time zone
);

-- TASKS
create table public.tasks (
  id text primary key,
  title text not null,
  description text,
  reward numeric not null check (reward > 0),
  type text not null, 
  icon_url text,
  action_url text,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- TASK COMPLETIONS
create table public.user_tasks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) not null,
  task_id text references public.tasks(id) not null,
  completed_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, task_id) 
);

-- REFERRALS (Tracking)
create table public.referrals (
  id uuid default uuid_generate_v4() primary key,
  referrer_id uuid references public.users(id) not null,
  referee_id uuid references public.users(id) not null unique, 
  bonus_claimed boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  check (referrer_id != referee_id) 
);

-- ADMIN LOGS
create table public.admin_logs (
  id uuid default uuid_generate_v4() primary key,
  admin_email text, 
  target_user_id uuid references public.users(id),
  action text not null, 
  details jsonb,
  ip_address text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ANTI CHEAT FLAGS
create table public.anti_cheat_flags (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) not null,
  flag_type text not null, 
  details jsonb,
  severity text default 'MEDIUM',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);


-- ==================================================
-- 3) ROW LEVEL SECURITY (RLS) POLICIES
-- ==================================================

alter table public.users enable row level security;
alter table public.balances enable row level security;
alter table public.withdrawals enable row level security;
alter table public.tasks enable row level security;
alter table public.user_tasks enable row level security;
alter table public.referrals enable row level security;
alter table public.admin_logs enable row level security;
alter table public.anti_cheat_flags enable row level security;
alter table public.game_settings enable row level security;
alter table public.admin_auth enable row level security;

-- USERS
create policy "Users read own profile" on public.users for select using (auth.uid() = id);

-- BALANCES
create policy "Users read own balance" on public.balances for select using (auth.uid() = user_id);

-- WITHDRAWALS
create policy "Users view own withdrawals" on public.withdrawals for select using (auth.uid() = user_id);
create policy "Users request withdrawal" on public.withdrawals for insert with check (auth.uid() = user_id);

-- TASKS
create policy "View active tasks" on public.tasks for select using (is_active = true);

-- USER_TASKS (Completions)
create policy "View own completions" on public.user_tasks for select using (auth.uid() = user_id);

-- REFERRALS
-- REFERRALS
create policy "Read own referrals" on public.referrals for select using (auth.uid() = referrer_id);

-- ADMIN LEVEL ACCESS (RLS)
-- Allow admins to see everything
create policy "Admins see all users" on public.users for select using (exists (select 1 from public.admins where id = auth.uid()));
create policy "Admins manage users" on public.users for all using (exists (select 1 from public.admins where id = auth.uid() and role in ('super_admin', 'admin')));

create policy "Admins see all balances" on public.balances for select using (exists (select 1 from public.admins where id = auth.uid()));
create policy "Admins manage balances" on public.balances for all using (exists (select 1 from public.admins where id = auth.uid() and role in ('super_admin', 'admin')));

create policy "Admins manage withdrawals" on public.withdrawals for all using (exists (select 1 from public.admins where id = auth.uid() and role in ('super_admin', 'admin')));
create policy "Admins see all withdrawals" on public.withdrawals for select using (exists (select 1 from public.admins where id = auth.uid()));

create policy "Admins manage tasks" on public.tasks for all using (exists (select 1 from public.admins where id = auth.uid() and role in ('super_admin', 'admin')));
create policy "Admins manage settings" on public.game_settings for all using (exists (select 1 from public.admins where id = auth.uid() and role = 'super_admin'));

create policy "Admins see logs" on public.admin_logs for select using (exists (select 1 from public.admins where id = auth.uid()));
create policy "Admins see flags" on public.anti_cheat_flags for select using (exists (select 1 from public.admins where id = auth.uid()));
create policy "Admins manage flags" on public.anti_cheat_flags for all using (exists (select 1 from public.admins where id = auth.uid() and role in ('super_admin', 'admin')));

-- Enable Realtime
alter publication supabase_realtime add table public.withdrawals;
alter publication supabase_realtime add table public.anti_cheat_flags;
alter publication supabase_realtime add table public.users;


-- ==================================================
-- 4) INDEXES FOR PERFORMANCE
-- ==================================================

create index idx_users_telegram_id on public.users(telegram_id);
create index idx_users_referral_code on public.users(referral_code);
create index idx_balances_user_id on public.balances(user_id);
create index idx_referrals_referrer_id on public.referrals(referrer_id);
create index idx_user_tasks_user_id on public.user_tasks(user_id);
create index idx_withdrawals_user_id on public.withdrawals(user_id);


-- ==================================================
-- 5) STORED PROCEDURES (Secure Logic)
-- ==================================================

create or replace function public.find_or_create_user(
  p_telegram_id bigint, 
  p_username text, 
  p_first_name text,
  p_referrer_id uuid default null
) 
returns public.users as $$
declare
  v_user public.users;
begin
  select * into v_user from public.users where telegram_id = p_telegram_id;
  
  if v_user.id is not null then
    return v_user;
  end if;

  insert into public.users (id, telegram_id, username, full_name, referrer_id)
  values (uuid_generate_v4(), p_telegram_id, p_username, p_first_name, p_referrer_id)
  returning * into v_user;

  insert into public.balances (user_id, amount)
  values (v_user.id, 0); 

  if p_referrer_id is not null and p_referrer_id != v_user.id then
    begin
        insert into public.referrals (referrer_id, referee_id)
        values (p_referrer_id, v_user.id);
        
        update public.users set total_referrals = total_referrals + 1 
        where id = p_referrer_id;
        
    exception when unique_violation then
        -- Ignore
    end;
  end if;

  return v_user;
end;
$$ language plpgsql security definer;

create or replace function check_balance_non_negative()
returns trigger as $$
begin
  if NEW.amount < 0 then
    raise exception 'Balance cannot be negative';
  end if;
  return NEW;
end;
$$ language plpgsql;

-- 6) RISK SCORE DECAY
-- Gradually reduces risk score for non-banned users to allow for redemption
create or replace function public.decay_risk_scores(p_decay_amount int default 5)
returns void as $$
begin
  update public.users 
  set risk_score = greatest(0, risk_score - p_decay_amount)
  where is_banned = false and risk_score > 0;
end;
$$ language plpgsql security definer;

create trigger trg_check_balance
before update on public.balances
for each row execute function check_balance_non_negative();
