'use client';

import { CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { useAiTutorStore } from '@/store/ai-tutor';

export default function ErrorNotebookPage(){
  const store=useAiTutorStore();
  return <AppShell><main className="mx-auto max-w-5xl px-4 py-8"><h1 className="text-2xl font-black text-slate-900">Sổ lỗi cá nhân</h1><p className="mt-1 text-sm text-slate-500">Dữ liệu phát triển lưu trên thiết bị; Supabase RLS chưa được cấu hình.</p><div className="mt-5 space-y-3">{store.errorNotes.length===0?<div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">Chưa có lỗi cần ôn tập.</div>:store.errorNotes.map((note)=><div key={note.id} className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-black text-emerald-500">{note.category} • {note.lessonId}</p><p className="mt-2 text-sm font-bold">Câu {note.questionId}</p><p className="mt-1 text-sm text-slate-500">Bạn trả lời: {note.submittedAnswer} • Đáp án: {note.correctAnswer||'Chưa cung cấp'}</p><p className="mt-2 text-sm text-slate-700">{note.aiExplanation}</p></div><button onClick={()=>store.markResolved(note.id)} disabled={note.resolved} className="flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs font-black text-slate-600 disabled:text-emerald-600"><CheckCircle2 size={16}/>{note.resolved?'Đã hiểu':'Đánh dấu đã hiểu'}</button></div></div>)}</div></main></AppShell>;
}
