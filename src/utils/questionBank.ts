import { DifficultyLevel, GradeLevel, QuizQuestion, SubjectId } from '../types';

export interface BankChapterMeta {
  name: string;
  count: number;
  difficulties: Record<string, number>;
}

export interface BankSubjectGradeMeta {
  count: number;
  shard: string;
  chapters: BankChapterMeta[];
}

export interface BankSubjectMeta {
  id: string;
  label: string;
  totalCount: number;
  grades: Partial<Record<GradeLevel, BankSubjectGradeMeta>>;
}

export interface BankCatalog {
  stats: {
    totalRecordsRead: number;
    distinctIds: number;
    collisions: number;
    invalid: number;
    shardCount: number;
  };
  grades: GradeLevel[];
  gradeTotals: Record<string, number>;
  subjects: Record<string, BankSubjectMeta>;
}

interface RawBankQuestion {
  id: string;
  grade: string;
  subject: string;
  chapter: string;
  difficulty: string;
  prompt: string;
  choices: string[];
  answer: number;
  explanation: string;
}

let catalogCache: BankCatalog | null = null;
const shardCache = new Map<string, RawBankQuestion[]>();
const MAX_SHARD_CACHE = 4;
let customQuestionsCache: QuizQuestion[] = [];

export function setCustomQuestionsCache(questions: QuizQuestion[]): void {
  customQuestionsCache = questions;
}

export const SUBJECT_ID_TO_BANK_SLUG: Record<SubjectId, string> = {
  maths: 'mathematiques',
  francais: 'francais',
  'histoire-geo': 'histoire-geographie',
  svt: 'svt',
  anglais: 'anglais',
  'physique-chimie': 'physique-chimie',
};

export function mapBankSlugToSubjectId(slug: string): SubjectId {
  switch (slug) {
    case 'mathematiques':
    case 'mathematiques-complementaires':
    case 'mathematiques-expertes':
      return 'maths';
    case 'francais':
    case 'philosophie':
    case 'hlp':
      return 'francais';
    case 'histoire-geographie':
    case 'histoire':
    case 'geographie':
    case 'hggsp':
    case 'emc':
    case 'ses':
      return 'histoire-geo';
    case 'svt':
    case 'enseignement-scientifique':
    case 'eps':
      return 'svt';
    case 'anglais':
    case 'llce-anglais':
    case 'espagnol':
    case 'allemand':
    case 'italien':
      return 'anglais';
    default:
      return 'physique-chimie';
  }
}

export async function loadBankCatalog(): Promise<BankCatalog> {
  if (catalogCache) return catalogCache;
  const res = await fetch('/bank/catalog.json');
  if (!res.ok) {
    throw new Error('Impossible de charger le catalogue des questions');
  }
  const data = (await res.json()) as BankCatalog;
  catalogCache = data;
  return data;
}

async function loadShard(shardPath: string): Promise<RawBankQuestion[]> {
  const existing = shardCache.get(shardPath);
  if (existing) {
    // Move to end for LRU
    shardCache.delete(shardPath);
    shardCache.set(shardPath, existing);
    return existing;
  }

  const res = await fetch(`/bank/${shardPath}`);
  if (!res.ok) {
    throw new Error(`Impossible de charger le lot ${shardPath}`);
  }
  const items = (await res.json()) as RawBankQuestion[];
  if (shardCache.size >= MAX_SHARD_CACHE) {
    const oldestKey = shardCache.keys().next().value;
    if (oldestKey) shardCache.delete(oldestKey);
  }
  shardCache.set(shardPath, items);
  return items;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function queryBankQuestions(params: {
  grade: GradeLevel;
  subjectSlug: string;
  chapter?: string;
  difficulty?: DifficultyLevel;
  count: number;
  excludeIds?: string[];
}): Promise<QuizQuestion[]> {
  const catalog = await loadBankCatalog();
  const subjMeta = catalog.subjects[params.subjectSlug];
  const gradeMeta = subjMeta?.grades[params.grade];
  const excluded = new Set(params.excludeIds ?? []);

  const customMatches: RawBankQuestion[] = customQuestionsCache
    .filter((cq) => {
      if (excluded.has(cq.id)) return false;
      if (cq.grade !== params.grade) return false;
      if (cq.subjectSlug !== params.subjectSlug) return false;
      if (params.chapter && params.chapter !== 'all' && cq.chapter !== params.chapter) {
        return false;
      }
      if (
        params.difficulty &&
        params.difficulty !== 'all' &&
        cq.difficulty !== params.difficulty
      ) {
        return false;
      }
      return true;
    })
    .map((cq) => ({
      id: cq.id,
      grade: cq.grade ?? params.grade,
      subject: cq.subjectSlug ?? params.subjectSlug,
      chapter: cq.chapter ?? 'Chapitre',
      difficulty: cq.difficulty ?? 'moyen',
      prompt: cq.question,
      choices: cq.options,
      answer: cq.correctIndex,
      explanation: cq.explanation,
    }));

  const rawItems = gradeMeta ? await loadShard(gradeMeta.shard) : [];
  const combinedItems = [...customMatches, ...rawItems];
  if (combinedItems.length === 0) {
    return [];
  }

  let filtered = combinedItems.filter((item) => {
    if (excluded.has(item.id)) return false;
    if (params.chapter && params.chapter !== 'all' && item.chapter !== params.chapter) {
      return false;
    }
    if (
      params.difficulty &&
      params.difficulty !== 'all' &&
      item.difficulty !== params.difficulty
    ) {
      return false;
    }
    return (
      Array.isArray(item.choices) &&
      item.choices.length === 4 &&
      typeof item.answer === 'number' &&
      item.answer >= 0 &&
      item.answer <= 3
    );
  });

  // If difficulty filter was too strict, relax difficulty only
  if (filtered.length < params.count && params.difficulty && params.difficulty !== 'all') {
    filtered = combinedItems.filter(
      (item) =>
        !excluded.has(item.id) &&
        (!params.chapter || params.chapter === 'all' || item.chapter === params.chapter)
    );
  }

  // Deduplicate by prompt text so variants of same prompt don't appear twice in one quiz
  const seenPrompts = new Set<string>();
  const uniquePromptPool: RawBankQuestion[] = [];
  for (const item of shuffleArray(filtered)) {
    const key = item.prompt.trim().toLowerCase();
    if (!seenPrompts.has(key)) {
      seenPrompts.add(key);
      uniquePromptPool.push(item);
    }
    if (uniquePromptPool.length >= params.count) break;
  }

  return uniquePromptPool.map((item) => ({
    id: item.id,
    question: item.prompt,
    options: item.choices,
    correctIndex: item.answer,
    explanation: item.explanation || 'Vérifie la leçon correspondante pour retenir cette notion.',
    chapter: item.chapter,
    difficulty: item.difficulty,
    grade: item.grade,
    subjectSlug: item.subject,
  }));
}
