import Link from 'next/link';
import { BarChart3, BookOpen, Bot, Flame, Map, NotebookPen, Trophy, User } from 'lucide-react';
import { LogoutButton } from '@/components/logout-button';

const nav = [
	{ href: '/', label: 'Tổng quan', icon: BarChart3 },
	{ href: '/learning-path', label: 'Hành trình', icon: Map },
	{ href: '/lesson/1', label: 'Bài học', icon: BookOpen },
	{ href: '/achievements', label: 'Thành tích', icon: Trophy },
	{ href: '/ai-tutor', label: 'AI Tutor', icon: Bot },
	{ href: '/error-notebook', label: 'Sổ lỗi', icon: NotebookPen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
	return (
		<div className="min-h-screen bg-[#f7f8f5]">
			<header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur">
				<div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between px-4 lg:px-6">
					<Link
						href="/"
						className="flex items-center gap-2 font-black text-slate-900"
					>
						<span className="grid size-9 place-items-center rounded-xl bg-emerald-500 text-white shadow-sm">
							한
						</span>
						<span>
							Topik<span className="text-emerald-500">Way</span>
						</span>
					</Link>
					<nav className="hidden items-center gap-1 md:flex">
						{nav.map((item) => (
							<Link
								key={item.href}
								href={item.href}
								className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
							>
								<item.icon size={18} /> {item.label}
							</Link>
						))}
					</nav>
					<div className="flex items-center gap-2">
						<div className="flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-2 text-sm font-black text-orange-500">
							<Flame size={17} fill="currentColor" /> 12
						</div>
						<LogoutButton />
					</div>
				</div>
			</header>
			{children}
			<nav className="fixed inset-x-0 bottom-0 z-50 flex border-t border-slate-200 bg-white px-2 py-2 md:hidden">
				{nav.slice(0, 4).map((item) => (
					<Link
						key={item.href}
						href={item.href}
						className="flex flex-1 flex-col items-center gap-1 py-1 text-[10px] font-bold text-slate-500"
					>
						<item.icon size={19} /> {item.label}
					</Link>
				))}
			</nav>
		</div>
	);
}
