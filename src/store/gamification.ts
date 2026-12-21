'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type GamificationData = {
  source: 'server' | 'development' | 'loading';
  totalXp: number;
  level: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  currentStreak: number;
  longestStreak: number;
  completedLessons: number;
  dailyGoal: { xp: number; xpTarget: number; lessons: number; lessonTarget: number; vocabulary: number; vocabularyTarget: number };
  achievements: Array<{ key: string; title: string; earnedAt: string }>;
  transactions: Array<{ id: string; eventKey: string; xp: number; createdAt: string }>;
  notifications: Array<{ id: string; title: string; message: string }>; 
};

type GamificationState = GamificationData & {
  sync: (data: Partial<GamificationData>) => void;
  pushNotification: (title: string, message: string) => void;
  clearNotifications: () => void;
};

const initial: GamificationData = {
  source: 'loading', totalXp: 0, level: 1, xpIntoLevel: 0, xpToNextLevel: 200,
  currentStreak: 0, longestStreak: 0, completedLessons: 0,
  dailyGoal: { xp: 0, xpTarget: 100, lessons: 0, lessonTarget: 1, vocabulary: 0, vocabularyTarget: 20 },
  achievements: [], transactions: [], notifications: [],
};

export const useGamificationStore = create<GamificationState>()(
  persist(
    (set) => ({
      ...initial,
      sync: (data) => set((state) => ({ ...state, ...data })),
      pushNotification: (title, message) => set((state) => ({
        notifications: [{ id: crypto.randomUUID?.() ?? `${Date.now()}`, title, message }, ...state.notifications].slice(0, 5),
      })),
      clearNotifications: () => set({ notifications: [] }),
    }),
    { name: 'topik-gamification-cache-v1' }
  )
);
