import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { XP_REWARD_RULES, calculateLevel, DAILY_GOAL, type XpEventKey } from '@/config/gamification';
import { getSupabasePublicConfig } from '@/lib/supabase/env';

const developmentEvents = new Map<string, number>();
function vietnamDate() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }

const eventSchema = z.object({
  eventKey: z.enum(['vocabulary','grammar','reading','listening','writing','practice','final_quiz','daily_lesson','review_session']),
  idempotencyKey: z.string().min(8).max(160),
  lessonDay: z.number().int().min(1).max(142).optional(),
  activityDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function GET() {
  const supabaseConfigured = Boolean(getSupabasePublicConfig());
  if (!supabaseConfigured) {
    return NextResponse.json({
      source: 'development',
      totalXp: 0,
      level: 1,
      xpIntoLevel: 0,
      xpToNextLevel: 200,
      currentStreak: 0,
      longestStreak: 0,
      completedLessons: 0,
      dailyGoal: { xp: 0, xpTarget: DAILY_GOAL.xpTarget, lessons: 0, lessonTarget: DAILY_GOAL.lessonTarget, vocabulary: 0, vocabularyTarget: DAILY_GOAL.vocabularyTarget },
      achievements: [],
      transactions: [],
      notice: 'Development gamification data only. Not authoritative server data.',
    });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'authentication required' }, { status: 401 });

  const [{ data: profile }, { data: streak }, { data: achievements }, { data: transactions }, { data: goal }, { data: progress }] = await Promise.all([
    supabase.from('profiles').select('total_xp').eq('id', user.id).maybeSingle(),
    supabase.from('study_streaks').select('current_streak,longest_streak').eq('user_id', user.id).maybeSingle(),
    supabase.from('user_achievements').select('achievement_key,title,earned_at').eq('user_id', user.id).order('earned_at', { ascending: false }).limit(10),
    supabase.from('xp_transactions').select('id,event_key,xp,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
    supabase.from('daily_goals').select('xp_progress,lesson_progress,vocabulary_progress,xp_target,lesson_target,vocabulary_target').eq('user_id', user.id).eq('goal_date', vietnamDate()).maybeSingle(),
    supabase.from('user_lesson_progress').select('id').eq('user_id', user.id).eq('status', 'completed'),
  ]);

  const totalXp = profile?.total_xp ?? 0;
  const level = calculateLevel(totalXp);
  return NextResponse.json({
    source: 'server',
    totalXp,
    level: level.level,
    xpIntoLevel: level.xpIntoLevel,
    xpToNextLevel: level.xpToNextLevel,
    currentStreak: streak?.current_streak ?? 0,
    longestStreak: streak?.longest_streak ?? 0,
    completedLessons: progress?.length ?? 0,
    dailyGoal: {
      xp: goal?.xp_progress ?? 0,
      xpTarget: goal?.xp_target ?? DAILY_GOAL.xpTarget,
      lessons: goal?.lesson_progress ?? 0,
      lessonTarget: goal?.lesson_target ?? DAILY_GOAL.lessonTarget,
      vocabulary: goal?.vocabulary_progress ?? 0,
      vocabularyTarget: goal?.vocabulary_target ?? DAILY_GOAL.vocabularyTarget,
    },
    achievements: (achievements ?? []).map((item) => ({ key: item.achievement_key, title: item.title, earnedAt: item.earned_at })),
    transactions: (transactions ?? []).map((item) => ({ id: item.id, eventKey: item.event_key, xp: item.xp, createdAt: item.created_at })),
  });
}

export async function POST(request: NextRequest) {
  const parsed = eventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'invalid gamification event' }, { status: 400 });

  const supabaseConfigured = Boolean(getSupabasePublicConfig());
  if (!supabaseConfigured) {
    const xp = XP_REWARD_RULES[parsed.data.eventKey as XpEventKey];
    if (developmentEvents.has(parsed.data.idempotencyKey)) return NextResponse.json({ source:'development', duplicate:true, xpAwarded:0, notice:'Development-only XP duplicate ignored.' });
    developmentEvents.set(parsed.data.idempotencyKey, xp);
    return NextResponse.json({
      source: 'development',
      duplicate: false,
      xpAwarded: xp,
      notice: 'Development-only XP. It is not stored or authoritative.',
    });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'authentication required' }, { status: 401 });
  const { data, error } = await supabase.rpc('process_gamification_event', {
    p_event_key: parsed.data.eventKey,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_lesson_day: parsed.data.lessonDay ?? null,
    p_activity_date: parsed.data.activityDate ?? new Date().toISOString().slice(0, 10),
    p_metadata: parsed.data.metadata ?? {},
  });
  if (error) return NextResponse.json({ error: 'gamification event could not be validated' }, { status: 403 });
  return NextResponse.json({ source: 'server', ...data });
}
