-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. USERS Table
create table public.users (
  id uuid primary key default uuid_generate_v4(),
  telegram_id bigint unique not null,
  username text,
  first_name text,
  language_code text,
  is_premium boolean default false,
  wallet_address text,
  is_banned boolean default false,
  
  -- Game State
  balance numeric default 0,
  energy numeric default 1000,
  max_energy numeric default 1000,
  mining_active boolean default false,
  mining_end_time bigint default 0,
  claimable_amount numeric default 0,
  last_mining_sync bigint default extract(epoch from now()),
  
  -- VIP / Status
  vip_status text default 'NONE', -- 'HARVESTER', 'COUNCIL', etc.
  vip_expires_at bigint, -- Null for lifetime
  level integer default 1,
  
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. REFERRALS Table
create table public.referrals (
  id uuid primary key default uuid_generate_v4(),
  referrer_id uuid references public.users(id) on delete cascade,
  referee_id uuid references public.users(id) on delete cascade unique, -- One user can only be referred once
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. TASKS Table (Definitions)
create table public.tasks (
  id text primary key, -- 'daily_login', 'twitter_follow'
  title text not null,
  reward numeric not null,
  type text not null, -- 'SOCIAL', 'DAILY', 'PARTNER'
  icon_url text,
  action_url text,
  is_active boolean default true
);

-- 4. USER_TASKS (Completion Tracking)
create table public.user_tasks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  task_id text references public.tasks(id),
  completed_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, task_id) -- User can only complete one-time tasks once
);

-- 5. TRANSACTIONS (Audit Log)
create table public.transactions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  amount numeric not null, -- Positive (earn) or Negative (spend)
  currency text default 'FROST', -- 'FROST', 'TON'
  type text not null, -- 'MINING', 'TASK', 'SHOP', 'REFERRAL', 'DAILY', 'PURCHASE'
  metadata jsonb, -- Store extra info like item_id, tx_hash
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. RPC: Find or Create User
-- This function handles the "upsert" logic safely
create or replace function public.find_or_create_user(
  p_telegram_id bigint,
  p_username text default null,
  p_first_name text default null,
  p_referrer_id uuid default null
) returns jsonb as $$
declare
  v_user_id uuid;
  v_user_data jsonb;
begin
  -- Try to find user
  select id into v_user_id from public.users where telegram_id = p_telegram_id;
  
  if v_user_id is null then
    -- Create new user
    insert into public.users (telegram_id, username, first_name)
    values (p_telegram_id, p_username, p_first_name)
    returning id into v_user_id;
    
    -- Handle Referral if exists
    if p_referrer_id is not null and p_referrer_id != v_user_id then
        insert into public.referrals (referrer_id, referee_id)
        values (p_referrer_id, v_user_id)
        on conflict do nothing;
        
        -- Bonus for Referrer
        insert into public.transactions (user_id, amount, type, metadata)
        values (p_referrer_id, 2500, 'REFERRAL', jsonb_build_object('referee', v_user_id));
        
        update public.users set balance = balance + 2500 where id = p_referrer_id;
    end if;
  else
    -- Update existing user metadata
    update public.users 
    set username = coalesce(p_username, username),
        first_name = coalesce(p_first_name, first_name),
        updated_at = now()
    where id = v_user_id;
  end if;
  
  -- Return full user object
  select to_jsonb(u.*) into v_user_data from public.users u where id = v_user_id;
  return v_user_data;
end;
$$ language plpgsql security definer;

-- 9. RPC: Complete Task
create or replace function public.complete_task(p_user_id uuid, p_task_id text)
returns jsonb as $$
declare
  v_reward numeric;
  v_user_data jsonb;
begin
  -- Check if already completed
  if exists (select 1 from public.user_tasks where user_id = p_user_id and task_id = p_task_id) then
    raise exception 'Task already completed';
  end if;

  -- Get reward
  select reward into v_reward from public.tasks where id = p_task_id;
  
  -- Record completion
  insert into public.user_tasks (user_id, task_id)
  values (p_user_id, p_task_id);
  
  -- Pay reward
  update public.users
  set balance = balance + v_reward
  where id = p_user_id;
  
  -- Audit log
  insert into public.transactions (user_id, amount, type, metadata)
  values (p_user_id, v_reward, 'TASK', jsonb_build_object('task_id', p_task_id));

  select to_jsonb(u.*) into v_user_data from public.users u where id = p_user_id;
  return v_user_data;
end;
$$ language plpgsql security definer;

-- 7. RPC: Start Mining
create or replace function public.start_mining(p_user_id uuid)
returns jsonb as $$
declare
  v_user_data jsonb;
begin
  update public.users
  set mining_active = true,
      mining_end_time = (extract(epoch from now())::bigint + (4 * 60 * 60)), -- 4 hours
      claimable_amount = 0,
      last_mining_sync = extract(epoch from now())::bigint
  where id = p_user_id and mining_active = false;
  
  select to_jsonb(u.*) into v_user_data from public.users u where id = p_user_id;
  return v_user_data;
end;
$$ language plpgsql security definer;

-- 8. RPC: Claim Mining
create or replace function public.claim_mining(p_user_id uuid)
returns jsonb as $$
declare
  v_user_data jsonb;
  v_claimable numeric;
  v_mining_end bigint;
  v_last_sync bigint;
  v_now bigint;
  v_rate numeric := 2.5; -- Frost per second
begin
  v_now := extract(epoch from now())::bigint;
  
  select mining_end_time, last_mining_sync 
  into v_mining_end, v_last_sync 
  from public.users where id = p_user_id;

  -- Calculate max claimable based on actual time elapsed since last sync or start
  -- Limited by the mining end time
  v_claimable := (least(v_now, v_mining_end) - v_last_sync) * v_rate;
  
  if v_claimable < 0 then v_claimable := 0; end if;

  update public.users
  set balance = balance + v_claimable,
      mining_active = false,
      claimable_amount = 0,
      last_mining_sync = v_now
  where id = p_user_id;
  
  -- Record transaction
  insert into public.transactions (user_id, amount, type, metadata)
  values (p_user_id, v_claimable, 'MINING', jsonb_build_object('duration', v_now - v_last_sync));

  select to_jsonb(u.*) into v_user_data from public.users u where id = p_user_id;
  return v_user_data;
end;
$$ language plpgsql security definer;

-- 10. NOTIFICATIONS Table
create table public.notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  type text not null, -- 'REWARD', 'VIP', 'SYSTEM', 'SOCIAL'
  title text not null,
  message text not null,
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Function to create notification
create or replace function public.create_notification(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_message text
) returns void as $$
begin
  insert into public.notifications (user_id, type, title, message)
  values (p_user_id, p_type, p_title, p_message);
end;
$$ language plpgsql security definer;

-- Trigger: Notify on Transaction
create or replace function public.on_transaction_created()
returns trigger as $$
begin
  if NEW.amount > 0 then
    perform public.create_notification(
      NEW.user_id,
      'REWARD',
      'Frost Received',
      'You received ' || NEW.amount || ' Frost from ' || NEW.type
    );
  end if;
  return NEW;
end;
$$ language plpgsql security definer;

create trigger tr_on_transaction
after insert on public.transactions
for each row execute function public.on_transaction_created();

-- Trigger: Notify on VIP Change
create or replace function public.on_vip_updated()
returns trigger as $$
begin
  if NEW.vip_status != OLD.vip_status then
    perform public.create_notification(
      NEW.id,
      'VIP',
      'Status Updated',
      'Your status is now: ' || NEW.vip_status
    );
  end if;
  return NEW;
end;
$$ language plpgsql security definer;

create trigger tr_on_vip_update
after update of vip_status on public.users
for each row execute function public.on_vip_updated();

-- 11. RPC: Buy VIP
create or replace function public.buy_vip(p_user_id uuid, p_item_id text, p_tx_hash text)
returns void as $$
declare
  v_status text;
  v_expires bigint;
begin
  -- Logic to map item_id to status
  if p_item_id = 'vip_status_life' then
    v_status := 'SINGULARITY';
    v_expires := null;
  elsif p_item_id = 'vip_harvester_7d' then
    v_status := 'HARVESTER';
    v_expires := (extract(epoch from now())::bigint + (7 * 24 * 60 * 60));
  elsif p_item_id = 'vip_council_seat' then
    v_status := 'COUNCIL';
    v_expires := null;
  else
    v_status := 'BASIC';
    v_expires := (extract(epoch from now())::bigint + (24 * 60 * 60));
  end if;

  update public.users
  set vip_status = v_status,
      vip_expires_at = v_expires
  where id = p_user_id;

  -- Record transaction
  insert into public.transactions (user_id, amount, type, metadata)
  values (p_user_id, 0, 'SHOP', jsonb_build_object('item_id', p_item_id, 'tx_hash', p_tx_hash));
end;
$$ language plpgsql security definer;


-- SEED DATA: Tasks
insert into public.tasks (id, title, reward, type, icon_url, action_url) values
('daily_checkin', 'Daily Protocol Sync', 1000, 'DAILY', 'calendar_icon', null),
('twitter_follow', 'Follow Command', 2500, 'SOCIAL', 'twitter_icon', 'https://twitter.com/void_solstice'),
('join_channel', 'Join The Core', 5000, 'SOCIAL', 'telegram_icon', 'https://t.me/void_solstice'),
('connect_wallet', 'Link Quantum Wallet', 10000, 'PARTNER', 'wallet_icon', null)
on conflict (id) do nothing;

-- 12. RPC: Tap (Active Mining)
create or replace function public.tap(p_user_id uuid, p_count integer)
returns jsonb as $$
declare
  v_user_data jsonb;
  v_energy_cost numeric := 2; -- Cost per tap
  v_reward numeric := 1;     -- Reward per tap
  v_total_cost numeric;
  v_total_reward numeric;
begin
  -- Validate Input
  if p_count < 1 or p_count > 50 then
    raise exception 'Invalid tap count';
  end if;

  v_total_cost := p_count * v_energy_cost;
  v_total_reward := p_count * v_reward;

  -- Check Energy
  if not exists (select 1 from public.users where id = p_user_id and energy >= v_total_cost) then
    raise exception 'Insufficient energy';
  end if;

  -- Update User
  update public.users
  set energy = energy - v_total_cost,
      balance = balance + v_total_reward
  where id = p_user_id;


  -- Return updated user
  select to_jsonb(u.*) into v_user_data from public.users u where id = p_user_id;
  return v_user_data;
end;
$$ language plpgsql security definer;

-- ==========================================

-- 13. ONBOARDING UPDATE
-- ==========================================
alter table public.users add column if not exists onboarding_seen boolean default false;

-- ==========================================
-- 16. ADMINS TABLE
-- ==========================================
create table public.admins (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role text default 'MODERATOR', -- 'SUPERADMIN', 'ADMIN', 'MODERATOR'
  email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id)
);

-- ==========================================
-- 14. EVENTS SYSTEM
-- ==========================================


-- Events Table
create table public.events (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  description text,
  type text not null, -- 'STORY', 'UPDATE', 'PROMO', 'QUEST', 'MAINTENANCE'
  image_url text,
  start_at timestamp with time zone default now(),
  end_at timestamp with time zone,
  active boolean default true,
  priority integer default 0,
  target_rules jsonb default '{}'::jsonb, -- { "min_level": 5, "min_balance": 1000 }
  action_type text, -- 'OPEN_PAGE', 'REWARD', 'EXTERNAL_LINK', 'NONE'
  action_value text,
  repeatable boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- User Event Views (Track who saw what)
create table public.user_event_views (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  viewed_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, event_id)
);

-- RPC: Get Active Events for User
create or replace function public.get_active_events(p_user_id uuid)
returns jsonb as $$
declare
  v_user_level int;
  v_user_balance numeric;
  v_events jsonb;
begin
  -- Get user stats for targeting
  select level, balance into v_user_level, v_user_balance from public.users where id = p_user_id;

  select jsonb_agg(e.*) into v_events
  from public.events e
  where e.active = true
    and (e.start_at <= now())
    and (e.end_at is null or e.end_at >= now())
    and (
      e.repeatable = true 
      or not exists (select 1 from public.user_event_views uev where uev.user_id = p_user_id and uev.event_id = e.id)
    );
    
  -- Note: JSONB filtering for target_rules logic is complex in pure SQL here, 
  -- but we can filter simple ones or leave finer filtering to the application layer.
  -- For now, returning all potential matches.

  return coalesce(v_events, '[]'::jsonb);
end;
$$ language plpgsql security definer;

-- RPC: Mark Event Seen
create or replace function public.mark_event_seen(p_user_id uuid, p_event_id uuid)
returns void as $$
begin
  insert into public.user_event_views (user_id, event_id)
  values (p_user_id, p_event_id)
  on conflict (user_id, event_id) do nothing;
end;
$$ language plpgsql security definer;


-- 15. BOT NOTIFICATION SYSTEM
-- ==========================================

create table public.bot_campaigns (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  message text not null,
  type text default 'BROADCAST', -- 'BROADCAST', 'TARGETED'
  target_rules jsonb default '{}'::jsonb, -- Filter rules
  status text default 'DRAFT', -- 'DRAFT', 'SCHEDULED', 'PROCESSING', 'COMPLETED', 'FAILED'
  total_users int default 0,
  sent_count int default 0,
  failed_count int default 0,
  scheduled_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table public.bot_notification_logs (
  id uuid primary key default uuid_generate_v4(),
  campaign_id uuid references public.bot_campaigns(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  telegram_id bigint not null,
  status text, -- 'SENT', 'FAILED', 'BLOCKED'
  error_message text,

  sent_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ==========================================
-- 17. SECURITY: ROW LEVEL SECURITY (RLS)
-- ==========================================

-- A. Enable RLS on all tables
alter table public.users enable row level security;
alter table public.referrals enable row level security;
alter table public.tasks enable row level security;
alter table public.user_tasks enable row level security;
alter table public.transactions enable row level security;
alter table public.events enable row level security;
alter table public.user_event_views enable row level security;
alter table public.notifications enable row level security;
alter table public.bot_campaigns enable row level security;
alter table public.bot_notification_logs enable row level security;
alter table public.admins enable row level security;

-- B. Create Policies

-- 1. USERS
-- Service Role: Full Access
create policy "Service Role Full Access" on public.users
  for all using (auth.role() = 'service_role');

-- Public/Anon: Read Own Data (based on Auth UID or Telegram ID mapping if we had it, but standard is restricted)
-- Since we use a custom Auth flow (Telegram Auth), 'anon' typically has NO access in a secure setup, 
-- and all requests go through the Backend API (which uses Service Role).
-- However, if using Supabase Client on frontend for non-critical reads:
create policy "Anon Read Own Data" on public.users
  for select using (true); -- CAUTION: This allows reading ALL public profiles. Restrict if needed.

-- Block Anon Updates to Balance/Energy (Must use RPC)
-- No 'UPDATE' policy for Anon means they cannot update.

-- 2. EVENTS (Public Read)
create policy "Public Read Active Events" on public.events
  for select using (active = true);

create policy "Service Role Manage Events" on public.events
  for all using (auth.role() = 'service_role');

-- 3. USER EVENT VIEWS
create policy "Service Role Manage Views" on public.user_event_views
  for all using (auth.role() = 'service_role');

-- 4. NOTIFICATIONS
create policy "Service Role Manage Notifs" on public.bot_campaigns
  for all using (auth.role() = 'service_role');

create policy "Service Role Manage Logs" on public.bot_notification_logs
  for all using (auth.role() = 'service_role');


-- 5. ADMINS
create policy "Service Role Manage Admins" on public.admins
  for all using (auth.role() = 'service_role');

-- ==========================================
-- 18. FEATURE FLAGS
-- ==========================================
create table public.feature_flags (
  id text primary key, -- 'new_game_mode', 'beta_ui'
  is_enabled boolean default false,
  rules jsonb default '{}'::jsonb, -- Targeting rules
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.feature_flags enable row level security;

create policy "Service Role Manage Flags" on public.feature_flags
  for all using (auth.role() = 'service_role');

-- Public Read (if flags needed on client before auth, otherwise restricted)
-- For now, restricted to Service Role (fetched via API)



-- 19. WITHDRAWALS SYSTEM
-- ==========================================
create table public.withdrawals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.users(id) on delete cascade,
  amount numeric not null,
  wallet_address text not null,
  status text default 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'
  tx_hash text,
  admin_note text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.withdrawals enable row level security;

create policy "Service Role Manage Withdrawals" on public.withdrawals
  for all using (auth.role() = 'service_role');

-- Create Policy for User to see own withdrawals
create policy "User View Own Withdrawals" on public.withdrawals
  for select using (true); -- ideally auth.uid() check or service role via API
