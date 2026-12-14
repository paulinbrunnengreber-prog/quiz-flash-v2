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

export interface RawBankQuestion {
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
let catalogInFlight: Promise<BankCatalog> | null = null;
const shardCache = new Map<string, RawBankQuestion[]>();
const shardInFlight = new Map<string, Promise<RawBankQuestion[]>>();
const MAX_SHARD_CACHE = 8;
let customQuestionsCache: QuizQuestion[] = [];

// Session-level anti-repeat history so back-to-back quizzes do not serve identical questions
const MAX_RECENT_SESSION_IDS = 800;
const recentSessionQuestionQueue: string[] = [];
const recentSessionQuestionSet = new Set<string>();

export function setCustomQuestionsCache(questions: QuizQuestion[]): void {
  customQuestionsCache = questions;
}

export function recordUsedQuizQuestions(ids: string[]): void {
  for (const id of ids) {
    if (!id || recentSessionQuestionSet.has(id)) continue;
    recentSessionQuestionSet.add(id);
    recentSessionQuestionQueue.push(id);
    if (recentSessionQuestionQueue.length > MAX_RECENT_SESSION_IDS) {
      const removed = recentSessionQuestionQueue.shift();
      if (removed) recentSessionQuestionSet.delete(removed);
    }
  }
}

export function resetSessionQuestionHistory(): void {
  recentSessionQuestionQueue.length = 0;
  recentSessionQuestionSet.clear();
}

export function getSessionUsedQuestionIds(): string[] {
  return [...recentSessionQuestionQueue];
}

export function resetBankCacheForRetry(): void {
  catalogCache = null;
  catalogInFlight = null;
  shardCache.clear();
  shardInFlight.clear();
}

export function resolveBankUrl(relativePath: string): string {
  const baseRaw =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : '/';
  const base = baseRaw.endsWith('/') ? baseRaw : `${baseRaw}/`;
  let cleaned = relativePath.trim().replace(/^\/+/, '');
  cleaned = cleaned.replace(/^bank\/+/, '');
  cleaned = cleaned.replace(/^shards\/shards\//, 'shards/');
  return `${base}bank/${cleaned}`;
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

async function fetchJsonWithRetry<T>(
  url: string,
  options?: { retries?: number; timeoutMs?: number; bypassCacheOnRetry?: boolean }
): Promise<T> {
  const retries = options?.retries ?? 2;
  const timeoutMs = options?.timeoutMs ?? 12000;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer =
      controller && timeoutMs > 0
        ? globalThis.setTimeout(() => controller.abort(), timeoutMs)
        : null;

    try {
      const fetchInit: RequestInit = {
        signal: controller?.signal,
        headers: {
          Accept: 'application/json',
        },
      };
      if (attempt > 0 && options?.bypassCacheOnRetry !== false) {
        fetchInit.cache = 'reload';
      }

      const res = await fetch(url, fetchInit);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const text = await res.text();
      const trimmed = text.trim();
      if (!trimmed || trimmed.startsWith('<')) {
        throw new Error('Réponse HTML invalide au lieu du fichier JSON des questions.');
      }

      return JSON.parse(trimmed) as T;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => globalThis.setTimeout(r, 250 * (attempt + 1)));
      }
    } finally {
      if (timer !== null) {
        globalThis.clearTimeout(timer);
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Impossible de charger les questions.');
}

function isValidBankCatalog(data: unknown): data is BankCatalog {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Partial<BankCatalog>;
  return (
    Boolean(obj.subjects) &&
    typeof obj.subjects === 'object' &&
    Object.keys(obj.subjects!).length > 0 &&
    Array.isArray(obj.grades) &&
    obj.grades.length > 0
  );
}

export async function loadBankCatalog(forceReload = false): Promise<BankCatalog> {
  if (!forceReload && catalogCache) return catalogCache;
  if (forceReload) {
    catalogCache = null;
    catalogInFlight = null;
  }
  if (catalogInFlight) return catalogInFlight;

  catalogInFlight = (async () => {
    try {
      const url = resolveBankUrl('catalog.json');
      const data = await fetchJsonWithRetry<BankCatalog>(url, {
        retries: 2,
        timeoutMs: 12000,
      });
      if (!isValidBankCatalog(data)) {
        throw new Error('Le catalogue des questions reçu est incomplet ou corrompu.');
      }
      catalogCache = data;
      return data;
    } catch (err) {
      catalogCache = null;
      throw new Error(
        err instanceof Error && err.message
          ? `Impossible de charger le catalogue des questions (${err.message})`
          : 'Impossible de charger le catalogue des questions'
      );
    } finally {
      catalogInFlight = null;
    }
  })();

  return catalogInFlight;
}

function normalizePromptKey(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function deduplicateRawQuestions(items: RawBankQuestion[]): RawBankQuestion[] {
  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();
  const clean: RawBankQuestion[] = [];

  for (const item of items) {
    if (!item || typeof item.id !== 'string' || typeof item.prompt !== 'string') {
      continue;
    }
    if (
      !Array.isArray(item.choices) ||
      item.choices.length < 2 ||
      typeof item.answer !== 'number' ||
      item.answer < 0 ||
      item.answer >= item.choices.length
    ) {
      continue;
    }
    const promptKey = normalizePromptKey(item.prompt);
    if (seenIds.has(item.id) || seenPrompts.has(promptKey)) {
      continue;
    }
    seenIds.add(item.id);
    seenPrompts.add(promptKey);
    clean.push(item);
  }
  return clean;
}

export async function loadBankShard(shardPath: string): Promise<RawBankQuestion[]> {
  const normalizedKey = shardPath.replace(/^\/+/, '').replace(/^bank\//, '');
  const existing = shardCache.get(normalizedKey);
  if (existing) {
    shardCache.delete(normalizedKey);
    shardCache.set(normalizedKey, existing);
    return existing;
  }

  const inflight = shardInFlight.get(normalizedKey);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const url = resolveBankUrl(normalizedKey);
      const raw = await fetchJsonWithRetry<RawBankQuestion[]>(url, {
        retries: 2,
        timeoutMs: 14000,
      });
      if (!Array.isArray(raw)) {
        throw new Error('Format de paquet de questions invalide.');
      }
      const items = deduplicateRawQuestions(raw);
      if (shardCache.size >= MAX_SHARD_CACHE) {
        const oldestKey = shardCache.keys().next().value;
        if (oldestKey) shardCache.delete(oldestKey);
      }
      shardCache.set(normalizedKey, items);
      return items;
    } finally {
      shardInFlight.delete(normalizedKey);
    }
  })();

  shardInFlight.set(normalizedKey, promise);
  return promise;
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
  avoidRecentSession?: boolean;
}): Promise<QuizQuestion[]> {
  const catalog = await loadBankCatalog();
  const subjMeta = catalog.subjects[params.subjectSlug];
  const gradeMeta = subjMeta?.grades[params.grade];
  const excluded = new Set(params.excludeIds ?? []);
  const avoidRecent = params.avoidRecentSession !== false;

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

  const rawItems = gradeMeta ? await loadBankShard(gradeMeta.shard) : [];
  const combinedItems = deduplicateRawQuestions([...customMatches, ...rawItems]);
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
    return true;
  });

  // Relax difficulty only if pool has fewer items than requested
  if (filtered.length < params.count && params.difficulty && params.difficulty !== 'all') {
    filtered = combinedItems.filter(
      (item) =>
        !excluded.has(item.id) &&
        (!params.chapter || params.chapter === 'all' || item.chapter === params.chapter)
    );
  }

  // Prefer unseen questions in current session; fall back cleanly only if unseen pool is smaller than count
  const unseen = avoidRecent
    ? filtered.filter((item) => !recentSessionQuestionSet.has(item.id))
    : filtered;
  const seenInSession = avoidRecent
    ? filtered.filter((item) => recentSessionQuestionSet.has(item.id))
    : [];

  const orderedPool = [...shuffleArray(unseen), ...shuffleArray(seenInSession)];
  const seenPrompts = new Set<string>();
  const uniquePromptPool: RawBankQuestion[] = [];

  for (const item of orderedPool) {
    const key = normalizePromptKey(item.prompt);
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
    explanation:
      item.explanation ||
      'Vérifie la leçon correspondante pour consolider cette notion.',
    chapter: item.chapter,
    difficulty: item.difficulty,
    grade: item.grade,
    subjectSlug: item.subject,
  }));
}

export async function queryBankFlashcardCandidates(params: {
  grade: GradeLevel;
  subjectSlug: string;
  chapters?: string[];
  difficulty?: DifficultyLevel;
  limit?: number;
}): Promise<RawBankQuestion[]> {
  const catalog = await loadBankCatalog();
  const subjMeta = catalog.subjects[params.subjectSlug];
  const gradeMeta = subjMeta?.grades[params.grade];
  if (!gradeMeta) return [];

  const items = await loadBankShard(gradeMeta.shard);
  const chapterSet =
    params.chapters && params.chapters.length > 0 && !params.chapters.includes('all')
      ? new Set(params.chapters)
      : null;

  const filtered = items.filter((item) => {
    if (chapterSet && !chapterSet.has(item.chapter)) return false;
    if (
      params.difficulty &&
      params.difficulty !== 'all' &&
      item.difficulty !== params.difficulty
    ) {
      return false;
    }
    return true;
  });

  const maxCount = Math.max(1, params.limit ?? 30);
  return shuffleArray(filtered).slice(0, maxCount);
}
