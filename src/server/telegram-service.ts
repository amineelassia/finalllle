
import { Telegraf } from 'telegraf';
import { createClient } from '@supabase/supabase-js';
import pLimit from 'p-limit';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

// Limit concurrency to avoid hitting Telegram's 30 msg/sec roughly
// We'll be conservative with 10 concurrent requests
const limit = pLimit(10);

export class TelegramNotificationService {
    private bot: Telegraf;

    constructor(token: string) {
        this.bot = new Telegraf(token);
    }

    async sendToUser(telegramId: number, message: string, buttons?: any[]) {
        try {
            const extra: any = { parse_mode: 'HTML' };
            if (buttons && buttons.length > 0) {
                extra.reply_markup = { inline_keyboard: [buttons] };
            }
            await this.bot.telegram.sendMessage(telegramId, message, extra);
            return { success: true };
        } catch (error: any) {
            console.error(`Failed to send to ${telegramId}:`, error.message);
            return { success: false, error: error.message };
        }
    }

    async processCampaign(campaignId: string) {
        // 1. Fetch Campaign Details
        const { data: campaign, error } = await supabase
            .from('bot_campaigns')
            .select('*')
            .eq('id', campaignId)
            .single();

        if (error || !campaign) throw new Error('Campaign not found');

        // 2. Fetch Target Users
        // Simple logic for now: ALL users or filtered by simple rules
        // For production, this should be paginated or streamed
        let query = supabase.from('users').select('id, telegram_id, is_banned');
        
        // Apply basic filters from target_rules
        if (campaign.target_rules?.min_level) {
            query = query.gte('level', campaign.target_rules.min_level);
        }
        
        const { data: users } = await query;
        if (!users) return;

        // 3. Update Campaign Status
        await supabase.from('bot_campaigns').update({ 
            status: 'PROCESSING', 
            total_users: users.length 
        }).eq('id', campaignId);

        let sent = 0;
        let failed = 0;

        // 4. Send Messages with Concurrency Limit
        const promises = users.map(user => limit(async () => {
            // Skip banned users if rule applies (optional)
            if (user.is_banned) return;

            const res = await this.sendToUser(Number(user.telegram_id), campaign.message);
            
            // Log Result
            await supabase.from('bot_notification_logs').insert({
                campaign_id: campaignId,
                user_id: user.id,
                telegram_id: user.telegram_id,
                status: res.success ? 'SENT' : 'FAILED',
                error_message: res.error || null
            });

            if (res.success) sent++;
            else failed++;
        }));

        await Promise.all(promises);

        // 5. Finalize Campaign
        await supabase.from('bot_campaigns').update({ 
            status: 'COMPLETED', 
            sent_count: sent, 
            failed_count: failed 
        }).eq('id', campaignId);

        return { sent, failed };
    }
}
