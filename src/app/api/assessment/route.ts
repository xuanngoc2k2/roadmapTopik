import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import curriculum from '@/data/curriculum.json';
import { validateMultipleChoice, validateVocabularyLearned, validateWriting } from '@/lib/learning-engine';
import { getSupabasePublicConfig } from '@/lib/supabase/env';

const schema = z.object({
  lessonDay: z.number().int().min(1).max(142),
  skill: z.enum(['vocabulary','grammar','reading','listening','writing','practice','quiz']),
  answers: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()])),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'invalid JSON payload' }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'invalid assessment payload' }, { status: 400 });

  const { lessonDay, skill, answers } = parsed.data;
  const lesson = curriculum[lessonDay - 1];
  if (!lesson) return NextResponse.json({ error: 'lesson not found' }, { status: 404 });

  if (!getSupabasePublicConfig()) {
    let result;
    if (skill === 'vocabulary') {
      const learnedCount = Number(answers.learnedCount ?? 0);
      result = validateVocabularyLearned(learnedCount, lesson.vocabulary.length);
    } else if (skill === 'writing') {
      result = validateWriting(String(answers.text ?? ''), 20);
    } else if (skill === 'grammar') {
      const reviewed = answers.reviewed === true;
      result = { valid: reviewed, score: reviewed ? 100 : 0, passed: reviewed, correct: reviewed ? 1 : 0, total: 1, unanswered: reviewed ? 0 : 1, invalidReferences: [] };
    } else {
      let questions;
      if (skill === 'reading') questions = lesson.reading.questions;
      else if (skill === 'listening') questions = lesson.listening.questions;
      else if (skill === 'practice') questions = lesson.practice;
      else if (skill === 'quiz') questions = lesson.assessment.dailyQuiz;
      else questions = lesson.practice.filter((question) => question.skill === 'grammar').slice(0, 3);

      const threshold = skill === 'reading' ? 70 : skill === 'listening' ? 70 : 80;
      const choiceAnswers: Record<string, string | number | null> = {};
      for (const [key, value] of Object.entries(answers)) {
        if (typeof value === 'string' || typeof value === 'number') choiceAnswers[key] = value;
        else if (value === null) choiceAnswers[key] = null;
      }
      result = validateMultipleChoice(questions, choiceAnswers, threshold);
    }

    return NextResponse.json({
      adapter: 'development-local',
      serverAuthoritative: false,
      lessonDay,
      skill,
      score: result.score,
      passed: result.passed,
      completed: false,
      correct: result.correct,
      total: result.total,
      invalidReferences: result.invalidReferences,
      notice: 'Development assessment only. Progress is not synchronized to Supabase.',
    });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'authentication required' }, { status: 401 });
  const { data, error } = await supabase.rpc('submit_assessment', {
    p_lesson_day: lessonDay,
    p_skill: skill,
    p_answers: answers,
  });
  if (error) return NextResponse.json({ error: 'assessment could not be validated' }, { status: 403 });
  return NextResponse.json({ adapter: 'supabase', serverAuthoritative: true, ...data });
}
