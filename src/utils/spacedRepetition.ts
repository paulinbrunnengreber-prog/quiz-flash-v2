import { FlashcardSrsRating, FlashcardSrsRecord } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SrsRatingMeta {
  rating: FlashcardSrsRating;
  label: string;
  shortHint: string;
}

export const SRS_RATING_OPTIONS: SrsRatingMeta[] = [
  { rating: 'again', label: 'À revoir', shortHint: 'Tout de suite' },
  { rating: 'hard', label: 'Difficile', shortHint: 'Bientôt (1 j)' },
  { rating: 'good', label: 'Bien compris', shortHint: 'Espacé' },
  { rating: 'easy', label: 'Maîtrisé', shortHint: 'Long terme' },
];

export function isReviewOutcome(
  outcome?: FlashcardSrsRecord['lastOutcome']
): boolean {
  return outcome === 'again' || outcome === 'hard' || outcome === 'review';
}

export function isMasteredOutcome(
  outcome?: FlashcardSrsRecord['lastOutcome']
): boolean {
  return outcome === 'good' || outcome === 'easy' || outcome === 'mastered';
}

/**
 * Zero-penalty 4-level Spaced Repetition scheduler for middle & high school revision.
 * - 'again' (À revoir): immediate re-queue today (0 days)
 * - 'hard' (Difficile): gentle 1 day interval, soft ease floor 1.5
 * - 'good' (Bien compris): progressive 1j -> 3j -> 7j -> 14j -> ... up to 45j
 * - 'easy' (Maîtrisé): accelerated 3j -> 7j -> 15j -> 30j -> 45j
 * Missing days NEVER penalizes XP, points, or adds punishments.
 */
export function reviewSrsCard(
  prev: FlashcardSrsRecord | undefined,
  cardId: string,
  ratingOrMastered: FlashcardSrsRating | boolean,
  now = new Date()
): FlashcardSrsRecord {
  const rating: FlashcardSrsRating =
    typeof ratingOrMastered === 'boolean'
      ? ratingOrMastered
        ? 'good'
        : 'again'
      : ratingOrMastered;

  const nowIso = now.toISOString();
  const baseEase = prev?.ease ?? 2.5;
  const prevReps = prev?.repetitions ?? 0;
  const prevLapses = prev?.lapses ?? 0;

  if (rating === 'again') {
    return {
      cardId,
      repetitions: 0,
      intervalDays: 0,
      ease: Math.max(1.5, Number((baseEase - 0.15).toFixed(2))),
      lapses: prevLapses + 1,
      dueAt: nowIso,
      lastReviewedAt: nowIso,
      lastOutcome: 'again',
    };
  }

  if (rating === 'hard') {
    const intervalDays = prevReps >= 2 ? 2 : 1;
    const dueAt = new Date(now.getTime() + intervalDays * DAY_MS).toISOString();
    return {
      cardId,
      repetitions: Math.max(1, prevReps),
      intervalDays,
      ease: Math.max(1.5, Number((baseEase - 0.05).toFixed(2))),
      lapses: prevLapses,
      dueAt,
      lastReviewedAt: nowIso,
      lastOutcome: 'hard',
    };
  }

  const nextReps = prevReps + 1;
  let intervalDays: number;

  if (rating === 'easy') {
    if (nextReps === 1) {
      intervalDays = 3;
    } else if (nextReps === 2) {
      intervalDays = 7;
    } else if (nextReps === 3) {
      intervalDays = 15;
    } else {
      const prevInterval = Math.max(7, prev?.intervalDays ?? 7);
      intervalDays = Math.min(45, Math.round(prevInterval * Math.max(2.1, baseEase)));
    }
  } else {
    // 'good'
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
  }

  const easeDelta = rating === 'easy' ? 0.14 : 0.08;
  const nextEase = Math.min(2.9, Number((baseEase + easeDelta).toFixed(2)));
  const dueAt = new Date(now.getTime() + intervalDays * DAY_MS).toISOString();

  return {
    cardId,
    repetitions: nextReps,
    intervalDays,
    ease: nextEase,
    lapses: prevLapses,
    dueAt,
    lastReviewedAt: nowIso,
    lastOutcome: rating,
  };
}

export function previewSrsIntervalLabel(
  prev: FlashcardSrsRecord | undefined,
  rating: FlashcardSrsRating
): string {
  const simulated = reviewSrsCard(prev, prev?.cardId ?? 'preview', rating);
  if (simulated.intervalDays === 0) return 'Maintenant';
  if (simulated.intervalDays === 1) return 'Demain (1 j)';
  return `Dans ${simulated.intervalDays} j`;
}

export function isCardDueToday(
  record: FlashcardSrsRecord | undefined,
  now = new Date()
): boolean {
  if (!record) return true;
  if (record.lastOutcome === 'again' || record.lastOutcome === 'review') return true;
  const dueTs = Date.parse(record.dueAt);
  if (!Number.isFinite(dueTs)) return true;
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
  if (
    reviewSet.has(cardId) ||
    rec?.lastOutcome === 'again' ||
    rec?.lastOutcome === 'review'
  ) {
    return 0; // Immediate review cards first
  }
  if (rec?.lastOutcome === 'hard') {
    return 1; // Difficult cards right after
  }
  if (!rec && !masteredSet.has(cardId)) {
    return 2; // New unreviewed cards next
  }
  if (rec && isCardDueToday(rec)) {
    return 3; // Scheduled due today
  }
  return 4 + (rec?.intervalDays ?? 1); // Already spaced out for later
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
  if (
    record.lastOutcome === 'again' ||
    record.lastOutcome === 'review' ||
    record.intervalDays === 0
  ) {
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
    const isDiff = reviewSet.has(id) || isReviewOutcome(rec?.lastOutcome);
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
