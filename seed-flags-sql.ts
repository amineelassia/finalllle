
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function run() {
    console.log('--- SEED FLAGS VIA SQL ---');
    const sql = `
    INSERT INTO public.feature_flags (key, is_enabled, description)
    VALUES 
      ('MAINTENANCE_PROTOCOL', false, 'Shutdown operations for maintenance.'),
      ('WITHDRAWAL_GATEWAY', true, 'Enable user withdrawal requests.'),
      ('REGISTRATION_CORE', true, 'Allow new operatives to register.')
    ON CONFLICT (key) DO UPDATE SET 
      is_enabled = EXCLUDED.is_enabled,
      description = EXCLUDED.description;
    `;
    
    const { data, error } = await supabase.rpc('exec_sql', { sql });
    if (error) {
        console.error('SQL Error:', error.message);
    } else {
        console.log('Flags seeded successfully via SQL.');
    }
}

run();
