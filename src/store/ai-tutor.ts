'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TutorMessage = { id: string; role: 'user'|'assistant'; content: string; timestamp: string };
export type ErrorNote = { id: string; lessonId: string; questionId: string; submittedAnswer: string; correctAnswer?: string; category: 'vocabulary'|'grammar'|'reading'|'listening'|'writing'|'question_requirements'; aiExplanation: string; resolved: boolean; timestamp: string };

type AiTutorState = {
  messages: TutorMessage[];
  errorNotes: ErrorNote[];
  addMessage: (role: TutorMessage['role'], content: string) => void;
  addErrorNote: (note: Omit<ErrorNote,'id'|'timestamp'|'resolved'>) => void;
  markResolved: (id: string) => void;
  clearMessages: () => void;
};

export const useAiTutorStore = create<AiTutorState>()(
  persist(
    (set) => ({
      messages: [], errorNotes: [],
      addMessage: (role, content) => set((state) => ({ messages: [...state.messages, { id: crypto.randomUUID?.() ?? `${Date.now()}`, role, content, timestamp: new Date().toISOString() }].slice(-100) })),
      addErrorNote: (note) => set((state) => {
        const exists = state.errorNotes.some((item) => item.lessonId===note.lessonId && item.questionId===note.questionId);
        if (exists) return state;
        return { errorNotes: [{ ...note, id: crypto.randomUUID?.() ?? `${Date.now()}`, resolved: false, timestamp: new Date().toISOString()}, ...state.errorNotes].slice(0, 500) };
      }),
      markResolved: (id) => set((state) => ({ errorNotes: state.errorNotes.map((item) => item.id===id ? { ...item, resolved: true } : item) })),
      clearMessages: () => set({ messages: [] }),
    }),
    { name: 'topik-ai-tutor-v1' }
  )
);
