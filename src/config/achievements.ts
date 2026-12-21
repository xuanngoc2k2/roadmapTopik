export type AchievementDefinition = {
  key: string;
  title: string;
  description: string;
  category: 'consistency' | 'progress' | 'mastery';
  target: number;
};

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { key: 'first_lesson', title: 'Bước khởi đầu', description: 'Hoàn thành bài học đầu tiên', category: 'progress', target: 1 },
  { key: 'streak_3', title: 'Chuỗi 3 ngày', description: 'Học liên tiếp 3 ngày', category: 'consistency', target: 3 },
  { key: 'streak_7', title: 'Chuỗi 7 ngày', description: 'Học liên tiếp 7 ngày', category: 'consistency', target: 7 },
  { key: 'streak_14', title: 'Chuỗi 14 ngày', description: 'Học liên tiếp 14 ngày', category: 'consistency', target: 14 },
  { key: 'streak_30', title: 'Chuỗi 30 ngày', description: 'Học liên tiếp 30 ngày', category: 'consistency', target: 30 },
  { key: 'lessons_7', title: 'Tuần đầu tiên', description: 'Hoàn thành 7 bài học', category: 'progress', target: 7 },
  { key: 'lessons_30', title: 'Thời gian đều đặn', description: 'Hoàn thành 30 bài học', category: 'progress', target: 30 },
  { key: 'lessons_60', title: 'Chặng 60 ngày', description: 'Hoàn thành 60 bài học', category: 'progress', target: 60 },
  { key: 'lessons_100', title: 'Tiệm cận đích', description: 'Hoàn thành 100 bài học', category: 'progress', target: 100 },
  { key: 'lessons_142', title: 'Hoàn thành hành trình', description: 'Hoàn thành tất cả 142 bài học', category: 'progress', target: 142 },
  { key: 'quiz_passed', title: 'Qua bài kiểm tra', description: 'Vượt qua một bài kiểm tra cuối ngày', category: 'mastery', target: 1 },
  { key: 'high_quiz', title: 'Điểm cao', description: 'Đạt 90% trở lên trong bài kiểm tra', category: 'mastery', target: 90 },
  { key: 'review_session', title: 'Ôn tập chủ động', description: 'Hoàn thành một phiên ôn tập', category: 'mastery', target: 1 },
];
