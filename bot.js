import 'dotenv/config';
import { Telegraf, Markup } from 'telegraf';

const bot = new Telegraf(process.env.BOT_TOKEN);

const GAME_URL = "https://your-tma-url.vercel.app";

bot.start((ctx) => {
  // Extract referral payload: t.me/bot?start=ref_123
  const payload = ctx.payload;

  ctx.replyWithPhoto(
    { source: 'public/banner.jpg' },
    {
      caption: `🔥 <b>TON VORTEX IS LIVE</b>\n\nDon't miss the next big thing on TON.\n\n💰 Tap to Earn $VTX\n⛏️ Passive Mining\n🤝 Tiered Referrals\n\n<i>Points will be converted to $VTX tokens. Snapshot is secret.</i>`,
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([
        [Markup.button.webApp('🚀 Launch Airdrop App', `${GAME_URL}?start_param=${payload || ''}`)],
        [Markup.button.url('👥 Join Community', 'https://t.me/your_channel')]
      ])
    }
  );
});

bot.launch();
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
