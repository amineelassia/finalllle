/**
 * Telegram Bot API Helper
 * Used for sending personalized notifications to users via the project bot.
 */

const BOT_TOKEN = import.meta.env.VITE_TELEGRAM_BOT_TOKEN;

export const sendTelegramNotification = async (telegramId: number | string, message: string) => {
    if (!BOT_TOKEN || BOT_TOKEN === 'your-bot-token') {
        console.warn('[Telegram Bot] Token not configured. Message:', message);
        return false;
    }

    try {
        const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: telegramId,
                text: message,
                parse_mode: 'HTML'
            })
        });

        const data = await response.json();
        if (!data.ok) {
            console.error('[Telegram Bot] API Error:', data.description);
            return false;
        }

        return true;
    } catch (err) {
        console.error('[Telegram Bot] Fetch Error:', err);
        return false;
    }
};

/**
 * Example personalized message generators
 */

export const notifyTaskComplete = (username: string, taskTitle: string, reward: number) => {
    return `<b>Deed Accomplished!</b>\n\nOperative ${username}, you have successfully completed: <i>${taskTitle}</i>.\n\n💰 Reward: <b>+${reward.toLocaleString()} Frost</b>\n\nThe void rewards your diligence.`;
};

export const notifyVipPurchase = (username: string, itemName: string) => {
    return `<b>Protocol Upgraded!</b>\n\nCongratulations ${username}! You are now a <b>${itemName}</b>.\n\nExclusive perks have been activated in your console.`;
};
