
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function safeBootstrap() {
    console.log('--- SAFE CHUNKED BOOTSTRAP ---');
    const sqlPath = path.join(process.cwd(), 'COMPLETE_SETUP.sql');
    const content = fs.readFileSync(sqlPath, 'utf8');

    // Split by common SQL delimiters, keeping it simple
    const chunks = content.split(/;\s*--/); // This splits at "; --" which I used as markers

    console.log(`Found ${chunks.length} main sections...`);

    for (let i = 0; i < chunks.length; i++) {
        let chunk = chunks[i].trim();
        if (!chunk) continue;
        
        // Ensure it ends with ;
        if (!chunk.endsWith(';')) chunk += ';';

        console.log(`\nApplying section ${i + 1}...`);
        console.log(chunk.substring(0, 100) + '...');

        const { error } = await supabase.rpc('exec_sql', { sql: chunk });
        
        if (error) {
            console.warn(`⚠️  Section ${i + 1} Warn: ${error.message}`);
        } else {
            console.log(`✅ Section ${i + 1} Applied.`);
        }
    }
    console.log('\n--- BOOTSTRAP COMPLETED ---');
}

safeBootstrap();
