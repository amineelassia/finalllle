
import crypto from 'crypto';

interface TelegramUser {
    id: number;
    first_name: string;
    last_name?: string;
    username?: string;
    language_code?: string;
    is_premium?: boolean;
}

interface ValidatedData {
    user: TelegramUser;
    auth_date: number;
    hash: string;
    // other fields specific to initData
}

export const validateTelegramWebAppData = (telegramInitData: string, botToken: string): ValidatedData | null => {
    try {
        const urlParams = new URLSearchParams(telegramInitData);
        const hash = urlParams.get('hash');

        if (!hash) return null;

        urlParams.delete('hash');

        const params: string[] = [];
        for (const [key, value] of urlParams.entries()) {
            params.push(`${key}=${value}`);
        }

        params.sort();
        const dataCheckString = params.join('\n');

        const secretKey = crypto
            .createHmac('sha256', 'WebAppData')
            .update(botToken)
            .digest();

        const calculatedHash = crypto
            .createHmac('sha256', secretKey)
            .update(dataCheckString)
            .digest('hex');

        if (calculatedHash === hash) {
            const userStr = urlParams.get('user');
            const authDate = parseInt(urlParams.get('auth_date') || '0');

            // Check for replay attacks (e.g., data older than 24 hours)
            const now = Math.floor(Date.now() / 1000);
            if (now - authDate > 86400) {
                console.warn('[AUTH] Data is too old');
                return null;
            }

            if (userStr) {
                return {
                    user: JSON.parse(userStr),
                    auth_date: authDate,
                    hash: hash
                };
            }
        }
    } catch (e) {
        console.error('Error validating Telegram data:', e);
    }
    return null;
};
