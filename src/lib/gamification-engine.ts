export type StreakInput = {
  previousDate: string | null;
  previousCurrent: number;
  previousLongest: number;
  activityDate: string;
  timezone: string;
};

export function calculateStreak(input: StreakInput) {
  if (!input.previousDate) {
    const current = 1;
    return { currentStreak: current, longestStreak: Math.max(input.previousLongest, current), counted: true };
  }
  if (input.previousDate === input.activityDate) {
    return { currentStreak: input.previousCurrent, longestStreak: input.previousLongest, counted: false };
  }
  const previous = new Date(`${input.previousDate}T12:00:00Z`);
  const activity = new Date(`${input.activityDate}T12:00:00Z`);
  const difference = Math.round((activity.getTime() - previous.getTime()) / 86400000);
  const current = difference === 1 ? input.previousCurrent + 1 : 1;
  return { currentStreak: current, longestStreak: Math.max(input.previousLongest, current), counted: true };
}

export function isDailyGoalComplete(progress: number, target: number) {
  return target > 0 && progress >= target;
}
