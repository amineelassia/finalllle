-- ==========================================
-- TON VORTEX: COMPLETE DATABASE BOOTSTRAP
-- ==========================================
-- Instructions: Copy and paste this into the Supabase SQL Editor and run it.

-- 1. FEATURE FLAGS
CREATE TABLE IF NOT EXISTS public.feature_flags (
    id text PRIMARY KEY,
    is_enabled boolean DEFAULT true,
    rules jsonb DEFAULT '{}'::jsonb,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Service Role Manage Flags" ON public.feature_flags;
CREATE POLICY "Service Role Manage Flags" ON public.feature_flags FOR ALL USING (auth.role() = 'service_role');

-- 2. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    action text NOT NULL,
    admin_email text,
    details jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Service Role Manage Audit" ON public.audit_logs;
CREATE POLICY "Service Role Manage Audit" ON public.audit_logs FOR ALL USING (auth.role() = 'service_role');

-- 3. WITHDRAWALS
CREATE TABLE IF NOT EXISTS public.withdrawals (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    amount numeric NOT NULL,
    wallet_address text NOT NULL,
    status text DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    tx_hash text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Service Role Manage Withdrawals" ON public.withdrawals;
CREATE POLICY "Service Role Manage Withdrawals" ON public.withdrawals FOR ALL USING (auth.role() = 'service_role');

-- 4. MISSIONS & QUESTS
CREATE TABLE IF NOT EXISTS public.missions (
    id text PRIMARY KEY,
    title text NOT NULL,
    description text,
    reward numeric DEFAULT 0,
    type text DEFAULT 'SOCIAL',
    action_url text,
    icon_url text,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Service Role Manage Missions" ON public.missions;
CREATE POLICY "Service Role Manage Missions" ON public.missions FOR ALL USING (auth.role() = 'service_role');

CREATE TABLE IF NOT EXISTS public.user_missions (
    user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    mission_id text REFERENCES public.missions(id) ON DELETE CASCADE,
    status text DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COMPLETED')),
    completed_at timestamp with time zone,
    PRIMARY KEY (user_id, mission_id)
);
ALTER TABLE public.user_missions ENABLE ROW LEVEL SECURITY;

-- 5. BOT CONFIG & CAMPAIGNS
CREATE TABLE IF NOT EXISTS public.bot_config (
    key text PRIMARY KEY,
    value jsonb DEFAULT '{}'::jsonb,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.bot_config ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.bot_campaigns (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    title text NOT NULL,
    message text NOT NULL,
    target_rules jsonb DEFAULT '{}'::jsonb,
    status text DEFAULT 'PENDING',
    sent_count integer DEFAULT 0,
    total_users integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.bot_campaigns ENABLE ROW LEVEL SECURITY;

-- 6. SQL RUNNER (OPTIONAL BUT HELPFUL)
CREATE OR REPLACE FUNCTION public.exec_sql(sql text)
RETURNS void AS $$
BEGIN
  EXECUTE sql;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. ESSENTIAL SEEDING
INSERT INTO public.feature_flags (id, is_enabled) VALUES 
('MAINTENANCE_PROTOCOL', false),
('WITHDRAWAL_GATEWAY', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.missions (id, title, reward, type, action_url) VALUES 
('JOIN_CHANNEL', 'Join Official Channel', 1000, 'SOCIAL', 'https://t.me/vortex_ann'),
('INVITE_3_FRIENDS', 'Invite 3 Friends', 5000, 'REFERRAL', NULL)
ON CONFLICT (id) DO NOTHING;

-- 8. VIEW PERMISSIONS (Allow Service Role to read everything)
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;
