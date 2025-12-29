-- Hardened RPC functions for TMA Game Logic

-- 1. Hardened Tap Function
create or replace function public.tap(p_user_id uuid, p_count integer)
returns jsonb as $$
declare
  v_user_data jsonb;
  v_energy_cost numeric := 1; -- Cost per tap
  v_reward numeric := 1;      -- Reward per tap
  v_total_cost numeric;
  v_total_reward numeric;
  v_current_energy numeric;
  v_is_banned boolean;
  v_risk_score integer;
begin
  -- 1. Security Check: Block banned users
  select is_banned, risk_score, energy into v_is_banned, v_risk_score, v_current_energy 
  from public.users where id = p_user_id;
  
  if v_is_banned then
    raise exception 'Account suspended';
  end if;

  if v_risk_score >= 100 then
    raise exception 'Account flag limit exceeded';
  end if;

  -- 2. Validate Input
  if p_count < 1 or p_count > 100 then
    raise exception 'Invalid tap count';
  end if;

  v_total_cost := p_count * v_energy_cost;
  v_total_reward := p_count * v_reward;

  -- 3. Check Energy
  if v_current_energy < v_total_cost then
    raise exception 'Insufficient energy';
  end if;

  -- 4. Update User (Atomic)
  update public.users
  set energy = energy - v_total_cost,
      balance = balance + v_total_reward,
      updated_at = now()
  where id = p_user_id;

  -- 5. Return updated state
  select to_jsonb(u.*) into v_user_data from public.users u where id = p_user_id;
  return v_user_data;
end;
$$ language plpgsql security definer;

-- 2. Hardened Mining Claim
create or replace function public.claim_mining(p_user_id uuid)
returns jsonb as $$
declare
  v_user_data jsonb;
  v_claimable numeric;
  v_mining_end bigint;
  v_last_sync bigint;
  v_now_epoch bigint;
  v_is_active boolean;
  v_rate numeric := 2.5; -- Frost per second
begin
  v_now_epoch := extract(epoch from now())::bigint;
  
  -- Lock the row for update to prevent race conditions
  select mining_active, mining_end_time, last_mining_sync 
  into v_is_active, v_mining_end, v_last_sync 
  from public.users 
  where id = p_user_id 
  for update;

  if not v_is_active then
    raise exception 'Mining not active';
  end if;

  -- Calculate claimable based on actual time elapsed
  -- Limited by the mining end time
  v_claimable := (least(v_now_epoch, v_mining_end) - v_last_sync) * v_rate;
  
  if v_claimable < 0 then v_claimable := 0; end if;

  -- Audit log handled via trigger tr_on_transaction (if amount > 0)
  insert into public.transactions (user_id, amount, type, metadata)
  values (p_user_id, v_claimable, 'MINING', jsonb_build_object('duration', v_now_epoch - v_last_sync));

  update public.users
  set balance = balance + v_claimable,
      mining_active = false,
      claimable_amount = 0,
      last_mining_sync = v_now_epoch,
      updated_at = now()
  where id = p_user_id;

  select to_jsonb(u.*) into v_user_data from public.users u where id = p_user_id;
  return v_user_data;
end;
$$ language plpgsql security definer;

-- 3. Hardened Withdrawal RPC
create or replace function public.process_withdrawal_request(p_user_id uuid, p_amount numeric, p_wallet text)
returns jsonb as $$
declare
  v_current_balance numeric;
  v_is_banned boolean;
  v_risk_score integer;
  v_withdrawal_id uuid;
begin
  -- 1. Security Check
  select balance, is_banned, risk_score into v_current_balance, v_is_banned, v_risk_score
  from public.users where id = p_user_id for update;

  if v_is_banned then raise exception 'Account banned'; end if;
  if v_risk_score > 50 then raise exception 'Account flagged for review'; end if;
  if v_current_balance < p_amount then raise exception 'Insufficient balance'; end if;

  -- 2. Deduct Balance (Atomic)
  update public.users set balance = balance - p_amount where id = p_user_id;

  -- 3. Record Withdrawal
  insert into public.withdrawals (user_id, amount, wallet_address, status)
  values (p_user_id, p_amount, p_wallet, 'PENDING')
  returning id into v_withdrawal_id;

  -- 4. Record Transaction
  insert into public.transactions (user_id, amount, type, metadata)
  values (p_user_id, -p_amount, 'WITHDRAWAL_REQUEST', jsonb_build_object('withdrawal_id', v_withdrawal_id));

  return jsonb_build_object('success', true, 'withdrawal_id', v_withdrawal_id);
end;
$$ language plpgsql security definer;

-- 4. Set Initial Admin (Safely)
-- Note: Replace with actual ID after signup
-- insert into public.admins (user_id, role) 
-- select id, 'super_admin' from public.users where telegram_id = ... on conflict do nothing;
