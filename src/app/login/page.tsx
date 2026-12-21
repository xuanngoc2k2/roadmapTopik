'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getSupabasePublicConfig } from '@/lib/supabase/env';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const configured = Boolean(getSupabasePublicConfig());

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('supabase') === 'missing') {
      setError('Cần cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
    }
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!configured) { setError('Cần cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.'); return; }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setError(error.message); else window.location.href='/learning-path';
  };

  return <main className="grid min-h-screen place-items-center bg-[#f7f8f5] px-4"><form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"><div className="mb-6"><p className="text-xs font-black uppercase text-emerald-500">TopikWay</p><h1 className="mt-1 text-2xl font-black text-slate-900">Đăng nhập</h1></div>{!configured && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">Supabase chưa được cấu hình. Thêm biến môi trường trước khi đăng nhập.</p>}<label className="block text-xs font-black text-slate-500">Email</label><input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="mt-2 mb-4 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-400"/><label className="block text-xs font-black text-slate-500">Mật khẩu</label><input type="password" required value={password} onChange={(e)=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-400"/>{error && <p className="mt-3 text-sm text-rose-600">{error}</p>}<button disabled={loading} className="mt-5 w-full rounded-xl bg-emerald-500 py-3 font-black text-white shadow-[0_4px_0_#15803d]">{loading?'Đang đăng nhập…':'Tiếp tục'}</button><p className="mt-5 text-center text-sm text-slate-500">Chưa có tài khoản? <Link className="font-black text-emerald-600" href="/signup">Đăng ký</Link></p></form></main>;
}
