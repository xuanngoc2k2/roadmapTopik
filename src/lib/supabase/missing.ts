import { getSupabasePublicConfig } from '@/lib/supabase/env';

export function supabaseConfigured() {
  return Boolean(getSupabasePublicConfig());
}
