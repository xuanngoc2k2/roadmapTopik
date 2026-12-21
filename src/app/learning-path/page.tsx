import { AppShell } from '@/components/app-shell';
import { LearningPath } from '@/components/learning-path';

export default function LearningPathPage() {
  return (
    <AppShell>
      <main className="pt-5">
        <LearningPath />
      </main>
    </AppShell>
  );
}
