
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

const email = process.argv[2];
const password = process.argv[3];
const role = process.argv[4] || 'SUPERADMIN';

if (!email || !password) {
  console.log("Usage: npx tsx create-admin.ts <email> <password> [role]");
  process.exit(1);
}

async function createAdmin() {
  console.log(`Creating Admin: ${email} (${role})...`);

  // 1. Create Auth User
  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  });

  if (authError) {
    console.error("Auth Error:", authError.message);
    return;
  }

  if (!authUser.user) {
    console.error("Failed to create user object");
    return;
  }

  console.log("Auth User Created:", authUser.user.id);

  // 2. Add to Admins Table
  const { error: dbError } = await supabase
    .from('admins')
    .insert({
      user_id: authUser.user.id,
      email: email,
      role: role
    });

  if (dbError) {
    console.error("DB Error:", dbError.message);
  } else {
    console.log("SUCCESS: Admin priviledges granted.");
  }
}

createAdmin();
