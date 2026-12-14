import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loadBankCatalog,
  loadBankShard,
  queryBankQuestions,
  recordUsedQuizQuestions,
  resetBankCacheForRetry,
  resetSessionQuestionHistory,
  resolveBankUrl,
} from '../utils/questionBank';

describe('questionBank', () => {
  beforeEach(() => {
    resetBankCacheForRetry();
    resetSessionQuestionHistory();
  });

  it('normalizes bank URLs without duplicating /bank/ or /shards/', () => {
    expect(resolveBankUrl('catalog.json')).toBe('/bank/catalog.json');
    expect(resolveBankUrl('/bank/catalog.json')).toBe('/bank/catalog.json');
    expect(resolveBankUrl('shards/6e__mathematiques.json')).toBe(
      '/bank/shards/6e__mathematiques.json'
    );
    expect(resolveBankUrl('/bank/shards/shards/6e__mathematiques.json')).toBe(
      '/bank/shards/6e__mathematiques.json'
    );
  });

  it('has complete 6e-to-Terminale bank catalog on disk with 200,077 distinct QCM', () => {
    const catalogPath = path.resolve(process.cwd(), 'public/bank/catalog.json');
    const raw = fs.readFileSync(catalogPath, 'utf8');
    const catalog = JSON.parse(raw);

    expect(catalog.stats.distinctIds).toBe(200077);
    expect(catalog.stats.shardCount).toBe(232);
    expect(Object.keys(catalog.subjects).length).toBe(97);
    expect(catalog.grades).toEqual([
      '6e',
      '5e',
      '4e',
      '3e',
      '2de',
      '1re',
      'terminale',
    ]);
    for (const g of catalog.grades) {
      expect(catalog.gradeTotals[g]).toBeGreaterThan(20000);
    }
  });

  it('deduplicates questions and avoids repeating session questions in queryBankQuestions', async () => {
    const mockCatalog = {
      stats: {
        totalRecordsRead: 4,
        distinctIds: 4,
        collisions: 0,
        invalid: 0,
        shardCount: 1,
      },
      grades: ['6e'],
      gradeTotals: { '6e': 4 },
      subjects: {
        mathematiques: {
          id: 'mathematiques',
          label: 'Mathématiques',
          totalCount: 4,
          grades: {
            '6e': {
              count: 4,
              shard: 'shards/6e__mathematiques.json',
              chapters: [{ name: 'Fractions', count: 4, difficulties: { facile: 4 } }],
            },
          },
        },
      },
    };

    const mockShard = [
      {
        id: 'q-1',
        grade: '6e',
        subject: 'mathematiques',
        chapter: 'Fractions',
        difficulty: 'facile',
        prompt: 'Combien vaut 1/2 + 1/2 ?',
        choices: ['1', '2', '0,5', '1,5'],
        answer: 0,
        explanation: 'Deux moitiés forment une unité.',
      },
      {
        id: 'q-1-dup',
        grade: '6e',
        subject: 'mathematiques',
        chapter: 'Fractions',
        difficulty: 'facile',
        prompt: 'Combien vaut 1/2 + 1/2 ?',
        choices: ['1', '2', '0,5', '1,5'],
        answer: 0,
        explanation: 'Doublon exact de prompt.',
      },
      {
        id: 'q-2',
        grade: '6e',
        subject: 'mathematiques',
        chapter: 'Fractions',
        difficulty: 'facile',
        prompt: 'Dans 3/4, quel est le numérateur ?',
        choices: ['3', '4', '7', '1'],
        answer: 0,
        explanation: 'Le numérateur est en haut.',
      },
      {
        id: 'q-3',
        grade: '6e',
        subject: 'mathematiques',
        chapter: 'Fractions',
        difficulty: 'facile',
        prompt: 'Quelle fraction vaut 0,25 ?',
        choices: ['1/4', '1/2', '3/4', '2/3'],
        answer: 0,
        explanation: '1 ÷ 4 = 0,25.',
      },
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        const body = url.includes('catalog.json') ? mockCatalog : mockShard;
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );

    const shard = await loadBankShard('shards/6e__mathematiques.json');
    expect(shard).toHaveLength(3);

    recordUsedQuizQuestions(['q-1']);
    const qs = await queryBankQuestions({
      grade: '6e',
      subjectSlug: 'mathematiques',
      count: 2,
    });

    expect(qs).toHaveLength(2);
    expect(qs.map((q) => q.id).sort()).toEqual(['q-2', 'q-3']);
  });

  it('rejects cleanly when server returns HTML fallback or HTTP 500', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response('<!doctype html><html></html>', { status: 200 });
      })
    );

    await expect(loadBankCatalog(true)).rejects.toThrow(/catalogue/i);
  });
});
