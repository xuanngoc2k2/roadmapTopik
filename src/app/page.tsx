'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { ArrowRight, Award, Flame, LockKeyhole, Star, Trophy, Zap } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { courseMeta, lessons, phases } from '@/data/course';
import { Progress } from '@/components/ui/progress';
import { useGamificationStore } from '@/store/gamification';

export default function Dashboard() {
  const game = useGamificationStore();
  useEffect(() => {
    fetch('/api/gamification').then((response) => response.ok ? response.json() : null).then((data) => {
      if (data) game.sync({
        source: data.source,
        totalXp: data.totalXp,
        level: data.level,
        xpIntoLevel: data.xpIntoLevel,
        xpToNextLevel: data.xpToNextLevel,
        currentStreak: data.currentStreak,
        longestStreak: data.longestStreak,
        completedLessons: data.completedLessons,
        dailyGoal: data.dailyGoal,
        achievements: data.achievements,
        transactions: data.transactions,
      });
    }).catch(() => undefined);
  }, [game.sync]);

  const completed = game.completedLessons;
  const current = Math.min(courseMeta.totalDays, completed + 1);
  const progress = (completed / courseMeta.totalDays) * 100;
  const phase = phases.find((item) => current >= item.startDay && current <= item.endDay)!;

  return (
    <AppShell>
      <main className="mx-auto max-w-[1180px] px-4 py-6 lg:px-6">
        {game.notifications.length > 0 && <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><b>{game.notifications[0].title}</b> — {game.notifications[0].message}</div>}
        <section className="mb-6 overflow-hidden rounded-[28px] bg-slate-900 px-5 py-6 text-white shadow-xl sm:px-8 sm:py-8">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <p className="mb-2 text-xs font-black uppercase tracking-[0.18em] text-emerald-400">Hành trình TOPIK II • {game.source === 'server' ? 'Máy chủ' : 'Chế độ phát triển'}</p>
              <h1 className="text-2xl font-black sm:text-4xl">Chào mừng trở lại! <span className="inline-block">👋</span></h1>
              <p className="mt-2 text-sm text-slate-300">Cấp {game.level} • {game.totalXp} XP • Mục tiêu Level 3–4 • Ngày {current}/142</p>
              <div className="mt-5 max-w-xl"><Progress value={progress} /></div>
            </div>
            <Link href={`/lesson/${current}`} className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-sm font-black shadow-[0_5px_0_#15803d] transition hover:-translate-y-0.5">Tiếp tục học <ArrowRight size={18} /></Link>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: 'Chuỗi học', value: `${game.currentStreak} ngày`, icon: Flame, color: 'text-orange-500', bg: 'bg-orange-50' },
            { label: 'Tổng XP', value: game.totalXp.toLocaleString('vi-VN'), icon: Zap, color: 'text-amber-500', bg: 'bg-amber-50' },
            { label: 'Đã hoàn thành', value: `${completed}/142`, icon: Star, color: 'text-emerald-500', bg: 'bg-emerald-50' },
            { label: 'Cấp độ', value: `Level ${game.level}`, icon: Trophy, color: 'text-violet-500', bg: 'bg-violet-50' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className={`mb-3 grid size-9 place-items-center rounded-xl ${stat.bg} ${stat.color}`}><stat.icon size={18} /></div>
              <p className="text-xl font-black text-slate-900">{stat.value}</p><p className="text-xs font-bold text-slate-400">{stat.label}</p>
            </div>
          ))}
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="rounded-3xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-slate-400">MỤC TIÊU HÔM NAY</p><p className="mt-2 text-xl font-black">{game.dailyGoal.xp}/{game.dailyGoal.xpTarget} XP</p><Progress value={(game.dailyGoal.xp/game.dailyGoal.xpTarget)*100} className="mt-3" /></div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-slate-400">BÀI HỌC</p><p className="mt-2 text-xl font-black">{game.dailyGoal.lessons}/{game.dailyGoal.lessonTarget}</p><Progress value={(game.dailyGoal.lessons/game.dailyGoal.lessonTarget)*100} className="mt-3" /></div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold text-slate-400">CHUỖI DÀI NHẤT</p><p className="mt-2 text-xl font-black">{game.longestStreak} ngày</p></div>
        </section>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold text-emerald-500">HÔM NAY</p><h2 className="text-lg font-black text-slate-900">Bài học kế tiếp</h2></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-600">Ngày {current}</span></div>
            <Link href={`/lesson/${current}`} className="flex items-center gap-4 rounded-2xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40">
              <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-emerald-500 text-2xl font-black text-white shadow-[0_5px_0_#15803d]">{current}</div>
              <div className="min-w-0 flex-1"><h3 className="font-black text-slate-900">{lessons[current - 1].title}</h3><p className="mt-1 text-sm text-slate-500">Từ vựng • Ngữ pháp • Đọc • Nghe • Viết</p></div><ArrowRight className="text-slate-300" />
            </Link>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-black text-slate-900">Thành tích gần đây</h2><Award className="text-amber-400" /></div>
            {game.achievements.length ? game.achievements.slice(0, 3).map((item) => <div key={item.key} className="mb-2 flex items-center gap-3 rounded-2xl bg-amber-50 p-3"><div className="grid size-10 place-items-center rounded-xl bg-amber-400 text-white"><Trophy size={18} /></div><div><p className="text-sm font-black">{item.title}</p><p className="text-xs text-slate-400">{game.source === 'server' ? 'Máy chủ' : 'Phát triển'}</p></div></div>) : <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 opacity-70"><div className="grid size-10 place-items-center rounded-xl bg-slate-200 text-slate-400"><LockKeyhole size={18} /></div><div><p className="text-sm font-black">Chưa có thành tích mới</p><p className="text-xs text-slate-400">Hoàn thành bài học để mở khóa</p></div></div>}
            {game.transactions.length > 0 && <div className="mt-4 border-t border-slate-100 pt-3"><p className="mb-2 text-xs font-black text-slate-400">XP GẦN ĐÂY</p>{game.transactions.slice(0, 3).map((transaction) => <div key={transaction.id} className="flex items-center justify-between py-1 text-xs"><span className="font-bold text-slate-600">{transaction.eventKey}</span><span className="font-black text-amber-500">+{transaction.xp} XP</span></div>)}</div>}
          </section>
        </div>
      </main>
    </AppShell>
  );
}
