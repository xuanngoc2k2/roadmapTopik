export type AnswerKeyQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
};

export type ActivitySkill = 'vocabulary' | 'grammar' | 'reading' | 'listening' | 'writing' | 'practice' | 'quiz';

export type ValidationResult = {
  valid: boolean;
  score: number;
  passed: boolean;
  correct: number;
  total: number;
  unanswered: number;
  invalidReferences: string[];
};

export function validateMultipleChoice(
  questions: AnswerKeyQuestion[],
  answers: Record<string, string | number | null | undefined>,
  threshold: number
): ValidationResult {
  let correct = 0;
  let unanswered = 0;
  const invalidReferences: string[] = [];

  for (const question of questions) {
    if (!question.options.includes(question.correctAnswer)) {
      invalidReferences.push(question.id);
      continue;
    }

    const raw = answers[question.id];
    if (raw === null || raw === undefined || raw === '') {
      unanswered++;
      continue;
    }

    const selected = typeof raw === 'number'
      ? question.options[raw]
      : String(raw);

    if (!question.options.includes(selected)) {
      invalidReferences.push(question.id);
      continue;
    }

    if (selected === question.correctAnswer) correct++;
  }

  const total = questions.length;
  const score = total === 0 ? 0 : Math.round((correct / total) * 100);
  return {
    valid: invalidReferences.length === 0 && unanswered === 0,
    score,
    passed: invalidReferences.length === 0 && unanswered === 0 && score >= threshold,
    correct,
    total,
    unanswered,
    invalidReferences,
  };
}

export function validateWriting(text: string, minimumCharacters = 20): ValidationResult {
  const cleaned = text.trim();
  const valid = cleaned.length >= minimumCharacters;
  return {
    valid,
    score: valid ? 100 : 0,
    passed: valid,
    correct: valid ? 1 : 0,
    total: 1,
    unanswered: cleaned.length === 0 ? 1 : 0,
    invalidReferences: [],
  };
}

export function validateVocabularyLearned(learnedCount: number, totalCount: number): ValidationResult {
  const valid = Number.isInteger(learnedCount) && learnedCount >= 0 && learnedCount <= totalCount;
  const score = valid && totalCount > 0 ? Math.round((learnedCount / totalCount) * 100) : 0;
  return {
    valid,
    score,
    passed: valid && score >= 80,
    correct: valid ? learnedCount : 0,
    total: totalCount,
    unanswered: valid ? Math.max(0, totalCount - learnedCount) : 1,
    invalidReferences: [],
  };
}

export function validateAllSections(sectionResults: Record<ActivitySkill, boolean>): boolean {
  return (['vocabulary','grammar','reading','listening','writing','practice','quiz'] as ActivitySkill[])
    .every((skill) => sectionResults[skill] === true);
}
