import { z } from 'zod';

export const aiResponseSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  answer: z.string().min(1).max(12000),
  explanation: z.string().max(12000).optional(),
  correctedText: z.string().max(12000).optional(),
  generatedExercise: z.object({
    prompt: z.string().min(1).max(2000),
    options: z.array(z.string().min(1).max(500)).length(4),
    correctAnswer: z.string().min(1).max(500),
    explanation: z.string().min(1).max(2000),
  }).optional(),
  labels: z.array(z.enum(['AI_GENERATED', 'PROVISIONAL_CONTENT', 'NOT_OFFICIAL_TOPIK_SCORE'])).default([]),
});

export type AiTutorResponse = z.infer<typeof aiResponseSchema>;

export type AiTutorRequest = {
  message: string;
  lessonId: string;
  lessonDay: number;
  activityType: 'vocabulary'|'grammar'|'reading'|'listening'|'writing'|'practice'|'quiz';
  selectedAnswer?: string;
  correctAnswer?: string;
  previousMistakes?: string[];
  targetLevel?: 'TOPIK 3'|'TOPIK 4';
  writingQuestion?: 53|54;
};

export function validateAiResponse(value: unknown) {
  return aiResponseSchema.safeParse(value);
}
