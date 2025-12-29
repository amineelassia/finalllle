
import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

import { bot } from './bot';
import { startCronJobs } from './services/cron';
import adminRoutes from './routes/admin';
import gameRoutes from './routes/game';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const WEBHOOK_PATH = `/bot/${process.env.BOT_TOKEN}`;
const DOMAIN = process.env.DOMAIN || 'http://localhost:3001';

// --- MIDDLEWARE ---
app.use(helmet());
app.use(cors());
app.use(bodyParser.json());

const apiLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 1000, // Relaxed for development/testing
    message: { error: 'Too many requests, please try again later.' }
});

// --- ROUTES ---

// 1. WebHook (Public)
app.post(WEBHOOK_PATH, (req, res) => {
    bot.handleUpdate(req.body, res);
});

// 2. Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', version: '2.0.0' });
});

// 3. API Routes
app.use('/api/admin', adminRoutes); // Protected by adminMiddleware inside
app.use('/api', apiLimiter, gameRoutes); // Includes login, tap, mining

// --- STARTUP ---
const startServer = async () => {
    // Start Cron
    startCronJobs();

    try {
        if (process.env.NODE_ENV === 'production') {
            await bot.telegram.setWebhook(`${DOMAIN}${WEBHOOK_PATH}`);
        } else {
            bot.launch().catch(e => console.error("Bot catch:", e));
        }

        app.listen(PORT, () => {
            console.log(`[SERVER] Cortex Backend v2 active on port ${PORT}`);
        });
    } catch (err) {
        console.error('[FATAL]', err);
    }
};

startServer();

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
