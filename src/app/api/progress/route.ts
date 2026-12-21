import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSupabasePublicConfig } from '@/lib/supabase/env';

export async function GET() {
  if (!getSupabasePublicConfig()) {
    return NextResponse.json({ configured: false, completedDays: [], currentDay: 1, xp: 0, streak: 0 });
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'authentication required' }, { status: 401 });
  const { data, error } = await supabase.rpc('get_user_progress', { p_user_id: user.id });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ configured: true, ...data });
}
