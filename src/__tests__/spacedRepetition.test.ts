import { describe, expect, it } from 'vitest';
import {
  countDueCards,
  reviewSrsCard,
  sortCardIdsBySrs,
} from '../utils/spacedRepetition';

describe('spacedRepetition (4-level zero-penalty SRS)', () => {
  const fixedNow = new Date('2026-10-10T10:00:00.000Z');

  it('schedules each of the 4 ratings appropriately', () => {
    const again = reviewSrsCard(undefined, 'c1', 'again', fixedNow);
    expect(again.intervalDays).toBe(0);
    expect(again.repetitions).toBe(0);
    expect(again.lastOutcome).toBe('again');

    const hard = reviewSrsCard(undefined, 'c1', 'hard', fixedNow);
    expect(hard.intervalDays).toBe(1);
    expect(hard.lastOutcome).toBe('hard');

    const good1 = reviewSrsCard(undefined, 'c1', 'good', fixedNow);
    expect(good1.intervalDays).toBe(1);
    const good2 = reviewSrsCard(good1, 'c1', 'good', fixedNow);
    expect(good2.intervalDays).toBe(3);

    const easy = reviewSrsCard(undefined, 'c1', 'easy', fixedNow);
    expect(easy.intervalDays).toBe(3);
    expect(easy.lastOutcome).toBe('easy');
  });

  it('counts due cards and orders due/difficult cards ahead of mastered ones', () => {
    const now = new Date();
    const dueCard = reviewSrsCard(undefined, 'c-due', 'again', now);
    const futureDate = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const masteredCard = {
      ...reviewSrsCard(undefined, 'c-mastered', 'easy', now),
      dueAt: futureDate,
    };

    const srsMap = {
      'c-due': dueCard,
      'c-mastered': masteredCard,
    };

    const counts = countDueCards(
      ['c-due', 'c-new', 'c-mastered'],
      srsMap,
      ['c-due']
    );
    expect(counts.dueToday).toBe(2);
    expect(counts.difficult).toBe(1);
    expect(counts.masteredSpaced).toBe(1);

    const sorted = sortCardIdsBySrs(
      [{ id: 'c-mastered' }, { id: 'c-new' }, { id: 'c-due' }],
      srsMap,
      ['c-due'],
      ['c-mastered']
    );
    expect(sorted.map((x) => x.id)).toEqual(['c-due', 'c-new', 'c-mastered']);
  });
});
