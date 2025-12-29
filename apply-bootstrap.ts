
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function bootstrap() {
    console.log('--- DATABASE BOOTSTRAP START ---');
    const sqlPath = path.join(process.cwd(), 'COMPLETE_SETUP.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    console.log('Applying SQL via exec_sql...');
    const { error } = await supabase.rpc('exec_sql', { sql });

    if (error) {
        console.error('❌ Bootstrap Failed:', error.message);
        process.exit(1);
    } else {
        console.log('✅ Bootstrap Successful! Database is now synchronized.');
    }
}

bootstrap();
