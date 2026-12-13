import { FlashcardSrsRecord } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Zero-penalty Spaced Repetition scheduler tailored for middle & high school revision.
 * - Difficult / "À revoir" cards appear frequently (re-queued right away & next day).
 * - Mastered cards space out progressively: 1j -> 3j -> 7j -> 14j -> 30j -> 45j.
 * - Missing multiple days NEVER subtracts XP, points, ease harshly, or adds any penalty.
 */
export function reviewSrsCard(
  prev: FlashcardSrsRecord | undefined,
  cardId: string,
  mastered: boolean,
  now = new Date()
): FlashcardSrsRecord {
  const nowIso = now.toISOString();
  const baseEase = prev?.ease ?? 2.5;
  const prevReps = prev?.repetitions ?? 0;
  const prevLapses = prev?.lapses ?? 0;

  if (!mastered) {
    // Gentle reset without punishment: bring card back right away (today / 4h later)
    return {
      cardId,
      repetitions: 0,
      intervalDays: 0,
      ease: Math.max(1.6, Number((baseEase - 0.15).toFixed(2))),
      lapses: prevLapses + 1,
      dueAt: nowIso,
      lastReviewedAt: nowIso,
      lastOutcome: 'review',
    };
  }

  const nextReps = prevReps + 1;
  let intervalDays: number;
  if (nextReps === 1) {
    intervalDays = 1;
  } else if (nextReps === 2) {
    intervalDays = 3;
  } else if (nextReps === 3) {
    intervalDays = 7;
  } else {
    const prevInterval = Math.max(3, prev?.intervalDays ?? 3);
    intervalDays = Math.min(45, Math.round(prevInterval * baseEase));
  }

  const nextEase = Math.min(2.8, Number((baseEase + 0.08).toFixed(2)));
  const dueAt = new Date(now.getTime() + intervalDays * DAY_MS).toISOString();

  return {
    cardId,
    repetitions: nextReps,
    intervalDays,
    ease: nextEase,
    lapses: prevLapses,
    dueAt,
    lastReviewedAt: nowIso,
    lastOutcome: 'mastered',
  };
}

export function isCardDueToday(
  record: FlashcardSrsRecord | undefined,
  now = new Date()
): boolean {
  if (!record) return true;
  if (record.lastOutcome === 'review') return true;
  const dueTs = Date.parse(record.dueAt);
  if (!Number.isFinite(dueTs)) return true;
  // End of today counts as due today so morning/afternoon reviews don't split awkwardly
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  return dueTs <= endOfToday.getTime();
}

export function getCardPriorityScore(
  cardId: string,
  srsCards: Record<string, FlashcardSrsRecord>,
  reviewSet: Set<string>,
  masteredSet: Set<string>
): number {
  const rec = srsCards[cardId];
  if (reviewSet.has(cardId) || rec?.lastOutcome === 'review') {
    return 0; // Difficult cards first
  }
  if (!rec && !masteredSet.has(cardId)) {
    return 1; // New unreviewed cards next
  }
  if (rec && isCardDueToday(rec)) {
    return 2; // Scheduled due today
  }
  return 3 + (rec?.intervalDays ?? 1); // Already spaced out for later
}

export function sortCardIdsBySrs<T extends { id: string }>(
  cards: T[],
  srsCards: Record<string, FlashcardSrsRecord>,
  reviewIds: string[],
  masteredIds: string[]
): T[] {
  const reviewSet = new Set(reviewIds);
  const masteredSet = new Set(masteredIds);
  return [...cards].sort((a, b) => {
    const scoreA = getCardPriorityScore(a.id, srsCards, reviewSet, masteredSet);
    const scoreB = getCardPriorityScore(b.id, srsCards, reviewSet, masteredSet);
    if (scoreA !== scoreB) return scoreA - scoreB;
    const lapsesA = srsCards[a.id]?.lapses ?? 0;
    const lapsesB = srsCards[b.id]?.lapses ?? 0;
    return lapsesB - lapsesA;
  });
}

export function formatNextReviewLabel(record?: FlashcardSrsRecord): string {
  if (!record) return 'Nouvelle carte';
  if (record.lastOutcome === 'review' || record.intervalDays === 0) {
    return 'À revoir aujourd’hui';
  }
  if (isCardDueToday(record)) {
    return 'Prévue aujourd’hui';
  }
  if (record.intervalDays === 1) return 'Prochaine révision : demain';
  return `Prochaine révision dans ${record.intervalDays} j`;
}

export function countDueCards(
  cardIds: string[],
  srsCards: Record<string, FlashcardSrsRecord>,
  reviewIds: string[]
): { dueToday: number; difficult: number; masteredSpaced: number } {
  const reviewSet = new Set(reviewIds);
  let dueToday = 0;
  let difficult = 0;
  let masteredSpaced = 0;

  for (const id of cardIds) {
    const rec = srsCards[id];
    const isDiff = reviewSet.has(id) || rec?.lastOutcome === 'review';
    if (isDiff) {
      difficult += 1;
      dueToday += 1;
      continue;
    }
    if (isCardDueToday(rec)) {
      dueToday += 1;
    } else {
      masteredSpaced += 1;
    }
  }

  return { dueToday, difficult, masteredSpaced };
}
