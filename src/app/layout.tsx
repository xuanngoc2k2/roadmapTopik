import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TopikWay — Hành trình TOPIK II',
  description: 'Nền tảng luyện TOPIK II Level 3–4 theo hành trình 142 ngày.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
