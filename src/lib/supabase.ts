import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string || process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string || process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // In dev we may not have env vars; components should guard when client is not configured.
  console.warn('Supabase environment variables VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY are not set. Supabase client will be a noop.');
}

export const supabase: SupabaseClient | null = (SUPABASE_URL && SUPABASE_ANON_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  })
  : null;

// Simple helpers
export async function getUserById(id: string) {
  if (!supabase) return null;
  const { data, error } = await supabase.from('users').select('*').eq('id', id).limit(1).single();
  if (error) throw error;
  return data;
}

export async function getCompanyByIdDb(id: string) {
  if (!supabase) return null;
  const { data, error } = await supabase.from('companies').select('*').eq('id', id).limit(1).single();
  if (error) throw error;
  return data;
}

export default supabase;
