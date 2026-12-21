export type LessonStatus = 'completed' | 'current' | 'locked';

export type LearningPhase = {
  id: number;
  name: string;
  shortName: string;
  description: string;
  startDay: number;
  endDay: number;
  color: string;
};

export type DailyLesson = {
  day: number;
  title: string;
  subtitle: string;
  phaseId: number;
  isMilestone: boolean;
  milestoneLabel?: string;
};
