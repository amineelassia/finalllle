# 🏗️ TON Vortex: Production Deployment Guide

Follow these steps to deploy your Telegram Mini App with a secure Supabase backend.

## 1. Supabase Infrastructure
1. **Create a Project**: Go to [supabase.com](https://supabase.com) and create a new project.
2. **Execute Schema**: Open the **SQL Editor** in Supabase and paste the contents of `supabase/schema.sql`. Run it to create all tables, RLS policies, and RPC functions.
3. **Enable Auth**: Ensure Email/Password auth is enabled in **Authentication -> Providers**.
4. **Create Admin**:
   - Go to **Authentication -> Users** and create your admin account.
   - Copy the `User ID` (UUID).
   - In SQL Editor, run:
     ```sql
     INSERT INTO public.admins (id, email, role) 
     VALUES ('YOUR-UUID-HERE', 'your-email@example.com', 'super_admin');
     ```

## 2. Environment Variables (.env)
Create a `.env` file in the root directory with the following:

```env
# Frontend (Vite)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_TON_MANIFEST_URL=https://your-app.vercel.app/tonconnect-manifest.json
VITE_TELEGRAM_BOT_TOKEN=your-bot-token

# Backend (Express)
BOT_TOKEN=your-bot-token
SUPABASE_SERVICE_ROLE_KEY=your-secret-service-role-key
GAME_URL=https://your-app.vercel.app
DOMAIN=https://your-api.com
PORT=3001
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your-secret-password
```

## 3. Telegram Bot Setup
1. Use **@BotFather** to create a new bot.
2. Set the **Menu Button** or a **Web App Button** to point to your hosted frontend URL (e.g., `https://your-app.vercel.app`).
3. (Production Only) Set your webhook:
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=<YOUR_DOMAIN>/bot/<TOKEN>`

## 4. Run & Deploy
- **Local Development**:
  ```bash
  npm install
  npm run dev      # Runs Vite + Express
  ```
- **Vercel/Cloud Deployment**:
  - Deploy the frontend via Vercel (Root directory).
  - Deploy the backend (Express server) via Railway, Render, or a VPS.
  - Set all env variables in your hosting provider's dashboard.

## 5. Security Checklist (Must Verify)
- [ ] **RLS is ON**: Check that `Enable RLS` is checked for ALL tables in Supabase.
- [ ] **Service Role**: Ensure `SUPABASE_SERVICE_ROLE_KEY` is NEVER used in the frontend.
- [ ] **Admin Roles**: Verify that Moderators cannot delete tasks or approve withdrawals in the dashboard.
- [ ] **InitData Validation**: Ensure the backend `authMiddleware` is correctly using the `BOT_TOKEN` to verify Telegram signatures.

---
**Vortex Protocol // v1.0.0 Stable**
