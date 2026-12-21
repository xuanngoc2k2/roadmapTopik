'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Bot, Copy, Send } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { useAiTutorStore } from '@/store/ai-tutor';

export default function AiTutorPage() {
  const store=useAiTutorStore();
  const [message,setMessage]=useState('');
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');

  const send=async()=>{
    if(!message.trim())return;
    store.addMessage('user',message.trim());
    setLoading(true);setError('');
    const prompt=message.trim();setMessage('');
    try{
      const response=await fetch('/api/ai-tutor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:prompt,lessonId:'topik2-day-1',lessonDay:1,activityType:'vocabulary',targetLevel:'TOPIK 3'})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||'Không thể gọi trợ lý');
      store.addMessage('assistant',data.response.answer);
    }catch(e){setError(e instanceof Error?e.message:'Đã xảy ra lỗi');}
    finally{setLoading(false);}
  };

  return <AppShell><main className="mx-auto min-h-[calc(100vh-64px)] max-w-4xl px-4 py-6"><Link href="/learning-path" className="inline-flex items-center gap-2 text-sm font-black text-slate-500"><ArrowLeft size={18}/> Hành trình</Link><div className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center gap-3 border-b border-slate-100 p-5"><div className="grid size-11 place-items-center rounded-2xl bg-violet-500 text-white"><Bot/></div><div><h1 className="font-black text-slate-900">AI TOPIK Tutor</h1><p className="text-xs text-slate-400">Hỗ trợ học tập • Phản hồi phát triển hoặc nhà cung cấp</p></div></div><div className="h-[430px] overflow-y-auto p-5">{store.messages.length===0&&<p className="mx-auto mt-28 max-w-md text-center text-sm text-slate-400">Hỏi về từ vựng, ngữ pháp, đoạn đọc, câu nghe hoặc bài viết. Trả lời AI không phải điểm thi chính thức.</p>}{store.messages.map((item)=><div key={item.id} className={`mb-3 max-w-[85%] rounded-2xl px-4 py-3 text-sm ${item.role==='user'?'ml-auto bg-emerald-500 text-white':'bg-slate-100 text-slate-700'}`}><p className="whitespace-pre-wrap">{item.content}</p>{item.role==='assistant'&&<button onClick={()=>navigator.clipboard?.writeText(item.content)} className="mt-2 inline-flex items-center gap-1 text-xs font-bold opacity-60"><Copy size={13}/> Sao chép</button>}</div>)}</div><div className="border-t border-slate-100 p-4"><div className="flex gap-2"><input value={message} onChange={(e)=>setMessage(e.target.value)} onKeyDown={(e)=>{if(e.key==='Enter')send();}} placeholder="Hỏi trợ lý TOPIK…" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"/><button onClick={send} disabled={loading||!message.trim()} className="grid size-12 place-items-center rounded-xl bg-violet-500 text-white disabled:opacity-40"><Send size={18}/></button></div>{error&&<p className="mt-2 text-sm text-rose-600">{error}</p>}<p className="mt-2 text-xs text-slate-400">AI_GENERATED • Không phải xác nhận chính thức • Không dùng dữ liệu người học khác</p></div></div></main></AppShell>;
}
