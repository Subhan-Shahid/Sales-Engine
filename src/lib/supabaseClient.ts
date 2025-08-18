import { createClient } from '@supabase/supabase-js';

// Supabase credentials are loaded from Vite environment variables
// Ensure these are set in your `.env` file:
// VITE_SUPABASE_URL=<your-project-url>
// VITE_SUPABASE_ANON_KEY=<your-anon-key>

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase credentials are missing. Check your .env file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
