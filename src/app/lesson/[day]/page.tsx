'use client';

import { use } from 'react';
import { LearningEngine } from '@/components/learning-engine';

export default function LessonPage({ params }: { params: Promise<{ day: string }> }) {
	const { day: dayParam } = use(params);
	const day = Math.max(1, Math.min(142, Number(dayParam) || 1));
	return <LearningEngine day={day} />;
}
