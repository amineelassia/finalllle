import { Telegraf, Markup } from 'telegraf';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BOT_TOKEN = process.env.BOT_TOKEN!;
const GAME_URL = process.env.GAME_URL || 'https://flux-airdrop.vercel.app';

export const bot = new Telegraf(BOT_TOKEN);

// --- MARKUP HELPERS ---
const MAIN_MENU = Markup.inlineKeyboard([
    [Markup.button.webApp('🚀 LAUNCH COMMAND CENTER', GAME_URL)],
    [Markup.button.callback('📜 Mission Briefing', 'help'), Markup.button.callback('👥 Squad Invite', 'invite')],
    [Markup.button.url('📡 Join Community', 'https://t.me/flux_airdrop_news')]
]);

const BACK_MENU = Markup.inlineKeyboard([
    [Markup.button.callback('🔙 Return to Base', 'start')]
]);

// --- COMMANDS ---

bot.start(async (ctx) => {
    const telegramId = ctx.from.id;
    const username = ctx.from.username || 'Operative';
    const startParam = (ctx as any).payload;

    try {
        // Sync User
        const { data: user, error } = await supabase.rpc('find_or_create_user', {
            p_telegram_id: telegramId,
            p_username: username,
            p_first_name: ctx.from.first_name,
            p_referrer_id: startParam && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(startParam) ? startParam : null
        });

        if (error) throw error;

        const welcomeMsg = `
🔥 <b>VORTEX PROTOCOL INITIALIZED</b> 🔥

Identity Confirmed: <b>${ctx.from.first_name}</b>
Clearance Level: <b>${user.level || 1}</b>
Current Balance: <b>${Number(user.balance).toLocaleString()} $VTX</b>

<i>The vortex is expanding. Every tap, every recruit, every second counts. Will you conquer the entropy?</i>

👇 <b>AWAITING DIRECTIVE</b> 👇
`;
        // Send Animation or Image can be added here if file id exists
        await ctx.replyWithHTML(welcomeMsg, MAIN_MENU);

    } catch (err) {
        console.error('Start Error:', err);
        ctx.reply('⚠️ Connection disrupted. Retrying uplinks...');
    }
});

// --- ACTIONS ---

bot.action('start', async (ctx) => {
    await ctx.editMessageText(`🔥 <b>VORTEX PROTOCOL</b> 🔥\n\nAwaiting directive, Operative.`, { parse_mode: 'HTML', ...MAIN_MENU });
});

bot.action('help', async (ctx) => {
    const guide = `
<b>📜 MISSION BRIEFING</b>

1️⃣ <b>MINE</b>: Tap the core to extract $VTX. Energy regenerates over time.
2️⃣ <b>UPGRADE</b>: Use $VTX to buy Multitap and Energy Cap upgrades.
3️⃣ <b>AUTOMATE</b>: Purchase "Hardware" cards to mine while you sleep.
4️⃣ <b>INVITE</b>: Recruits give you +10% of their earnings forever.

<i>"Efficiency is the only currency that matters."</i>
`;
    await ctx.editMessageText(guide, { parse_mode: 'HTML', ...BACK_MENU });
});

bot.action('invite', async (ctx) => {
    const telegramId = ctx.from!.id;
    // Fetch UUID for referral link
    const { data: user } = await supabase.from('users').select('id').eq('telegram_id', telegramId).single();
    
    if (user) {
        const inviteLink = `https://t.me/FluxAirdropBot?start=${user.id}`;
        const msg = `
<b>👥 EXPAND THE SQUAD</b>

Recruit new operatives to boost your mining rate.

<b>Your Referral Uplink:</b>
<code>${inviteLink}</code>

<i>Reward: +2,500 $VTX per recruit + 10% lifetime royalties.</i>
`;
        await ctx.editMessageText(msg, { 
            parse_mode: 'HTML', 
            ...Markup.inlineKeyboard([
                [Markup.button.url('📲 Share Invite', `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent("Join me in Vortex Protocol. Mine crypto rewards now! 🚀")}`)],
                [Markup.button.callback('🔙 Return', 'start')]
            ]) 
        });
    } else {
        ctx.answerCbQuery('Error retrieving uplink.');
    }
});

// Error handling
bot.catch((err: any, ctx) => {
    console.error(`Bot error for ${ctx.updateType}:`, err);
});
