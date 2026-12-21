export const XP_REWARD_RULES = {
  vocabulary: 10,
  grammar: 10,
  reading: 15,
  listening: 15,
  writing: 20,
  practice: 15,
  final_quiz: 25,
  daily_lesson: 50,
  review_session: 20,
} as const;

export type XpEventKey = keyof typeof XP_REWARD_RULES;

export const LEVEL_THRESHOLDS = [
  { level: 1, xpRequired: 0 },
  { level: 2, xpRequired: 200 },
  { level: 3, xpRequired: 500 },
  { level: 4, xpRequired: 900 },
  { level: 5, xpRequired: 1400 },
  { level: 6, xpRequired: 2000 },
  { level: 7, xpRequired: 2700 },
  { level: 8, xpRequired: 3500 },
  { level: 9, xpRequired: 4400 },
  { level: 10, xpRequired: 5500 },
] as const;

export const DAILY_GOAL = {
  timezone: 'Asia/Ho_Chi_Minh',
  xpTarget: 100,
  lessonTarget: 1,
  vocabularyTarget: 20,
} as const;

export function calculateLevel(totalXp: number) {
  let current: { level: number; xpRequired: number } = { level: 1, xpRequired: 0 };
  for (const threshold of LEVEL_THRESHOLDS) {
    if (totalXp >= threshold.xpRequired) current = threshold;
  }
  const index = LEVEL_THRESHOLDS.findIndex((item) => item.level === current.level);
  const next = LEVEL_THRESHOLDS[index + 1] ?? null;
  return {
    level: current.level,
    currentXp: totalXp,
    xpIntoLevel: totalXp - current.xpRequired,
    xpToNextLevel: next ? next.xpRequired - totalXp : 0,
    nextLevelXp: next?.xpRequired ?? null,
  };
}
