
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://emncrcxmrttdrkojbtci.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVtbmNyY3htcnR0ZHJrb2pidGNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3OTk1MTYsImV4cCI6MjA4MTM3NTUxNn0.gOvGb0OqpZuC1XfDggnCWPSOiDeuFhTWm8S2bVZyndQ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
