'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type LessonSectionAnswers = Record<string, Record<string, string | number | boolean | null>>;

type LessonProgressState = {
  activeSections: Record<number, string>;
  answers: Record<number, LessonSectionAnswers>;
  writingDrafts: Record<number, string>;
  completedSections: Record<number, Record<string, boolean>>;
  setActiveSection: (day: number, section: string) => void;
  setAnswer: (day: number, section: string, questionId: string, answer: string | number | boolean | null) => void;
  setWritingDraft: (day: number, draft: string) => void;
  markSectionComplete: (day: number, section: string, complete: boolean) => void;
};

export const useLessonProgressStore = create<LessonProgressState>()(
  persist(
    (set) => ({
      activeSections: {},
      answers: {},
      writingDrafts: {},
      completedSections: {},
      setActiveSection: (day, section) => set((state) => ({ activeSections: { ...state.activeSections, [day]: section } })),
      setAnswer: (day, section, questionId, answer) => set((state) => ({
        answers: { ...state.answers, [day]: { ...state.answers[day], [section]: { ...state.answers[day]?.[section], [questionId]: answer } } },
      })),
      setWritingDraft: (day, draft) => set((state) => ({ writingDrafts: { ...state.writingDrafts, [day]: draft } })),
      markSectionComplete: (day, section, complete) => set((state) => ({
        completedSections: { ...state.completedSections, [day]: { ...state.completedSections[day], [section]: complete } },
      })),
    }),
    { name: 'topik-learning-session-v1' }
  )
);
