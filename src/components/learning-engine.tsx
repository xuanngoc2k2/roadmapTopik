'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bot, Check, ChevronRight, Headphones, LockKeyhole, RotateCcw, Volume2 } from 'lucide-react';
import curriculum from '@/data/curriculum.json';
import type { CurriculumLesson } from '@/types/curriculum';
import { useLessonProgressStore } from '@/store/lesson-progress';
import { useProgressStore } from '@/store/progress';
import { useGamificationStore } from '@/store/gamification';
import { useAiTutorStore } from '@/store/ai-tutor';

const skills = [
  { id: 'vocabulary', label: 'Từ vựng', korean: '어휘', target: 80 },
  { id: 'grammar', label: 'Ngữ pháp', korean: '문법', target: 80 },
  { id: 'reading', label: 'Đọc', korean: '독해', target: 70 },
  { id: 'listening', label: 'Nghe', korean: '듣기', target: 70 },
  { id: 'writing', label: 'Viết', korean: '쓰기', target: null },
  { id: 'practice', label: 'Luyện tập', korean: '연습', target: 80 },
  { id: 'quiz', label: 'Bài kiểm tra', korean: '평가', target: 80 },
];

export function LearningEngine({ day }: { day: number }) {
  const lesson = curriculum[day - 1] as CurriculumLesson;
  const store = useLessonProgressStore();
  const { syncFromServer, completedDays, currentDay } = useProgressStore();
  const gamification = useGamificationStore();
  const aiTutor = useAiTutorStore();
  const [result, setResult] = useState<Record<string, { score: number; passed: boolean }>>({});
  const [selected, setSelected] = useState<Record<string, string | number | null>>({});
  const [summary, setSummary] = useState(false);

  const active = store.activeSections[day] || 'vocabulary';
  const sectionComplete = store.completedSections[day] || {};
  const progress = Math.round((Object.values(sectionComplete).filter(Boolean).length / skills.length) * 100);

  useEffect(() => {
    fetch('/api/progress').then(r => r.ok ? r.json() : null).then(p => { if (p?.configured) syncFromServer(p); }).catch(() => undefined);
  }, [syncFromServer]);

  if (!lesson) return null;
  const locked = day > currentDay && !completedDays.includes(day);

  const setAnswer = (questionId: string, answer: string | number) => {
    setSelected((state) => ({ ...state, [questionId]: answer }));
    store.setAnswer(day, active, questionId, answer);
  };

  const submitActivity = async (skill: string, extraAnswers: Record<string, string | number | boolean | null> = {}) => {
    let answers: Record<string, string | number | boolean | null> = { ...extraAnswers };
    if (skill === 'writing') answers = { text: store.writingDrafts[day] || '' };
    else if (skill === 'vocabulary') {
      const learned = Object.values(store.answers[day]?.vocabulary || {}).filter((answer) => answer === true).length;
      answers = { learnedCount: learned || 0 };
    } else {
      const activityAnswers = store.answers[day]?.[skill] || {};
      answers = { ...answers, ...activityAnswers };
    }

    const response = await fetch('/api/assessment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lessonDay: day, skill, answers }) });
    const data = await response.json();
    if (!response.ok) return;
    const next = { score: Number(data.score), passed: Boolean(data.passed) };
    setResult((state) => ({ ...state, [skill]: next }));
    store.markSectionComplete(day, skill, next.passed);

    if (next.passed) {
      const eventKey = skill === 'quiz' ? 'final_quiz' : skill;
      const idempotencyKey = `lesson-${day}-${eventKey}`;
      const gamificationResponse = await fetch('/api/gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventKey, idempotencyKey, lessonDay: day, metadata: { score: next.score } }),
      });
      if (gamificationResponse.ok) {
        const reward = await gamificationResponse.json();
        if (reward.xpAwarded > 0) gamification.pushNotification('XP nhận được', `+${reward.xpAwarded} XP • ${skill}`);
      }
    }
  };

  const activeIndex = skills.findIndex((item) => item.id === active);
  const goNext = () => {
    const next = skills[Math.min(activeIndex + 1, skills.length - 1)].id;
    store.setActiveSection(day, next);
  };

  if (locked) return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8f5] p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-slate-100 text-slate-400"><LockKeyhole /></div>
        <h1 className="mt-5 text-xl font-black">Bài học đang khóa</h1>
        <p className="mt-2 text-sm text-slate-500">Hoàn thành Ngày {day - 1} và đạt tất cả tiêu chí đánh giá để mở khóa.</p>
        <Link href="/learning-path" className="mt-6 block rounded-xl bg-emerald-500 py-3 text-center font-black text-white">Quay lại hành trình</Link>
      </div>
    </main>
  );

  const renderQuestion = (question: { id: string; prompt: string; options: string[]; correctAnswer: string; explanation: string }, section: string) => {
    const answer = store.answers[day]?.[section]?.[question.id];
    const selectedOption = typeof answer === 'number' ? answer : question.options.indexOf(String(answer));
    const feedback = selectedOption >= 0 && answer !== null;
    const correct = feedback ? question.options[selectedOption] === question.correctAnswer : false;
    const category: 'vocabulary'|'grammar'|'reading'|'listening'|'writing'|'question_requirements' = section==='reading' ? 'reading' : section==='listening' ? 'listening' : section==='vocabulary' ? 'vocabulary' : section==='writing' ? 'writing' : section==='practice'||section==='quiz' ? 'question_requirements' : 'grammar';

    return (
      <div key={question.id} className="mt-5">
        <p className="font-black text-slate-800">{question.prompt}</p>
        <div className="mt-3 grid gap-2">{question.options.map((option, index) => (
          <button key={option} onClick={() => setAnswer(question.id, index)} className={`rounded-xl border p-3 text-left text-sm ${selectedOption === index ? (option === question.correctAnswer ? 'border-emerald-400 bg-emerald-50' : 'border-rose-400 bg-rose-50') : 'border-slate-200 hover:border-slate-300'}`}>{option}</button>
        ))}</div>
        {feedback && <p className={`mt-3 text-sm font-bold ${correct ? 'text-emerald-600' : 'text-rose-600'}`}>{correct ? 'Đúng' : 'Chưa đúng'} — {question.explanation}</p>}
        {feedback && !correct && <button onClick={() => { aiTutor.addErrorNote({ lessonId: lesson.id, questionId: question.id, submittedAnswer: String(question.options[selectedOption]), correctAnswer: question.correctAnswer, category, aiExplanation: question.explanation }); fetch('/api/error-notebook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lessonId: lesson.id, questionId: question.id, submittedAnswer: String(question.options[selectedOption]), correctAnswer: question.correctAnswer, category, aiExplanation: question.explanation }) }).catch(() => undefined); }} className="mt-2 text-xs font-black text-violet-600">Lưu vào sổ lỗi</button>}
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-[#f7f8f5] pb-24">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
          <Link href="/learning-path" className="grid size-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><ArrowLeft size={20} /></Link>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} /></div>
          <span className="text-xs font-black text-slate-500">{progress}%</span>
          <Link href="/ai-tutor" className="flex items-center gap-1.5 rounded-xl bg-violet-50 px-3 py-2 text-xs font-black text-violet-600"><Bot size={15}/> AI Tutor</Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-5 px-4 py-5 lg:grid-cols-[210px_1fr]">
        <aside className="hidden lg:block"><div className="sticky top-[84px] rounded-2xl border border-slate-200 bg-white p-2">{skills.map((skill) => (
          <button key={skill.id} onClick={() => store.setActiveSection(day, skill.id)} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left ${active === skill.id ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'}`}>
            <span className={`grid size-8 place-items-center rounded-lg text-xs font-black ${sectionComplete[skill.id] ? 'bg-emerald-500 text-white' : 'bg-slate-100'}`}>{sectionComplete[skill.id] ? <Check size={16} /> : skill.korean[0]}</span>
            <span><span className="block text-xs font-black">{skill.label}</span><span className="text-[10px] opacity-60">{skill.target ? `Điểm ≥ ${skill.target}%` : 'Cần nộp bài'}</span></span>
          </button>
        ))}</div></aside>

        <section>
          <div className="mb-4"><p className="text-xs font-black uppercase tracking-widest text-emerald-500">Ngày {day} • {lesson.difficulty}</p><h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">{lesson.title}</h1><p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">Nội dung học đang ở chế độ tạm thời, chưa được xác nhận học thuật hay native-review.</p></div>

          <div className="mb-4 flex gap-2 overflow-x-auto pb-1 lg:hidden">{skills.map((skill) => <button key={skill.id} onClick={() => store.setActiveSection(day, skill.id)} className={`shrink-0 rounded-full px-3 py-2 text-xs font-black ${active === skill.id ? 'bg-emerald-500 text-white' : 'border border-slate-200 bg-white text-slate-500'}`}>{skill.label}</button>)}</div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            {active === 'vocabulary' && <div><p className="text-xs font-black text-emerald-500">TỪ VỰNG</p><h2 className="text-xl font-black">{lesson.vocabulary.length} từ mục tiêu</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{lesson.vocabulary.map((word) => {
              const saved = store.answers[day]?.vocabulary?.[word.korean] === true;
              return <button key={word.korean} onClick={() => store.setAnswer(day, 'vocabulary', word.korean, !saved)} className={`rounded-2xl border p-4 text-left ${saved ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200'}`}><p className="text-lg font-black">{word.korean}</p><p className="mt-1 text-sm text-slate-500">{word.vietnamese}</p><p className="mt-2 text-xs text-slate-400">{word.example}</p></button>;
            })}</div><button onClick={() => submitActivity('vocabulary')} className="mt-5 w-full rounded-xl bg-emerald-500 py-3 font-black text-white">Kiểm tra mức học thuộc</button></div>}

            {active === 'grammar' && <div><p className="text-xs font-black text-emerald-500">NGỮ PHÁP</p><div className="mt-3 space-y-3">{lesson.grammar.map((item) => <div key={item.pattern} className="rounded-2xl bg-slate-50 p-5"><h2 className="text-lg font-black">{item.pattern} • {item.vietnamese}</h2><p className="mt-3 font-bold">{item.example}</p><p className="mt-1 text-sm text-slate-500">{item.exampleVietnamese}</p><p className="mt-3 text-xs text-slate-400">{item.explanation}</p></div>)}</div><button onClick={() => submitActivity('grammar', { reviewed: true })} className="mt-5 rounded-xl bg-emerald-500 px-5 py-3 font-black text-white">Hoàn thành phần ngữ pháp</button></div>}

            {active === 'reading' && <div><p className="text-xs font-black text-emerald-500">ĐỌC HIỂU</p><p className="mt-4 rounded-2xl bg-slate-50 p-5 leading-7">{lesson.reading.passageKorean}</p><p className="mt-3 text-sm text-slate-500">{lesson.reading.passageVietnamese}</p>{lesson.reading.questions.map((question) => renderQuestion(question, 'reading'))}<button onClick={() => submitActivity('reading')} className="mt-5 rounded-xl bg-emerald-500 px-5 py-3 font-black text-white">Kiểm tra bài đọc</button></div>}

            {active === 'listening' && <div><p className="text-xs font-black text-emerald-500">NGHE</p><p className="mt-3 rounded-2xl bg-sky-50 p-4 text-sm text-sky-700">Audio chính thức chưa có. Đây là luyện transcript, không phải bài nghe TOPIK.</p>{lesson.listening.transcriptKorean && <div className="mt-4 rounded-2xl bg-slate-50 p-5"><p className="font-bold">Transcript</p><p className="mt-2 leading-7">{lesson.listening.transcriptKorean}</p><p className="mt-2 text-sm text-slate-500">{lesson.listening.transcriptVietnamese}</p><button onClick={() => { if ('speechSynthesis' in window) { const utterance = new SpeechSynthesisUtterance(lesson.listening.transcriptKorean); utterance.lang = 'ko-KR'; window.speechSynthesis.speak(utterance); } }} className="mt-4 flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-black text-white"><Headphones size={17} /> Đọc transcript bằng giọng trình duyệt</button></div>}{lesson.listening.questions.map((question) => renderQuestion(question, 'listening'))}<button onClick={() => submitActivity('listening')} className="mt-5 rounded-xl bg-emerald-500 px-5 py-3 font-black text-white">Kiểm tra phần transcript</button></div>}

            {active === 'writing' && <div><p className="text-xs font-black text-emerald-500">VIẾT</p><h2 className="mt-1 text-xl font-black">Câu hỏi {lesson.writing.question}</h2><p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">{lesson.writing.prompt}</p><div className="mt-3 flex flex-wrap gap-2">{lesson.writing.rubric.map((item) => <label key={item} className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600"><input type="checkbox" className="mr-2" />{item}</label>)}</div><textarea value={store.writingDrafts[day] || ''} onChange={(event) => store.setWritingDraft(day, event.target.value)} placeholder="한국어로 작성해 보세요..." className="mt-4 min-h-40 w-full resize-none rounded-2xl border border-slate-200 p-4 outline-none focus:border-emerald-400"/><div className="mt-2 text-xs text-slate-400">{(store.writingDrafts[day] || '').trim().length} ký tự</div><button onClick={() => submitActivity('writing')} className="mt-4 rounded-xl bg-emerald-500 px-5 py-3 font-black text-white">Lưu & nộp bản nháp</button></div>}

            {active === 'practice' && <div><p className="text-xs font-black text-emerald-500">LUYỆN TẬP</p>{lesson.practice.slice(0, 8).map((question) => renderQuestion(question, 'practice'))}<button onClick={() => submitActivity('practice')} className="mt-5 rounded-xl bg-emerald-500 px-5 py-3 font-black text-white">Kiểm tra luyện tập</button></div>}

            {active === 'quiz' && <div><p className="text-xs font-black text-emerald-500">BÀI KIỂM TRA CUỐI NGÀY</p>{lesson.assessment.dailyQuiz.map((question) => renderQuestion(question, 'quiz'))}{result.quiz && <p className={`mt-4 rounded-xl p-3 text-sm font-bold ${result.quiz.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{result.quiz.passed ? 'Đạt yêu cầu' : 'Chưa đạt'} — Điểm {result.quiz.score}%</p>}<button onClick={() => submitActivity('quiz')} className="mt-5 flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 font-black text-white"><RotateCcw size={17} /> Kiểm tra đáp án</button></div>}

            {active !== 'quiz' && <button onClick={goNext} className="mt-6 ml-auto flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-black text-slate-600">Tiếp theo <ChevronRight size={17} /></button>}
          </div>

          {active === 'quiz' && <button onClick={async () => {
            if (Object.keys(sectionComplete).length >= skills.length) {
              await fetch('/api/gamification', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eventKey: 'daily_lesson', idempotencyKey: `lesson-${day}-daily_lesson`, lessonDay: day, metadata: { completed: true } }) });
            }
            setSummary(true);
          }} disabled={!Object.keys(sectionComplete).length || Object.keys(sectionComplete).length < skills.length} className="mt-5 w-full rounded-2xl bg-emerald-500 py-4 font-black text-white disabled:opacity-40">Xem tổng kết bài học</button>}
          {summary && <div className="mt-5 rounded-3xl border border-emerald-200 bg-emerald-50 p-6"><h2 className="text-xl font-black text-slate-900">Tổng kết Ngày {day}</h2><p className="mt-2 text-sm text-slate-600">Hoàn thành các phần theo kết quả và bài kiểm tra cuối ngày để nhận trạng thái hoàn thành từ máy chủ.</p><button onClick={() => { window.location.href='/learning-path'; }} className="mt-5 rounded-xl bg-emerald-500 px-5 py-3 font-black text-white">Quay về hành trình</button></div>}
        </section>
      </div>
    </main>
  );
}
