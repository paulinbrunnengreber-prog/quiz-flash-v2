import { PlannerExam, PlannerTask } from '../types';
import { getSubjectById } from '../data/curriculum';

export const FRENCH_WEEK_DAYS = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
] as const;

const JS_DAY_TO_FRENCH = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];

export function toLocalDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getFrenchDayName(date: Date): string {
  return JS_DAY_TO_FRENCH[date.getDay()] ?? 'Lundi';
}

export function isTaskForToday(task: PlannerTask, now = new Date()): boolean {
  const todayIso = toLocalDateIso(now);
  if (task.dateIso) {
    return task.dateIso === todayIso;
  }
  const normalized = task.day.trim().toLowerCase();
  return (
    normalized === 'aujourd’hui' ||
    normalized === "aujourd'hui" ||
    normalized === getFrenchDayName(now).toLowerCase()
  );
}

export function isTaskForThisWeek(task: PlannerTask, now = new Date()): boolean {
  if (task.dateIso) {
    const todayIso = toLocalDateIso(now);
    const limit = new Date(now);
    limit.setDate(limit.getDate() + 7);
    const limitIso = toLocalDateIso(limit);
    return task.dateIso >= todayIso && task.dateIso <= limitIso;
  }
  return true;
}

export function postponeTaskOneDay(
  task: PlannerTask,
  now = new Date()
): PlannerTask {
  let baseDate: Date;
  if (task.dateIso) {
    const [y, m, d] = task.dateIso.split('-').map(Number);
    baseDate = new Date(y, (m || 1) - 1, d || 1);
  } else {
    baseDate = new Date(now);
  }
  baseDate.setDate(baseDate.getDate() + 1);
  const nextIso = toLocalDateIso(baseDate);
  const nextFrenchDay = getFrenchDayName(baseDate);

  return {
    ...task,
    day: nextIso === toLocalDateIso(now) ? 'Aujourd’hui' : nextFrenchDay,
    dateIso: nextIso,
  };
}

export function generateExamRevisionPlan(params: {
  exam: PlannerExam;
  now?: Date;
}): PlannerTask[] {
  const { exam, now = new Date() } = params;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [ey, em, ed] = exam.examDateIso.split('-').map(Number);
  if (!ey || !em || !ed) return [];
  const examDate = new Date(ey, em - 1, ed);

  // Stop the day before the exam if possible, or same day if exam is today
  const endLimit = new Date(examDate);
  if (endLimit.getTime() > start.getTime()) {
    endLimit.setDate(endLimit.getDate() - 1);
  }

  const allowedSet = new Set(
    exam.availableDays.length > 0 ? exam.availableDays : FRENCH_WEEK_DAYS
  );

  const candidateDates: Date[] = [];
  const cursor = new Date(start);
  let safety = 0;
  while (cursor.getTime() <= endLimit.getTime() && safety < 45) {
    safety += 1;
    const frDay = getFrenchDayName(cursor);
    if (allowedSet.has(frDay)) {
      candidateDates.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  // Fallback if no matching weekday fell in range
  if (candidateDates.length === 0) {
    candidateDates.push(new Date(start));
  }

  // Pick up to 4 well-spaced dates between start and exam
  const chosenDates: Date[] = [];
  const maxSessions = Math.min(4, candidateDates.length);
  if (maxSessions === 1) {
    chosenDates.push(candidateDates[0]);
  } else {
    for (let i = 0; i < maxSessions; i++) {
      const idx = Math.round(
        (i * (candidateDates.length - 1)) / (maxSessions - 1)
      );
      const d = candidateDates[idx];
      if (!chosenDates.some((x) => toLocalDateIso(x) === toLocalDateIso(d))) {
        chosenDates.push(d);
      }
    }
  }

  const subjectName = getSubjectById(exam.subjectId).name;
  const baseSteps: {
    kind: 'course' | 'flashcards' | 'quiz';
    label: string;
  }[] = [
    { kind: 'course', label: `Relire le cours : ${exam.chapterTitle}` },
    { kind: 'flashcards', label: `Flashcards : ${exam.chapterTitle}` },
    { kind: 'quiz', label: `Quiz d’entraînement : ${exam.chapterTitle}` },
    { kind: 'quiz', label: `Bilan final (${subjectName}) : ${exam.chapterTitle}` },
  ];

  const todayIso = toLocalDateIso(start);

  return chosenDates.map((d, idx) => {
    const step =
      idx === chosenDates.length - 1 && chosenDates.length > 1
        ? baseSteps[2]
        : baseSteps[Math.min(idx, baseSteps.length - 1)];
    const iso = toLocalDateIso(d);
    const frDay = getFrenchDayName(d);
    return {
      id: `plan-exam-${exam.id}-${idx + 1}`,
      day: iso === todayIso ? 'Aujourd’hui' : frDay,
      dateIso: iso,
      subjectId: exam.subjectId,
      title: step.label,
      durationMin: Math.max(5, Math.min(60, exam.minutesPerSession || 15)),
      done: false,
      sourceExamId: exam.id,
      activityKind: step.kind,
      chapterTitle: exam.chapterTitle,
    };
  });
}
