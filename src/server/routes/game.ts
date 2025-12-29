
import express from 'express';
import { supabaseAdmin } from '../middleware/admin'; // Re-use supabase client
import { AntiCheatSystem } from '../anti-cheat';
import { TelegramNotificationService } from '../telegram-service';
import { validateTelegramWebAppData } from '../validation';
import { bot } from '../bot';

const router = express.Router();
const notificationService = new TelegramNotificationService(process.env.BOT_TOKEN || '');

// Global Game Settings (cache) - Imported/Shared typically, or re-fetched.
// For now, we'll keep a local simplified cache or fetch from DB.
// Ideally usage of a singleton Service for Settings is better.
let GAME_SETTINGS: any = { rewards_enabled: true };

// Temporary AntiCheat instance for this route file
// In a full DI system, this would be injected.
const antiCheat = new AntiCheatSystem(
    process.env.VITE_SUPABASE_URL || '', 
    process.env.SUPABASE_SERVICE_ROLE_KEY || '', 
    bot, 
    () => GAME_SETTINGS
);

// --- MIDDLEWARE ---
const authMiddleware = async (req: any, res: any, next: any) => {
    const initData = req.headers['x-telegram-init-data'];
    if (!initData) return res.status(401).json({ error: 'Missing authentication' });

    const validated = validateTelegramWebAppData(initData as string, process.env.BOT_TOKEN || '');
    if (!validated) return res.status(403).json({ error: 'Invalid authentication signature' });

    // Fetch User
    const { data: user, error } = await supabaseAdmin.from('users').select('*').eq('telegram_id', validated.user.id).single();
    if (!user) {
        // Auto-create logic ideally here or reused from a UserService
        return res.status(404).json({ error: 'User not found' });
    }
    
    if (user.is_banned) return res.status(403).json({ error: 'BANNED' });
    
    req.user = user;
    next();
};

// --- ROUTES ---

router.post('/login', authMiddleware, (req: any, res) => {
    res.json(req.user);
});

router.post('/tap', authMiddleware, async (req: any, res: any) => {
    const { count } = req.body;
    if (!antiCheat.checkClickRate(req.user.id, count)) {
        return res.status(429).json({ error: 'Rate limit' });
    }
    
    const { data, error } = await supabaseAdmin.rpc('tap', { p_user_id: req.user.id, p_count: count });
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});

router.post('/mining/start', authMiddleware, async (req: any, res: any) => {
    const { data, error } = await supabaseAdmin.rpc('start_mining', { p_user_id: req.user.id });
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});

router.post('/mining/claim', authMiddleware, async (req: any, res: any) => {
    const { data, error } = await supabaseAdmin.rpc('claim_mining', { p_user_id: req.user.id });
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});

// --- FINANCE ---
router.post('/withdraw', authMiddleware, async (req: any, res: any) => {
    const { amount, wallet_address } = req.body;
    
    if (!amount || amount < 1000) return res.status(400).json({ error: 'Minimum withdrawal is 1000' });
    if (!wallet_address) return res.status(400).json({ error: 'Wallet address required' });

    // Check balance
    // req.user might be stale if middleware is cached, better to re-fetch or trust DB constraint check in RPC?
    // We will do a transaction via Supabase RPC or simple checks.
    // Ideally RPC is safer for concurrency. But for now, simple check using admin client.
    
    // 1. Get fresh user
    const { data: user } = await supabaseAdmin.from('users').select('balance').eq('id', req.user.id).single();
    if (!user || user.balance < amount) {
        return res.status(400).json({ error: 'Insufficient funds' });
    }

    // 2. Deduct Balance & create record
    // We do this manually. In production, use a transaction or RPC function for atomicity!
    const { error: updateError } = await supabaseAdmin.from('users').update({ balance: user.balance - amount }).eq('id', req.user.id);
    
    if (updateError) return res.status(500).json({ error: 'Balance update failed' });

    const { data: withdrawal, error: insertError } = await supabaseAdmin.from('withdrawals').insert({
        user_id: req.user.id,
        amount,
        wallet_address,
        status: 'PENDING'
    }).select().single();

    if (insertError) {
        // Critical: Balance was deducted but withdrawal failed. Rollback needed ideally.
        // For MVP, we log error.
        console.error('CRITICAL: Withdrawal insert failed after deduction', insertError);
        return res.status(500).json({ error: 'System error during processing' });
    }

    res.json({ success: true, withdrawal, new_balance: user.balance - amount });
});

// --- SOCIAL / VIRAL ---
router.get('/leaderboard', async (req, res) => {
    // Return top 50 users by balance
    // Hide sensitive data
    const { data, error } = await supabaseAdmin
        .from('users')
        .select('id, username, balance, level, vip_status') // Using vip_status instead of badge
        .order('balance', { ascending: false })
        .limit(50);
        
    if (error) return res.status(500).json({ error: error.message });
    res.json(data);
});

router.get('/referrals', authMiddleware, async (req: any, res: any) => {
    // Correct logic: Query 'referrals' table
    const { data, error } = await supabaseAdmin
        .from('referrals')
        .select(`
            created_at,
            referee:users!referee_id (
                id,
                username,
                level,
                balance
            )
        `)
        .eq('referrer_id', req.user.id);

    if (error) return res.status(500).json({ error: error.message });
    
    // Transform to frontend expectation
    // Frontend expects: { referrals: [], totalEarned: number }
    // Frontend item map: { id, username, balance (for calculation) }
    
    // Flatten the structure
    const referrals = data.map((r: any) => ({
        id: r.referee.id,
        username: r.referee.username,
        level: r.referee.level,
        balance: r.referee.balance,
        joined_at: r.created_at
    }));

    // Calculate total earned. 
    // Currently logic is fixed 2500 bonus. 10% mining is unimplemented on backend.
    const totalEarned = referrals.length * 2500; 

    res.json({
        referrals,
        totalEarned
    });
});

export default router;
