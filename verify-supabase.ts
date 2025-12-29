
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function run() {
    console.log('--- VERIFY SUPABASE ---');

    const { data: flags, error: flagErr } = await supabase.from('feature_flags').select('*');
    console.log('Feature Flags:', flagErr ? flagErr.message : flags?.length);
    if (flags) flags.forEach(f => console.log(`- ${f.id}: ${f.is_enabled}`));

    const { data: admins, error: adminErr } = await supabase.from('admins').select('*');
    console.log('Admins:', adminErr ? adminErr.message : admins?.length);

    const { data: users, error: userErr } = await supabase.from('users').select('*').limit(5);
    console.log('Users:', userErr ? userErr.message : users?.length);
}

run();
