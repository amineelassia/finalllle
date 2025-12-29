-- Database Cleanup: Remove redundant balances table and sync data

-- 1. Ensure users table has all required columns
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS risk_score integer DEFAULT 0;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS flags jsonb DEFAULT '{}';
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_ip text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS last_login timestamp with time zone;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_shadow_banned boolean DEFAULT false;

-- 2. Sync any stray data from balances to users if they exist (safety)
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'balances') THEN
    UPDATE public.users u
    SET balance = b.amount
    FROM public.balances b
    WHERE u.id = b.user_id;
    
    DROP TABLE public.balances;
  END IF;
END $$;

-- 2. Add missing indexes for scale
CREATE INDEX IF NOT EXISTS idx_users_risk_score ON public.users(risk_score);
CREATE INDEX IF NOT EXISTS idx_users_balance ON public.users(balance DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON public.withdrawals(status);

-- 3. Hardened Leaderboard RPC (More efficient than count/select)
create or replace function public.get_leaderboard(p_limit integer default 50)
returns jsonb as $$
declare
  v_result jsonb;
begin
  select jsonb_agg(d) into v_result
  from (
    select username, balance
    from public.users
    where is_banned = false and risk_score < 100
    order by balance desc
    limit p_limit
  ) d;
  return v_result;
end;
$$ language plpgsql security definer;
