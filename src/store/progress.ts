'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type ProgressState = {
  completedDays: number[];
  currentDay: number;
  xp: number;
  streak: number;
  completeLesson: (day: number, xpReward?: number) => void;
  syncFromServer: (progress: { completedDays?: number[]; currentDay?: number; xp?: number; streak?: number }) => void;
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      completedDays: [],
      currentDay: 1,
      xp: 0,
      streak: 0,
      completeLesson: (day, xpReward = 100) => {
        const completed = get().completedDays;
        if (completed.includes(day)) return;
        set({ completedDays: [...completed, day].sort((a, b) => a - b), xp: get().xp });
      },
      syncFromServer: (progress) => {
        set({
          completedDays: progress.completedDays ?? [],
          currentDay: progress.currentDay ?? 1,
          xp: progress.xp ?? 0,
          streak: progress.streak ?? 0,
        });
      },
    }),
    { name: 'topik-progress-v1' }
  )
);
