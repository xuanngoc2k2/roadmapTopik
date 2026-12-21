import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(2);
}

const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const lessons = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/data/curriculum.json'), 'utf8'));

const { data: course, error: courseError } = await supabase
  .from('courses').select('id').eq('slug', 'topik-ii-level-3-4').single();
if (courseError || !course) throw new Error(`Course not found: ${courseError?.message ?? 'missing course'}`);

for (const lesson of lessons) {
  const { data: dbLesson, error: lessonError } = await supabase
    .from('daily_lessons')
    .update({ title: lesson.title, subtitle: lesson.subtitle, is_milestone: lesson.review, passing_criteria: lesson.assessment.passingCriteria })
    .eq('course_id', course.id).eq('day_number', lesson.day)
    .select('id').single();
  if (lessonError) throw new Error(`Day ${lesson.day}: ${lessonError.message}`);

  await supabase.from('lesson_sections').upsert([
    { lesson_id: dbLesson.id, skill: 'vocabulary', title: 'Từ vựng', content: lesson.vocabulary, sort_order: 1 },
    { lesson_id: dbLesson.id, skill: 'grammar', title: 'Ngữ pháp', content: lesson.grammar, sort_order: 2 },
    { lesson_id: dbLesson.id, skill: 'reading', title: 'Đọc hiểu', content: lesson.reading, sort_order: 3 },
    { lesson_id: dbLesson.id, skill: 'listening', title: 'Nghe', content: lesson.listening, sort_order: 4 },
    { lesson_id: dbLesson.id, skill: 'writing', title: 'Viết', content: lesson.writing, sort_order: 5 },
    { lesson_id: dbLesson.id, skill: 'practice', title: 'Luyện tập', content: lesson.practice, sort_order: 6 },
    { lesson_id: dbLesson.id, skill: 'quiz', title: 'Bài kiểm tra', content: lesson.assessment.dailyQuiz, sort_order: 7 }
  ], { onConflict: 'lesson_id,skill' });

  await supabase.from('vocabulary').delete().eq('lesson_id', dbLesson.id);
  await supabase.from('vocabulary').insert(lesson.vocabulary.map((word, index) => ({ lesson_id: dbLesson.id, korean: word.korean, vietnamese: word.vietnamese, example: word.example, sort_order: index })));

  await supabase.from('grammar').delete().eq('lesson_id', dbLesson.id);
  await supabase.from('grammar').insert(lesson.grammar.map((item, index) => ({ lesson_id: dbLesson.id, title: item.pattern, explanation: item.explanation, examples: [{ korean: item.example, vietnamese: item.exampleVietnamese, meaning: item.vietnamese }], sort_order: index })));

  for (const skill of ['vocabulary','grammar','reading','listening','writing','practice','quiz']) {
    const { data: exercise } = await supabase.from('exercises').select('id').eq('lesson_id', dbLesson.id).eq('skill', skill).maybeSingle();
    if (!exercise) continue;
    await supabase.from('questions').delete().eq('exercise_id', exercise.id);
  }

  const { data: practiceExercise } = await supabase.from('exercises').select('id').eq('lesson_id', dbLesson.id).eq('skill', 'practice').maybeSingle();
  if (practiceExercise) {
    await supabase.from('questions').insert(lesson.practice.map((question, index) => ({ exercise_id: practiceExercise.id, prompt: question.prompt, options: question.options, correct_answer: question.correctAnswer, explanation: question.explanation, sort_order: index })));
  }
}

console.log(`Imported ${lessons.length} lessons; source: TOPIK Recipe plus original generated content.`);
