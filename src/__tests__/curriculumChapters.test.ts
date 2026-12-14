import { describe, expect, it } from 'vitest';
import { ALL_GRADES } from '../utils/storage';
import {
  getCurriculumChaptersForGrade,
  getCurriculumFlashcards,
  searchCurriculumNotions,
} from '../data/curriculumChapters';

describe('curriculumChapters (2026-2027 Eduscol hierarchy)', () => {
  it('provides strictly isolated chapters and flashcards for every grade 6e..Terminale', () => {
    for (const grade of ALL_GRADES) {
      const chapters = getCurriculumChaptersForGrade(grade);
      expect(chapters.length).toBeGreaterThan(0);
      expect(chapters.every((ch) => ch.grade === grade)).toBe(true);

      const cards = getCurriculumFlashcards(grade);
      expect(cards.length).toBeGreaterThan(0);
      expect(cards.every((card) => card.grade === grade)).toBe(true);
    }
  });

  it('searches notions cleanly within a single grade', () => {
    const matches = searchCurriculumNotions('3e', 'Thalès', 'maths');
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((m) => m.chapter.grade === '3e')).toBe(true);
  });
});
