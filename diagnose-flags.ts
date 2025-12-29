
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function run() {
    console.log('--- DIAGNOSE FEATURE FLAGS ---');
    
    // Check Columns
    const sql = `
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'feature_flags' AND table_schema = 'public';
    `;
    
    const { data: cols, error: colErr } = await supabase.rpc('exec_sql', { sql });
    if (colErr) console.error('Column Error:', colErr.message);
    else console.log('Columns:', cols);

    // Check Data
    const { data: flags, error: flagErr } = await supabase.from('feature_flags').select('*');
    if (flagErr) console.error('Data Error:', flagErr.message);
    else console.log('Data:', flags);
}

run();
