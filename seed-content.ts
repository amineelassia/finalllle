
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Missing Supabase URL or Service Key");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function seedContent() {
  console.log("🌱 Seeding Content...");

  // 1. Feature Flags
  console.log("🚩 Seeding Feature Flags...");
  const flags = [
    { id: 'new_game_mode', is_enabled: true, rules: { min_level: 5 } },
    { id: 'referral_boost', is_enabled: false, rules: { percentage: 20 } },
    { id: 'beta_ui', is_enabled: true, rules: { allowed_ids: ['admin'] } },
    { id: 'holiday_event', is_enabled: false, rules: {} }
  ];
  
  for (const flag of flags) {
    const { error } = await supabase.from('feature_flags').upsert(flag);
    if (error) console.error(`Error flagging ${flag.id}:`, error.message);
  }

  // 2. Events
  console.log("🎉 Seeding Events...");
  const events = [
    {
      title: "Weekend Gold Rush",
      description: "Double mining rewards for 48 hours!",
      type: "UPDATE",
      priority: 10,
      active: true,
      start_at: new Date().toISOString(),
      end_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()
    },
    {
      title: "Story Chapter 1: The Awake",
      description: "The system demands answers. Are you ready?",
      type: "STORY",
      priority: 5,
      active: true,
      action_type: "OPEN_PAGE",
      action_value: "/story/1"
    },
    {
      title: "Maintenance Scheduled",
      description: "System upgrade incoming on Sunday.",
      type: "MAINTENANCE",
      priority: 99,
      active: false
    }
  ];

  for (const event of events) {
    const { error } = await supabase.from('events').insert(event);
    if (error) console.error(`Error event ${event.title}:`, error.message);
  }

  // 3. Bot Campaigns (Notifications History)
  console.log("📢 Seeding Notifications...");
  const campaigns = [
    {
      title: "Welcome Broadcast",
      message: "<b>Welcome Operative.</b> The system is online.",
      status: "COMPLETED",
      total_users: 1542,
      sent_count: 1540,
      failed_count: 2,
      type: "BROADCAST"
    },
     {
      title: "Beta Access",
      message: "You have been selected for beta access.",
      status: "SENT", // Logic sets to SENT in logs usually
      total_users: 100,
      sent_count: 100,
      failed_count: 0,
      type: "TARGETED"
    }
  ];

  for (const camp of campaigns) {
    const { error } = await supabase.from('bot_campaigns').insert(camp);
    if (error) console.error(`Error campaign ${camp.title}:`, error.message);
  }

  console.log("✅ Seeding Complete!");
}

seedContent();
