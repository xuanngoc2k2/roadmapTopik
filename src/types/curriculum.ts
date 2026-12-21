export type CurriculumVocabulary = { korean: string; vietnamese: string; example: string; exampleVietnamese: string; masteryTarget: number; review?: boolean };
export type CurriculumGrammar = { pattern: string; vietnamese: string; example: string; exampleVietnamese: string; explanation: string };
export type CurriculumQuestion = { id: string; prompt: string; options: string[]; correctAnswer: string; explanation: string };
export type CurriculumLesson = {
  id: string; day: number; date: string; phase: number; title: string; subtitle: string; difficulty: string; review: boolean;
  vocabulary: CurriculumVocabulary[];
  grammar: CurriculumGrammar[];
  reading: { passageKorean: string; passageVietnamese: string; questions: CurriculumQuestion[] };
  listening: { transcriptKorean: string; transcriptVietnamese: string; audioUrl: string; questions: CurriculumQuestion[]; audioStatus?: string };
  writing: { question: number; type: string; prompt: string; rubric: string[] };
  practice: CurriculumQuestion[];
  assessment: { passingCriteria: Record<string, number | string>; dailyQuiz: CurriculumQuestion[] };
};
