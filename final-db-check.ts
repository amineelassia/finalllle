
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function check() {
    console.log('--- FINAL DATABASE AUDIT ---');

    // 1. Check Tables
    const tables = ['users', 'missions', 'withdrawals', 'audit_logs', 'feature_flags', 'admins', 'events', 'transactions'];
    console.log('\nChecking Tables:');
    for (const table of tables) {
        const { error } = await supabase.from(table).select('*').limit(0);
        if (error) {
            console.log(`❌ ${table.padEnd(15)}: MISSING or ERROR (${error.message})`);
        } else {
            const { count } = await supabase.from(table).select('*', { count: 'exact', head: true });
            console.log(`✅ ${table.padEnd(15)}: PRESENT (${count} rows)`);
        }
    }

    // 2. Check RPCs
    console.log('\nChecking RPCs:');
    const rpcs = ['find_or_create_user', 'exec_sql'];
    for (const rpc of rpcs) {
        try {
            // We can't easily list RPCs via SDK without a special query, 
            // but we can try calling them with dummy data to see if we get a "function not found" error.
            const { error } = await supabase.rpc(rpc, {}); 
            // Note: calling with {} might give "invalid args" but if it's "not found" it's a different error code
            if (error && error.message.includes('could not find the function')) {
                console.log(`❌ ${rpc.padEnd(20)}: MISSING`);
            } else {
                console.log(`✅ ${rpc.padEnd(20)}: PRESENT (or arg mismatch)`);
            }
        } catch (e) {
            console.log(`❌ ${rpc.padEnd(20)}: ERROR`);
        }
    }

    // 3. Check Admin Presence
    const { data: admins } = await supabase.from('admins').select('*').limit(5);
    console.log('\nAdmin Records:', admins?.length || 0);
    if (admins) {
        admins.forEach(a => console.log(` - ${a.email} (${a.role})`));
    }
}

check();
