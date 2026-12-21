'use client';

import { User } from 'lucide-react';

export function LogoutButton() {
  return (
    <button
      aria-label="Đăng xuất"
      onClick={async () => {
        await fetch('/api/auth/signout', { method: 'POST' });
        window.location.href = '/login';
      }}
      className="grid size-9 place-items-center rounded-full border-2 border-slate-200 bg-white text-slate-600"
      title="Đăng xuất"
    >
      <User size={18} />
    </button>
  );
}
