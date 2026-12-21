import { AppShell } from '@/components/app-shell';
import { Award, Flame, Star, Trophy } from 'lucide-react';

export default function AchievementsPage() {
  const achievements = [
    { title: 'Bước khởi đầu', detail: 'Hoàn thành bài học đầu tiên', icon: Star, earned: true, color: 'bg-emerald-500' },
    { title: 'Chuỗi 7 ngày', detail: 'Học liên tiếp 7 ngày', icon: Flame, earned: true, color: 'bg-orange-500' },
    { title: 'Nửa chặng đường', detail: 'Hoàn thành 50 ngày', icon: Award, earned: false, color: 'bg-slate-300' },
    { title: 'Nhà vô địch TOPIK', detail: 'Hoàn thành 100 ngày', icon: Trophy, earned: false, color: 'bg-slate-300' },
  ];

  return (
    <AppShell>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-black text-slate-900">Thành tích</h1>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {achievements.map((item) => (
            <div key={item.title} className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className={`grid size-14 shrink-0 place-items-center rounded-2xl text-white ${item.color}`}><item.icon /></div>
              <div><h2 className="font-black text-slate-900">{item.title}</h2><p className="mt-1 text-sm text-slate-500">{item.detail}</p><p className={`mt-2 text-xs font-black ${item.earned ? 'text-emerald-500' : 'text-slate-400'}`}>{item.earned ? 'Đã đạt' : 'Chưa đạt'}</p></div>
            </div>
          ))}
        </div>
      </main>
    </AppShell>
  );
}
