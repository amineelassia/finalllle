
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function run() {
    console.log('--- MASTER SUPABASE REPAIR ---');

    // 1. Ensure Table Structure for Feature Flags
    // We will use 'id' as the key to match schema.sql and AdminApp.tsx mapping.
    const sql = `
    CREATE TABLE IF NOT EXISTS public.feature_flags (
        id text PRIMARY KEY,
        is_enabled boolean DEFAULT true,
        rules jsonb DEFAULT '{}'::jsonb,
        updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
    );
    ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Service Role Manage Flags" ON public.feature_flags;
    CREATE POLICY "Service Role Manage Flags" ON public.feature_flags FOR ALL USING (auth.role() = 'service_role');
    
    -- Ensure Audit Logs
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
    `;

    console.log('Synchronizing Schema...');
    const { error: sqlErr } = await supabase.rpc('exec_sql', { sql });
    if (sqlErr) console.error('SQL Sync Error:', sqlErr.message);
    else console.log('Schema synchronized.');

    // 2. Seed Feature Flags
    const flags = [
        { id: 'MAINTENANCE_PROTOCOL', is_enabled: false, rules: { level: 'GLOBAL' } },
        { id: 'WITHDRAWAL_GATEWAY', is_enabled: true, rules: { level: 'GLOBAL' } },
        { id: 'REGISTRATION_CORE', is_enabled: true, rules: { level: 'GLOBAL' } },
        { id: 'STORY_HUB_v1', is_enabled: true, rules: { level: 'BETA' } }
    ];

    console.log('Seeding Feature Flags...');
    for (const flag of flags) {
        const { error } = await supabase.from('feature_flags').upsert(flag);
        if (error) console.error(`Error seeding flag ${flag.id}:`, error.message);
        else console.log(`Flag ${flag.id} seeded.`);
    }

    // 3. Ensure Admin Entry
    const targetEmail = 'admin@vortex.sys';
    const { data: { users } } = await supabase.auth.admin.listUsers();
    const adminUser = users.find(u => u.email === targetEmail);

    if (adminUser) {
        console.log('Ensuring Admin Entry...');
        const { error } = await supabase.from('admins').upsert({
            user_id: adminUser.id,
            email: targetEmail,
            role: 'SUPERADMIN'
        }, { onConflict: 'user_id' });
        if (error) console.error('Admin Upsert Error:', error.message);
        else console.log('Admin record confirmed.');
    }
}

run();
