'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Check, Crown, LockKeyhole, MapPin, Star } from 'lucide-react';
import { lessons, phases } from '@/data/course';
import { useProgressStore } from '@/store/progress';
import { useGamificationStore } from '@/store/gamification';

const NODE_GAP = 112;
const getX = (day: number) => {
  const pattern = [50, 31, 17, 31, 50, 69, 83, 69];
  return pattern[(day - 1) % pattern.length];
};

export function LearningPath() {
  const { completedDays, currentDay, syncFromServer } = useProgressStore();
  const game = useGamificationStore();
  useEffect(() => {
    fetch('/api/progress').then((response) => response.ok ? response.json() : null).then((progress) => {
      if (progress?.configured) syncFromServer(progress);
    }).catch(() => undefined);
  }, [syncFromServer]);

  useEffect(() => {
    fetch('/api/gamification').then((response) => response.ok ? response.json() : null).then((data) => {
      if (data) game.sync({ source: data.source, totalXp: data.totalXp, level: data.level, xpIntoLevel: data.xpIntoLevel, xpToNextLevel: data.xpToNextLevel, currentStreak: data.currentStreak, longestStreak: data.longestStreak, completedLessons: data.completedLessons, dailyGoal: data.dailyGoal, achievements: data.achievements, transactions: data.transactions });
    }).catch(() => undefined);
  }, [game]);

  const [lockedDay, setLockedDay] = useState<number | null>(null);
  const height = lessons.length * NODE_GAP + 130;

  const lines = useMemo(() => lessons.slice(0, -1).map((lesson, index) => {
    const x1 = getX(lesson.day); const x2 = getX(lesson.day + 1);
    const y1 = 92 + index * NODE_GAP; const y2 = 92 + (index + 1) * NODE_GAP;
    return `M ${x1} ${y1} C ${x1} ${y1 + NODE_GAP * 0.55}, ${x2} ${y2 - NODE_GAP * 0.55}, ${x2} ${y2}`;
  }), []);

  return (
    <div className="mx-auto max-w-[1180px] px-3 pb-24 lg:px-6">
      <div className="mb-5 grid gap-3 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-20 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-sm font-black text-slate-900"><MapPin size={18} className="text-emerald-500" /> Giai đoạn học tập</div>
            <div className="space-y-1">
              {phases.map((phase) => (
                <a href={`#phase-${phase.id}`} key={phase.id} className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-black text-white" style={{ background: phase.color }}>{phase.id}</span>
                  <span><span className="block text-xs font-black text-slate-700">{phase.shortName}</span><span className="text-[10px] text-slate-400">Ngày {phase.startDay}–{phase.endDay}</span></span>
                </a>
              ))}
            </div>
          </div>
        </aside>

        <main>
          {phases.map((phase) => {
            const phaseLessons = lessons.filter((lesson) => lesson.phaseId === phase.id);
            return (
              <section id={`phase-${phase.id}`} key={phase.id}>
                <div className="sticky top-[72px] z-20 mb-4 mt-2 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-2xl text-sm font-black text-white" style={{ background: phase.color }}>{phase.id}</span>
                      <div><h2 className="text-sm font-black text-slate-900 sm:text-base">Giai đoạn {phase.id}: {phase.name}</h2><p className="text-xs text-slate-400">Ngày {phase.startDay}–{phase.endDay}</p></div>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">{phase.endDay - phase.startDay + 1} ngày</span>
                  </div>
                </div>

                <div className="relative mx-auto max-w-[720px]" style={{ height: phaseLessons.length * NODE_GAP + 20 }}>
                  <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                    {phaseLessons.slice(0, -1).map((lesson, localIndex) => {
                      const globalIndex = lessons.indexOf(lesson);
                      const y1 = 92 + globalIndex * NODE_GAP;
                      const y2 = 92 + (globalIndex + 1) * NODE_GAP;
                      const x1 = getX(lesson.day); const x2 = getX(lesson.day + 1);
                      const phaseTop = (phase.startDay - 1) * NODE_GAP;
                      const localY1 = y1 - phaseTop;
                      const localY2 = y2 - phaseTop;
                      const viewScale = 1 / (phaseLessons.length * NODE_GAP + 20) * 100;
                      return <path key={lesson.day} d={`M ${x1} ${localY1 * viewScale} C ${x1} ${(localY1 + NODE_GAP * 0.55) * viewScale}, ${x2} ${(localY2 - NODE_GAP * 0.55) * viewScale}, ${x2} ${localY2 * viewScale}`} fill="none" stroke="#dbe3df" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />;
                    })}
                  </svg>

                  {phaseLessons.map((lesson, index) => {
                    const completed = completedDays.includes(lesson.day);
                    const isCurrent = lesson.day === currentDay;
                    const locked = lesson.day > currentDay && !completed;
                    const x = getX(lesson.day);
                    const milestone = lesson.isMilestone;

                    return (
                      <div key={lesson.day} className="absolute -translate-x-1/2" style={{ left: `${x}%`, top: index * NODE_GAP + 28 }}>
                        {locked ? (
                          <button onClick={() => setLockedDay(lesson.day)} aria-label={`Ngày ${lesson.day} đang khóa`} className="group relative grid size-[72px] place-items-center rounded-full border-[7px] border-white bg-slate-200 text-slate-400 shadow-[0_5px_0_#cbd5e1,0_12px_24px_rgba(15,23,42,.12)] transition hover:-translate-y-1">
                            {milestone ? <Crown size={27} /> : <LockKeyhole size={24} />}
                            <span className="absolute -bottom-8 whitespace-nowrap text-xs font-black text-slate-500">Ngày {lesson.day}</span>
                          </button>
                        ) : (
                          <Link href={`/lesson/${lesson.day}`} aria-label={`Mở ngày ${lesson.day}`} className={`group relative grid size-[72px] place-items-center rounded-full border-[7px] border-white transition hover:-translate-y-1 ${completed ? 'bg-emerald-500 text-white shadow-[0_6px_0_#15803d,0_14px_24px_rgba(34,197,94,.22)]' : isCurrent ? 'bg-emerald-400 text-white shadow-[0_6px_0_#16a34a,0_0_0_10px_rgba(74,222,128,.18),0_14px_28px_rgba(34,197,94,.25)] animate-[pulse_2.4s_ease-in-out_infinite]' : 'bg-emerald-400 text-white shadow-[0_6px_0_#16a34a]'}`}>
                            {milestone ? <Crown size={29} /> : completed ? <Check size={30} strokeWidth={4} /> : <Star size={29} fill="currentColor" />}
                            <span className="absolute -bottom-8 whitespace-nowrap text-xs font-black text-slate-600">Ngày {lesson.day}</span>
                          </Link>
                        )}
                        {(milestone || index === 0) && (
                          <div className="absolute left-1/2 top-[82px] w-52 -translate-x-1/2 text-center">
                            <div className="inline-block rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500 shadow-sm">{lesson.milestoneLabel ?? 'Bắt đầu'}</div>
                            <div className="mt-1 line-clamp-1 text-xs font-bold text-slate-700">{lesson.title}</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </main>
      </div>

      {lockedDay && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/30 p-4 backdrop-blur-sm" onClick={() => setLockedDay(null)}>
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-slate-100 text-slate-400"><LockKeyhole size={28} /></div>
            <h3 className="text-lg font-black text-slate-900">Hoàn thành Ngày {lockedDay - 1}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">Bạn cần đạt đủ điểm các kỹ năng và hoàn thành bài kiểm tra cuối ngày để mở khóa Ngày {lockedDay}.</p>
            <button onClick={() => setLockedDay(null)} className="mt-5 w-full rounded-xl bg-emerald-500 py-3 font-black text-white shadow-[0_4px_0_#15803d]">Đã hiểu</button>
          </div>
        </div>
      )}
    </div>
  );
}
