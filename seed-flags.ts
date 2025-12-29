
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function run() {
    console.log('--- SEED FEATURE FLAGS ---');
    
    const flags = [
        { key: 'MAINTENANCE_PROTOCOL', is_enabled: false, description: 'Shutdown all mining and game operations for maintenance.' },
        { key: 'WITHDRAWAL_GATEWAY', is_enabled: true, description: 'Enable/Disable user withdrawal requests.' },
        { key: 'REGISTRATION_CORE', is_enabled: true, description: 'Allow new operatives to register.' }
    ];

    for (const flag of flags) {
        const { error } = await supabase.from('feature_flags').upsert(flag, { onConflict: 'key' });
        if (error) console.error(`Error seeding ${flag.key}:`, error.message);
        else console.log(`Seeded flag: ${flag.key}`);
    }
}

run();
