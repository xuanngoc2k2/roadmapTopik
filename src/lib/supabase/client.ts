import { createBrowserClient } from '@supabase/ssr';
import { requireSupabasePublicConfig } from '@/lib/supabase/env';

export function createClient() {
  const config = requireSupabasePublicConfig();
  return createBrowserClient(config.url, config.publishableKey);
}
