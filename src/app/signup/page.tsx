'use client';

import Link from 'next/link';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getSupabasePublicConfig } from '@/lib/supabase/env';

export default function SignupPage() {
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [name,setName]=useState(''); const [error,setError]=useState(''); const [sent,setSent]=useState(false);
  const configured=Boolean(getSupabasePublicConfig());
  const submit=async(event:React.FormEvent)=>{event.preventDefault();if(!configured){setError('Cần cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');return;}const supabase=createClient();const {error}=await supabase.auth.signUp({email,password,options:{data:{display_name:name},emailRedirectTo:`${window.location.origin}/auth/callback`}});if(error)setError(error.message);else setSent(true);};
  return <main className="grid min-h-screen place-items-center bg-[#f7f8f5] px-4"><form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"><p className="text-xs font-black uppercase text-emerald-500">TopikWay</p><h1 className="mt-1 text-2xl font-black">Tạo tài khoản</h1>{sent?<p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">Kiểm tra email để xác nhận tài khoản.</p>:<><input required value={name} onChange={e=>setName(e.target.value)} placeholder="Tên hiển thị" className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-3"/><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3"/><input required type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mật khẩu (tối thiểu 8 ký tự)" className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-3"/><button className="mt-5 w-full rounded-xl bg-emerald-500 py-3 font-black text-white">Đăng ký</button></>}{error&&<p className="mt-3 text-sm text-rose-600">{error}</p>}<p className="mt-5 text-center text-sm text-slate-500">Đã có tài khoản? <Link className="font-black text-emerald-600" href="/login">Đăng nhập</Link></p></form></main>;
}
