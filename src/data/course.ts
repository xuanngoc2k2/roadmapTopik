import type { DailyLesson, LearningPhase } from '@/types/course';
import curriculum from './curriculum.json';

export const phases: LearningPhase[] = [
  { id: 1, name: 'Khởi động', shortName: 'Khởi động', description: 'Củng cố nền tảng TOPIK I', startDay: 1, endDay: 20, color: '#22c55e' },
  { id: 2, name: 'Ngữ pháp nền tảng', shortName: 'Nền tảng', description: 'Mở rộng cấu trúc câu', startDay: 21, endDay: 45, color: '#14b8a6' },
  { id: 3, name: 'Mở rộng đọc hiểu', shortName: 'Đọc hiểu', description: 'Tăng tốc kỹ năng đọc', startDay: 46, endDay: 70, color: '#6366f1' },
  { id: 4, name: 'Nghe – viết thực chiến', shortName: 'Nghe viết', description: 'Chiến thuật hai kỹ năng khó', startDay: 71, endDay: 95, color: '#f59e0b' },
  { id: 5, name: 'Phản xạ TOPIK', shortName: 'Phản xạ', description: 'Luyện đề và quản lý thời gian', startDay: 96, endDay: 120, color: '#f97316' },
  { id: 6, name: 'Đích đến Level 3–4', shortName: 'Level 3–4', description: 'Tổng ôn và thi thử', startDay: 121, endDay: 142, color: '#ef4444' },
];

const topicLabels = [
  'Gia đình & cuộc sống', 'Trường học & công việc', 'Nội dung hàng ngày', 'Mua sắm & ẩm thực',
  'Du lịch & địa điểm', 'Sức khỏe & cảm xúc', 'Xã hội & môi trường', 'Tin tức & truyền thông',
  'Văn hóa & nghệ thuật', 'Công nghệ & tương lai', 'Quan hệ & giao tiếp', 'Kinh tế & công việc'
];

export const lessons: DailyLesson[] = Array.from({ length: 142 }, (_, index) => {
  const day = index + 1;
  const phase = phases.find((item) => day >= item.startDay && day <= item.endDay)!;
  const isWeekly = day % 7 === 0;
  const isPhaseEnd = day === phase.endDay;
  const isMilestone = isWeekly || isPhaseEnd;

  return {
    day,
    title: isPhaseEnd ? `Tổng ôn giai đoạn ${phase.id}` : curriculum[index]?.title ?? topicLabels[index % topicLabels.length],
    subtitle: isPhaseEnd ? 'Bài đánh giá cột mốc' : curriculum[index]?.subtitle ?? 'Bài học phát triển 4 kỹ năng',
    phaseId: phase.id,
    isMilestone,
    milestoneLabel: isPhaseEnd ? 'Cột mốc' : isWeekly ? 'Tuần' : undefined,
  };
});

export const courseMeta = {
  name: 'TOPIK II Level 3–4',
  startDate: '10/12/2026',
  endDate: '30/04/2027',
  totalDays: 142,
};
