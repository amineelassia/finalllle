
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function testRegistration() {
    console.log('--- USER REGISTRATION TEST ---');
    
    const testUser = {
        p_telegram_id: 999999,
        p_username: 'test_operative_' + Date.now(),
        p_first_name: 'Test',
        p_referrer_id: null
    };

    console.log('Calling find_or_create_user RPC...');
    const { data, error } = await supabase.rpc('find_or_create_user', testUser);

    if (error) {
        console.error('❌ Registration Failed:', error.message);
    } else {
        console.log('✅ Registration Successful!');
        console.log('User Data:', data);
        
        // Cleanup
        console.log('Cleaning up test user...');
        await supabase.from('users').delete().eq('telegram_id', testUser.p_telegram_id);
    }
}

testRegistration();
