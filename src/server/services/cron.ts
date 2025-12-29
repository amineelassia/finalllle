
import cron from 'node-cron';
import { supabaseAdmin } from '../middleware/admin';

export const startCronJobs = () => {
    console.log('[CRON] Initializing Cron Jobs...');

    // 1. Daily Reset (Midnight)
    cron.schedule('0 0 * * *', async () => {
        console.log('[CRON] Running Midnight Reset...');
        await supabaseAdmin.from('admin_logs').insert({ 
            action: 'SYSTEM_CRON', 
            details: { type: 'DAILY_RESET' } 
        });
    });

    // 2. Cleanup Inactive Flags (Every Sunday at 2AM)
    cron.schedule('0 2 * * 0', async () => {
        console.log('[CRON] Cleaning up old anti-cheat flags...');
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        await supabaseAdmin.from('anti_cheat_flags').delete().lt('created_at', thirtyDaysAgo.toISOString());
    });
    
    console.log('[CRON] Jobs Scheduled.');
};
