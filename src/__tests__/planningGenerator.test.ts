import { describe, expect, it } from 'vitest';
import {
  generateExamRevisionPlan,
  isTaskForThisWeek,
  isTaskForToday,
  postponeTaskOneDay,
} from '../utils/planningGenerator';

describe('planningGenerator', () => {
  it('generates spaced revision sessions before the exam date', () => {
    const now = new Date(2026, 9, 12); // Monday 2026-10-12
    const tasks = generateExamRevisionPlan({
      now,
      exam: {
        id: 'ex-1',
        subjectId: 'maths',
        chapterTitle: 'Théorème de Pythagore',
        examDateIso: '2026-10-19',
        availableDays: ['Lundi', 'Mercredi', 'Vendredi', 'Dimanche'],
        minutesPerSession: 20,
        createdAt: now.toISOString(),
      },
    });

    expect(tasks.length).toBeGreaterThanOrEqual(2);
    expect(tasks.length).toBeLessThanOrEqual(4);
    expect(tasks.every((t) => t.sourceExamId === 'ex-1')).toBe(true);
    expect(tasks.every((t) => (t.dateIso ?? '') < '2026-10-19')).toBe(true);
    expect(tasks.some((t) => t.activityKind === 'course')).toBe(true);
    expect(tasks.some((t) => t.activityKind === 'quiz')).toBe(true);
  });

  it('postpones a task by +1 day and matches today/week filters', () => {
    const now = new Date(2026, 9, 12);
    const task = {
      id: 't1',
      day: 'Aujourd’hui',
      dateIso: '2026-10-12',
      subjectId: 'francais' as const,
      title: 'Relire le chapitre',
      durationMin: 15,
      done: false,
    };

    expect(isTaskForToday(task, now)).toBe(true);
    expect(isTaskForThisWeek(task, now)).toBe(true);

    const moved = postponeTaskOneDay(task, now);
    expect(moved.dateIso).toBe('2026-10-13');
    expect(moved.day).toBe('Mardi');
    expect(isTaskForToday(moved, now)).toBe(false);
    expect(isTaskForThisWeek(moved, now)).toBe(true);
  });
});
