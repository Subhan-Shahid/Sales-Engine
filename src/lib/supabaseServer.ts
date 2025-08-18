import { createClient } from '@supabase/supabase-js'

// Server-side Supabase client using the SERVICE ROLE KEY
// IMPORTANT: ensure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in your environment
// Never expose the service role key to the browser.
const supabaseUrl = process.env.SUPABASE_URL as string
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY as string

// --- DEBUG LOGGING START ---
console.log('--- Supabase Server Admin Client ---');
console.log('Attempting to load SUPABASE_URL:', supabaseUrl ? 'Loaded' : 'NOT FOUND');
console.log('Attempting to load SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceRoleKey ? 'Loaded' : 'NOT FOUND');
// --- DEBUG LOGGING END ---

if (!supabaseUrl) {
  console.warn('[supabaseServer] SUPABASE_URL is not set')
}
if (!supabaseServiceRoleKey) {
  console.warn('[supabaseServer] SUPABASE_SERVICE_ROLE_KEY is not set')
}

export const supabaseAdmin = createClient(supabaseUrl ?? '', supabaseServiceRoleKey ?? '', {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})
