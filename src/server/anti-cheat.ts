
import { createClient } from '@supabase/supabase-js';

export class AntiCheatSystem {
    private supabase: any;
    private bot: any;
    private getSettings: () => any;

    constructor(supabaseUrl: string, supabaseKey: string, bot: any, getSettings: () => any) {
        this.supabase = createClient(supabaseUrl, supabaseKey);
        this.bot = bot;
        this.getSettings = getSettings;
    }

    private clickTracker = new Map<string, { count: number, lastReset: number }>();
    private ipTracker = new Map<string, Set<string>>();
    private referralTracker = new Map<string, { count: number, lastReset: number }>();

    public checkClickRate(userId: string, incomingClicks: number): boolean {
        const settings = this.getSettings();
        const now = Date.now();
        let tracker = this.clickTracker.get(userId);

        if (!tracker || (now - tracker.lastReset > 1000)) {
            this.clickTracker.set(userId, { count: incomingClicks, lastReset: now });
            return true;
        }

        tracker.count += incomingClicks;

        if (tracker.count > (settings.max_cps || 15)) {
            this.flagUser(userId, 'AUTO_CLICKER', { cps: tracker.count });
            return false;
        }

        return true;
    }

    public async trackLogin(userId: string, ip: string) {
        const settings = this.getSettings();
        if (!this.ipTracker.has(ip)) {
            this.ipTracker.set(ip, new Set());
        }
        const usersOnIp = this.ipTracker.get(ip)!;
        usersOnIp.add(userId);

        if (usersOnIp.size > (settings.multi_account_limit || 3)) {
            await this.flagUser(userId, 'MULTI_ACCOUNT_IP', { ip, count: usersOnIp.size });
        }

        await this.supabase.from('users').update({
            last_ip: ip,
            last_login: new Date().toISOString()
        }).eq('id', userId);
    }

    public async checkReferral(referrerId: string) {
        const settings = this.getSettings();
        const now = Date.now();
        let tracker = this.referralTracker.get(referrerId);

        if (!tracker || (now - tracker.lastReset > 60000)) {
            this.referralTracker.set(referrerId, { count: 1, lastReset: now });
            return true;
        }

        tracker.count++;
        if (tracker.count > (settings.suspicious_referral_rate || 10)) {
            await this.flagUser(referrerId, 'REFERRAL_SPAM', { rate: tracker.count });
            return false;
        }
        return true;
    }

    public async monitorGrowth(userId: string, currentBalance: number) {
        const settings = this.getSettings();
        const { data: user } = await this.supabase.from('users').select('created_at').eq('id', userId).single();
        if (user) {
            const ageHours = (Date.now() - new Date(user.created_at).getTime()) / 3600000;
            const effectiveHours = Math.max(1, ageHours);
            const growthRate = currentBalance / effectiveHours;

            if (growthRate > (settings.max_growth_per_hour || 1000000)) {
                await this.flagUser(userId, 'ABNORMAL_GROWTH', { growthRate, balance: currentBalance });
            }
        }
    }

    public async flagUser(userId: string, type: string, details: any) {
        const settings = this.getSettings();
        console.warn(`[ANTI-CHEAT] User ${userId} flagged for ${type}`, details);

        await this.supabase.from('anti_cheat_flags').insert({
            user_id: userId,
            flag_type: type,
            details: details,
            severity: 'HIGH'
        });

        const { data: user } = await this.supabase.from('users').select('risk_score, flags, username, telegram_id').eq('id', userId).single();
        if (user) {
            const newScore = (user.risk_score || 0) + 10;
            const newFlags = { ...user.flags, [type]: true };

            const isBanned = settings.auto_ban_enabled && newScore >= (settings.risk_ban_threshold || 100);

            await this.updateUserScore(userId, newScore, newFlags, isBanned);

            if (this.bot && settings.admin_telegram_id) {
                const message = `🚨 *ANTI-CHEAT ALERT*\n\nUser: ${user.username} (${user.telegram_id})\nType: ${type}\nRisk: ${newScore}\nAction: ${isBanned ? 'AUTO-BANNED' : 'FLAGGED'}\nDetails: ${JSON.stringify(details)}`;
                this.bot.telegram.sendMessage(settings.admin_telegram_id, message, { parse_mode: 'Markdown' }).catch((e: any) => console.error('Notify fail:', e));
            }
        }
    }

    private async updateUserScore(userId: string, risk_score: number, flags: any, is_banned: boolean) {
        await this.supabase.from('users').update({
            risk_score,
            flags,
            is_banned
        }).eq('id', userId);
    }

    public async clearFlags(userId: string) {
        await this.supabase.from('anti_cheat_flags').delete().eq('user_id', userId);
        await this.supabase.from('users').update({
            risk_score: 0,
            flags: {},
            is_banned: false
        }).eq('id', userId);
    }
}
