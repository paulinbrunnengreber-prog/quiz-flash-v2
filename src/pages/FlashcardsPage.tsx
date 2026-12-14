import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FolderOpen,
  FolderPlus,
  Keyboard,
  Layers,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Share2,
  Shuffle,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AppState,
  CustomFlashcard,
  FlashcardGroup,
  FlashcardGroupColorId,
  FlashcardGroupIconId,
  FlashcardSessionEntry,
  FlashcardSessionState,
  FlashcardSrsRating,
  GradeLevel,
  KeyboardPreference,
  SharedFlashcardGroupRecord,
  SubjectId,
} from '../types';
import {
  getAllFlashcards,
  getSubjectById,
  PLANET_SUBJECTS,
} from '../data/curriculum';
import {
  getCurriculumChaptersForGrade,
  getCurriculumFlashcards,
  searchCurriculumNotions,
} from '../data/curriculumChapters';
import {
  getGroupColorTheme,
  GROUP_COLOR_THEMES,
  GROUP_ICON_OPTIONS,
  renderGroupIcon,
} from '../data/flashcardGroups';
import {
  ALL_GRADES,
  GRADE_LABELS,
  GUEST_MAX_DEMO_FLASHCARDS,
} from '../utils/storage';
import {
  countDueCards,
  formatNextReviewLabel,
  isCardDueToday,
  previewSrsIntervalLabel,
  sortCardIdsBySrs,
  SRS_RATING_OPTIONS,
} from '../utils/spacedRepetition';
import {
  BankCatalog,
  loadBankCatalog,
  queryBankFlashcardCandidates,
  resetBankCacheForRetry,
  SUBJECT_ID_TO_BANK_SLUG,
} from '../utils/questionBank';
import { GalaxySelect, GalaxySelectOption } from '../components/GalaxySelect';
import { PlanetIcon } from '../components/PlanetIcons';
import { GuestNoticeCard } from '../components/GuestNoticeCard';
import {
  CustomKeyboard,
  CustomKeyboardMode,
  shouldUseCustomKeyboard,
} from '../components/CustomKeyboard';

type FlashcardView = 'home' | 'setup' | 'study' | 'create' | 'group-detail';
type GroupSortMode = 'recent' | 'alpha' | 'count' | 'mastery';
type CardFormulation =
  | 'all'
  | 'question-answer'
  | 'notion-def'
  | 'explain-notion';
type DifficultyChoice = 'all' | 'facile' | 'moyen' | 'difficile';

interface StudyCard {
  id: string;
  front: string;
  backMain: string;
  backDetail?: string;
  subjectId: SubjectId;
  collectionName: string;
  notionTitle?: string;
  source: 'custom' | 'course' | 'curriculum' | 'bank';
  customCard?: CustomFlashcard;
}

interface FlashcardsPageProps {
  state: AppState;
  isGuest?: boolean;
  isCloudSignedIn?: boolean;
  acceptedCloudFriends?: { uid: string; name: string }[];
  incomingSharedGroups?: SharedFlashcardGroupRecord[];
  sentSharedGroups?: SharedFlashcardGroupRecord[];
  initialSubjectFilter?: SubjectId | 'all';
  initialChapterTitle?: string;
  keyboardPreference?: KeyboardPreference;
  onToggleKeyboardPreference?: (next: KeyboardPreference) => void;
  onMarkFlashcard: (
    cardId: string,
    rating: FlashcardSrsRating | boolean
  ) => void;
  onCreateFlashcardGroup: (input: {
    name: string;
    colorId: FlashcardGroupColorId;
    iconId: FlashcardGroupIconId;
    subjectId?: SubjectId;
  }) => FlashcardGroup;
  onUpdateFlashcardGroup: (
    groupId: string,
    patch: {
      name: string;
      colorId: FlashcardGroupColorId;
      iconId: FlashcardGroupIconId;
    }
  ) => void;
  onDeleteFlashcardGroup: (groupId: string) => void;
  onSaveCustomFlashcard: (
    card: Omit<CustomFlashcard, 'id' | 'createdAt'>,
    editingId?: string
  ) => void;
  onMoveCustomFlashcard: (cardId: string, targetGroupId: string) => void;
  onDeleteCustomFlashcard: (cardId: string) => void;
  onUpdateSession: (session: FlashcardSessionState | undefined) => void;
  onShareGroupWithFriend?: (
    group: FlashcardGroup,
    cards: CustomFlashcard[],
    recipientUid: string,
    recipientName: string
  ) => Promise<void>;
  onRespondSharedGroup?: (
    share: SharedFlashcardGroupRecord,
    action: 'accept' | 'refuse'
  ) => Promise<void>;
  onLaunchSharedDeckCoop?: (
    group: FlashcardGroup,
    cards: CustomFlashcard[]
  ) => void;
  onLogFlashcardSession?: (
    entry: Omit<FlashcardSessionEntry, 'id' | 'completedAt'>
  ) => void;
  onOpenConnectPrompt?: () => void;
  onGoToCourses: () => void;
}

const CARD_COUNT_OPTIONS = [5, 10, 15, 20] as const;

const GROUP_NAME_SUGGESTIONS = [
  'Vocabulaire anglais',
  'Formules de maths',
  'Contrôle de vendredi',
  'Définitions de géographie',
];

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanCardText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function normalizeCompare(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9œ]+/g, ' ')
    .trim();
}

function formatCardVariant(
  rawFront: string,
  rawBack: string,
  rawDetail: string | undefined,
  notionTitle: string | undefined,
  formulation: CardFormulation,
  idx: number
): { front: string; backMain: string; backDetail?: string } {
  const effectiveMode: Exclude<CardFormulation, 'all'> =
    formulation === 'all'
      ? (['question-answer', 'notion-def', 'explain-notion'] as const)[idx % 3]
      : formulation;

  if (effectiveMode === 'notion-def' && notionTitle) {
    return {
      front: `Notion clé : ${notionTitle}\n(${cleanCardText(rawFront)})`,
      backMain: cleanCardText(rawBack),
      backDetail: rawDetail ? cleanCardText(rawDetail) : undefined,
    };
  }

  if (effectiveMode === 'explain-notion' && rawDetail && rawDetail.length > 18) {
    return {
      front: `Quelle réponse correspond à cette explication ?\n« ${cleanCardText(rawDetail)} »`,
      backMain: cleanCardText(rawBack),
      backDetail: cleanCardText(rawFront),
    };
  }

  return {
    front: cleanCardText(rawFront),
    backMain: cleanCardText(rawBack),
    backDetail: rawDetail ? cleanCardText(rawDetail) : undefined,
  };
}

export const FlashcardsPage: React.FC<FlashcardsPageProps> = ({
  state,
  isGuest = false,
  isCloudSignedIn = false,
  acceptedCloudFriends = [],
  incomingSharedGroups = [],
  initialSubjectFilter = 'all',
  initialChapterTitle,
  keyboardPreference = 'quizflash',
  onToggleKeyboardPreference,
  onMarkFlashcard,
  onCreateFlashcardGroup,
  onUpdateFlashcardGroup,
  onDeleteFlashcardGroup,
  onSaveCustomFlashcard,
  onMoveCustomFlashcard,
  onDeleteCustomFlashcard,
  onUpdateSession,
  onShareGroupWithFriend,
  onRespondSharedGroup,
  onLaunchSharedDeckCoop,
  onLogFlashcardSession,
  onOpenConnectPrompt,
  onGoToCourses,
}) => {
  const hasInitialChapter = Boolean(
    initialChapterTitle && initialChapterTitle !== 'all'
  );
  const hasInitialSubject = Boolean(
    initialSubjectFilter && initialSubjectFilter !== 'all'
  );
  const [view, setView] = useState<FlashcardView>(() =>
    hasInitialChapter || hasInitialSubject ? 'setup' : 'home'
  );
  const [groupSearch, setGroupSearch] = useState('');
  const [groupSort, setGroupSort] = useState<GroupSortMode>('recent');

  // Setup state — strict single grade (never mix grade levels)
  const [setupGrade, setSetupGrade] = useState<GradeLevel>(state.profile.grade);
  const [setupSubject, setSetupSubject] = useState<SubjectId | 'all'>(
    initialSubjectFilter
  );
  const [notionSearch, setNotionSearch] = useState('');
  const [selectedChapters, setSelectedChapters] = useState<string[]>(() =>
    hasInitialChapter && initialChapterTitle ? [initialChapterTitle] : []
  );
  const [selectedNotionId, setSelectedNotionId] = useState<string>('all');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [includeCourses, setIncludeCourses] = useState(true);
  const [onlyDueCards, setOnlyDueCards] = useState(false);
  const [formulation, setFormulation] = useState<CardFormulation>('all');
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyChoice>('all');
  const [cardCount, setCardCount] = useState<number>(10);
  const [isGeneratingDeck, setIsGeneratingDeck] = useState(false);
  const [setupNotice, setSetupNotice] = useState<string | null>(null);

  // Bank catalog
  const [bankCatalog, setBankCatalog] = useState<BankCatalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const loadCatalogSafe = async () => {
    setCatalogError(null);
    try {
      const cat = await loadBankCatalog();
      setBankCatalog(cat);
    } catch (err) {
      setCatalogError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les chapitres du programme.'
      );
    }
  };

  useEffect(() => {
    void loadCatalogSafe();
  }, []);

  useEffect(() => {
    setSetupGrade(state.profile.grade);
  }, [state.profile.grade]);

  useEffect(() => {
    if (initialSubjectFilter) {
      setSetupSubject(initialSubjectFilter);
    }
  }, [initialSubjectFilter]);

  useEffect(() => {
    if (initialChapterTitle && initialChapterTitle !== 'all') {
      setSelectedChapters([initialChapterTitle]);
      setView('setup');
    }
  }, [initialChapterTitle]);

  // Study session state
  const [studyDeck, setStudyDeck] = useState<StudyCard[]>([]);
  const [studyIndex, setStudyIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [studyTitle, setStudyTitle] = useState('Révision de flashcards');
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionMastered, setSessionMastered] = useState(0);
  const [studyComplete, setStudyComplete] = useState(false);
  const [typedAnswerMode, setTypedAnswerMode] = useState(false);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [typedFeedback, setTypedFeedback] = useState<
    'none' | 'close' | 'review'
  >('none');
  const [showCustomKeyboardPanel, setShowCustomKeyboardPanel] = useState(false);

  // Create / Edit Flashcard state
  const [editingCardId, setEditingCardId] = useState<string | undefined>(
    undefined
  );
  const [cardFront, setCardFront] = useState('');
  const [cardBack, setCardBack] = useState('');
  const [cardSubject, setCardSubject] = useState<SubjectId>('francais');
  const [cardGroupId, setCardGroupId] = useState<string>(
    () => state.flashcardGroups[0]?.id ?? 'grp-general'
  );
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Create / Edit Group modal state
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<FlashcardGroup | null>(null);
  const [groupNameInput, setGroupNameInput] = useState('');
  const [groupColorInput, setGroupColorInput] =
    useState<FlashcardGroupColorId>('amber');
  const [groupIconInput, setGroupIconInput] =
    useState<FlashcardGroupIconId>('sparkles');
  const [groupSubjectInput, setGroupSubjectInput] = useState<SubjectId | ''>(
    ''
  );
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);

  // Share group state
  const [shareModalGroup, setShareModalGroup] = useState<FlashcardGroup | null>(
    null
  );
  const [shareFriendUid, setShareFriendUid] = useState<string>('');
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [respondShareBusyId, setRespondShareBusyId] = useState<string | null>(
    null
  );

  // Keep local custom-card lookup map
  const allCustomIds = useMemo(
    () => state.customFlashcards.map((c) => c.id),
    [state.customFlashcards]
  );
  const totalDueCustom = useMemo(
    () =>
      countDueCards(allCustomIds, state.srsCards, state.reviewFlashcardIds)
        .dueToday,
    [allCustomIds, state.srsCards, state.reviewFlashcardIds]
  );
  const curriculumDueCount = useMemo(() => {
    const gradeCards = getCurriculumFlashcards(setupGrade);
    return countDueCards(
      gradeCards.map((c) => c.id),
      state.srsCards,
      state.reviewFlashcardIds
    ).dueToday;
  }, [setupGrade, state.srsCards, state.reviewFlashcardIds]);
  const totalDueToday = totalDueCustom + curriculumDueCount;

  // Curriculum 2026-2027 explorer for setupGrade + setupSubject + notionSearch
  const curriculumChaptersForSetup = useMemo(
    () =>
      getCurriculumChaptersForGrade(
        setupGrade,
        setupSubject === 'all' ? undefined : setupSubject
      ),
    [setupGrade, setupSubject]
  );

  const matchingNotions = useMemo(() => {
    return searchCurriculumNotions(
      setupGrade,
      notionSearch,
      setupSubject === 'all' ? undefined : setupSubject
    ).slice(0, 18);
  }, [setupGrade, notionSearch, setupSubject]);

  // Bank chapters available for setupGrade + setupSubject
  const bankChaptersForSetup = useMemo(() => {
    if (!bankCatalog) return [];
    const results: {
      subjectId: SubjectId;
      subjectName: string;
      chapter: string;
      questionCount: number;
    }[] = [];

    const subjectsToScan =
      setupSubject === 'all'
        ? PLANET_SUBJECTS
        : PLANET_SUBJECTS.filter((s) => s.id === setupSubject);

    for (const subj of subjectsToScan) {
      const slug = SUBJECT_ID_TO_BANK_SLUG[subj.id];
      const bankSubj = bankCatalog.subjects[slug];
      const levelEntry = bankSubj?.grades[setupGrade];
      if (!levelEntry) continue;
      for (const ch of levelEntry.chapters) {
        if (
          notionSearch.trim() &&
          !normalizeCompare(ch.name).includes(normalizeCompare(notionSearch)) &&
          !normalizeCompare(subj.name).includes(normalizeCompare(notionSearch))
        ) {
          continue;
        }
        results.push({
          subjectId: subj.id,
          subjectName: subj.name,
          chapter: ch.name,
          questionCount: ch.count,
        });
      }
    }
    return results;
  }, [bankCatalog, setupGrade, setupSubject, notionSearch]);

  // Combined unique chapter names across Éduscol 2026-2027 + Question Bank
  const availableChaptersList = useMemo(() => {
    const map = new Map<
      string,
      {
        title: string;
        subjectId: SubjectId;
        subjectName: string;
        bankCount: number;
        notionCount: number;
      }
    >();

    for (const edCh of curriculumChaptersForSetup) {
      if (
        notionSearch.trim() &&
        !normalizeCompare(edCh.title).includes(normalizeCompare(notionSearch)) &&
        !edCh.notions.some(
          (n) =>
            normalizeCompare(n.title).includes(normalizeCompare(notionSearch)) ||
            normalizeCompare(n.summary).includes(normalizeCompare(notionSearch))
        )
      ) {
        continue;
      }
      const subj = getSubjectById(edCh.subjectId);
      map.set(edCh.title, {
        title: edCh.title,
        subjectId: edCh.subjectId,
        subjectName: subj?.name ?? edCh.subjectId,
        bankCount: 0,
        notionCount: edCh.notions.length,
      });
    }

    for (const bCh of bankChaptersForSetup) {
      const existing = map.get(bCh.chapter);
      if (existing) {
        existing.bankCount += bCh.questionCount;
      } else {
        map.set(bCh.chapter, {
          title: bCh.chapter,
          subjectId: bCh.subjectId,
          subjectName: bCh.subjectName,
          bankCount: bCh.questionCount,
          notionCount: 0,
        });
      }
    }

    return Array.from(map.values()).slice(0, 40);
  }, [curriculumChaptersForSetup, bankChaptersForSetup, notionSearch]);

  const subjectOptions: GalaxySelectOption[] = useMemo(
    () => [
      {
        value: 'all',
        label: 'Toutes les matières',
        subtitle: `Programme complet de ${GRADE_LABELS[setupGrade]}`,
        icon: (
          <span className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 border border-slate-950 flex items-center justify-center">
            <Layers className="w-3.5 h-3.5" />
          </span>
        ),
      },
      ...PLANET_SUBJECTS.map((s) => ({
        value: s.id,
        label: s.name,
        subtitle: s.subtitle,
        icon: <PlanetIcon subjectId={s.id} size={22} />,
      })),
    ],
    [setupGrade]
  );

  // Filtered and sorted groups on home view
  const filteredGroups = useMemo(() => {
    const q = normalizeCompare(groupSearch);
    const enriched = state.flashcardGroups
      .map((grp) => {
        const cards = state.customFlashcards.filter(
          (c) => c.groupId === grp.id
        );
        const masteredCount = cards.filter(
          (c) => (state.srsCards[c.id]?.repetitions ?? 0) >= 2
        ).length;
        const masteryPct =
          cards.length > 0 ? Math.round((masteredCount / cards.length) * 100) : 0;
        const dueCount = countDueCards(
          cards.map((c) => c.id),
          state.srsCards,
          state.reviewFlashcardIds
        ).dueToday;
        return { group: grp, cards, masteredCount, masteryPct, dueCount };
      })
      .filter(({ group, cards }) => {
        if (!q) return true;
        return (
          normalizeCompare(group.name).includes(q) ||
          cards.some(
            (c) =>
              normalizeCompare(c.front).includes(q) ||
              normalizeCompare(c.back).includes(q)
          )
        );
      });

    enriched.sort((a, b) => {
      if (groupSort === 'alpha') {
        return a.group.name.localeCompare(b.group.name, 'fr');
      }
      if (groupSort === 'count') {
        return b.cards.length - a.cards.length;
      }
      if (groupSort === 'mastery') {
        return b.masteryPct - a.masteryPct;
      }
      return Date.parse(b.group.createdAt) - Date.parse(a.group.createdAt);
    });
    return enriched;
  }, [
    state.flashcardGroups,
    state.customFlashcards,
    state.srsCards,
    state.reviewFlashcardIds,
    groupSearch,
    groupSort,
  ]);

  const activeGroup = useMemo(
    () => state.flashcardGroups.find((g) => g.id === activeGroupId) ?? null,
    [state.flashcardGroups, activeGroupId]
  );

  const activeGroupCards = useMemo(
    () =>
      activeGroup
        ? state.customFlashcards.filter((c) => c.groupId === activeGroup.id)
        : [],
    [state.customFlashcards, activeGroup]
  );

  // Sync study session progress
  const persistStudySession = (deck: StudyCard[], idx: number) => {
    onUpdateSession({
      grade: setupGrade,
      subjectId: setupSubject,
      chapter: selectedChapters[0] ?? 'all',
      onlyUnmastered: onlyDueCards,
      shuffled: true,
      deckOrderIds: deck.map((d) => d.id),
      currentIndex: idx,
      updatedAt: new Date().toISOString(),
    });
  };

  // Start study deck from an array of StudyCard
  const startStudyWithCards = (
    cards: StudyCard[],
    title: string,
    maxCount: number
  ) => {
    const effectiveLimit = isGuest
      ? Math.min(maxCount, GUEST_MAX_DEMO_FLASHCARDS)
      : maxCount;

    // Deduplicate by id AND normalized front text to guarantee 0 repeats
    const seenIds = new Set<string>();
    const seenFronts = new Set<string>();
    const unique: StudyCard[] = [];

    for (const c of cards) {
      const fKey = normalizeCompare(c.front);
      if (seenIds.has(c.id) || seenFronts.has(fKey)) continue;
      seenIds.add(c.id);
      seenFronts.add(fKey);
      unique.push(c);
    }

    const ordered = sortCardIdsBySrs(
      unique,
      state.srsCards,
      state.reviewFlashcardIds,
      state.masteredFlashcardIds
    );

    const finalDeck = ordered.slice(0, effectiveLimit);
    if (finalDeck.length === 0) {
      setSetupNotice(
        'Aucune flashcard ne correspond encore à ces filtres. Élargis les chapitres ou réinitialise la recherche.'
      );
      return;
    }

    setSetupNotice(null);
    setStudyDeck(finalDeck);
    setStudyIndex(0);
    setIsFlipped(false);
    setStudyTitle(title);
    setSessionReviewed(0);
    setSessionMastered(0);
    setStudyComplete(false);
    setTypedAnswer('');
    setTypedFeedback('none');
    setShowCustomKeyboardPanel(false);
    setView('study');
    persistStudySession(finalDeck, 0);
  };

  // Build study deck from setup configuration
  const handleLaunchConfiguredSession = async () => {
    setIsGeneratingDeck(true);
    setSetupNotice(null);

    try {
      const targetLimit = isGuest
        ? Math.min(cardCount, GUEST_MAX_DEMO_FLASHCARDS)
        : cardCount;

      const collected: StudyCard[] = [];

      // 1. Personal groups (signed-in users)
      if (!isGuest && selectedGroupIds.length > 0) {
        const groupCards = state.customFlashcards.filter((c) =>
          Boolean(c.groupId && selectedGroupIds.includes(c.groupId))
        );
        groupCards.forEach((c, idx) => {
          const grp = state.flashcardGroups.find((g) => g.id === c.groupId);
          const v = formatCardVariant(
            c.front,
            c.back,
            undefined,
            undefined,
            formulation,
            idx
          );
          collected.push({
            id: c.id,
            front: v.front,
            backMain: v.backMain,
            backDetail: v.backDetail,
            subjectId: c.subjectId,
            collectionName: grp?.name ?? 'Mes flashcards',
            source: 'custom',
            customCard: c,
          });
        });
      }

      // 2. Imported courses (if enabled & signed-in)
      if (!isGuest && includeCourses && selectedGroupIds.length === 0) {
        for (const course of state.importedCourses) {
          if (setupSubject !== 'all' && course.subjectId !== setupSubject) {
            continue;
          }
          if (
            selectedChapters.length > 0 &&
            !selectedChapters.some((ch) =>
              normalizeCompare(course.title).includes(normalizeCompare(ch))
            )
          ) {
            continue;
          }
          course.generatedCards.forEach((gc, idx) => {
            const v = formatCardVariant(
              gc.front,
              gc.back,
              undefined,
              course.title,
              formulation,
              idx
            );
            collected.push({
              id: `course-${course.id}-${idx}`,
              front: v.front,
              backMain: v.backMain,
              backDetail: v.backDetail,
              subjectId: course.subjectId,
              collectionName: `Cours · ${course.title}`,
              source: 'course',
            });
          });
        }
      }

      // 3. Structured 2026-2027 Éduscol Notions & Flashcards for setupGrade ONLY
      const eduscolCards = getCurriculumFlashcards(
        setupGrade,
        setupSubject === 'all' ? undefined : setupSubject,
        undefined,
        selectedNotionId === 'all' ? undefined : selectedNotionId
      );
      const filteredEduscol = eduscolCards.filter((card) => {
        if (
          selectedChapters.length > 0 &&
          !selectedChapters.some(
            (ch) => normalizeCompare(ch) === normalizeCompare(card.chapterTitle)
          )
        ) {
          return false;
        }
        if (
          notionSearch.trim() &&
          !normalizeCompare(card.notionTitle ?? '').includes(
            normalizeCompare(notionSearch)
          ) &&
          !normalizeCompare(card.front).includes(normalizeCompare(notionSearch)) &&
          !normalizeCompare(card.chapterTitle).includes(
            normalizeCompare(notionSearch)
          )
        ) {
          return false;
        }
        return true;
      });

      filteredEduscol.forEach((ec, idx) => {
        const v = formatCardVariant(
          ec.front,
          ec.back,
          undefined,
          ec.notionTitle,
          formulation,
          idx
        );
        collected.push({
          id: ec.id,
          front: v.front,
          backMain: v.backMain,
          backDetail: v.backDetail,
          subjectId: ec.subjectId,
          collectionName: `${GRADE_LABELS[setupGrade]} · ${ec.chapterTitle}`,
          notionTitle: ec.notionTitle,
          source: 'curriculum',
        });
      });

      // 4. Question bank flashcards for setupGrade ONLY
      if (selectedNotionId === 'all' && selectedGroupIds.length === 0) {
        const subjectsForBank =
          setupSubject === 'all'
            ? PLANET_SUBJECTS
            : PLANET_SUBJECTS.filter((s) => s.id === setupSubject);
        const perSubjectLimit = Math.max(
          4,
          Math.ceil((targetLimit * 2) / Math.max(1, subjectsForBank.length))
        );

        const bankArrays = await Promise.all(
          subjectsForBank.map((subj) =>
            queryBankFlashcardCandidates({
              grade: setupGrade,
              subjectSlug: SUBJECT_ID_TO_BANK_SLUG[subj.id],
              chapters:
                selectedChapters.length > 0 ? selectedChapters : undefined,
              difficulty: difficultyFilter,
              limit: perSubjectLimit,
            }).catch(() => [])
          )
        );

        bankArrays.flat().forEach((bc, idx) => {
          const subjectId =
            subjectsForBank.find(
              (s) => SUBJECT_ID_TO_BANK_SLUG[s.id] === bc.subject
            )?.id ??
            (setupSubject === 'all' ? 'francais' : setupSubject);
          const correctChoice = bc.choices[bc.answer] ?? '';
          const v = formatCardVariant(
            bc.prompt,
            correctChoice,
            bc.explanation,
            bc.chapter,
            formulation,
            idx
          );
          collected.push({
            id: bc.id,
            front: v.front,
            backMain: v.backMain,
            backDetail: v.backDetail,
            subjectId,
            collectionName: `${GRADE_LABELS[setupGrade]} · ${bc.chapter}`,
            notionTitle: bc.chapter,
            source: 'bank',
          });
        });
      }

      // Fallback to static curriculum flashcards matching same subject if bank failed offline
      if (collected.length === 0) {
        const fallback = getAllFlashcards().filter(
          (fc) => setupSubject === 'all' || fc.subjectId === setupSubject
        );
        fallback.forEach((fc, idx) => {
          const v = formatCardVariant(
            fc.front,
            fc.back,
            undefined,
            fc.chapterTitle,
            formulation,
            idx
          );
          collected.push({
            id: fc.id,
            front: v.front,
            backMain: v.backMain,
            backDetail: v.backDetail,
            subjectId: fc.subjectId,
            collectionName: fc.chapterTitle,
            source: 'curriculum',
          });
        });
      }

      const finalPool = onlyDueCards
        ? collected.filter((c) => isCardDueToday(state.srsCards[c.id]))
        : collected;

      const labelParts: string[] = [GRADE_LABELS[setupGrade]];
      if (setupSubject !== 'all') {
        labelParts.push(getSubjectById(setupSubject)?.name ?? setupSubject);
      }
      if (selectedChapters.length === 1) {
        labelParts.push(selectedChapters[0]);
      } else if (selectedChapters.length > 1) {
        labelParts.push(`${selectedChapters.length} chapitres`);
      }

      startStudyWithCards(
        shuffleArray(finalPool),
        labelParts.join(' · '),
        targetLimit
      );
    } catch {
      setSetupNotice(
        'Erreur lors de la préparation de la session. Vérifie ta connexion ou clique sur Réessayer.'
      );
    } finally {
      setIsGeneratingDeck(false);
    }
  };

  const handleQuickDailyReview = () => {
    const customDue: StudyCard[] = isGuest
      ? []
      : state.customFlashcards
          .filter((c) => isCardDueToday(state.srsCards[c.id]))
          .map((c) => {
            const grp = state.flashcardGroups.find((g) => g.id === c.groupId);
            return {
              id: c.id,
              front: c.front,
              backMain: c.back,
              subjectId: c.subjectId,
              collectionName: grp?.name ?? 'Mes flashcards',
              source: 'custom',
              customCard: c,
            };
          });

    const eduscolDue: StudyCard[] = getCurriculumFlashcards(state.profile.grade)
      .filter((ec) => isCardDueToday(state.srsCards[ec.id]))
      .map((ec) => ({
        id: ec.id,
        front: ec.front,
        backMain: ec.back,
        backDetail: ec.notionTitle ? `Notion : ${ec.notionTitle}` : undefined,
        subjectId: ec.subjectId,
        collectionName: `${GRADE_LABELS[state.profile.grade]} · ${ec.chapterTitle}`,
        notionTitle: ec.notionTitle,
        source: 'curriculum',
      }));

    const pool = [...customDue, ...eduscolDue];
    if (pool.length === 0) {
      setView('setup');
      return;
    }

    startStudyWithCards(
      pool,
      `Révision du jour · ${GRADE_LABELS[state.profile.grade]}`,
      isGuest ? GUEST_MAX_DEMO_FLASHCARDS : 15
    );
  };

  // Current study card & SRS grading
  const currentCard = studyDeck[studyIndex];

  const handleRateCurrentCard = (rating: FlashcardSrsRating) => {
    if (!currentCard) return;
    onMarkFlashcard(currentCard.id, rating);

    const nextReviewed = sessionReviewed + 1;
    const isPositive = rating === 'good' || rating === 'easy';
    const nextMastered = sessionMastered + (isPositive ? 1 : 0);

    setSessionReviewed(nextReviewed);
    setSessionMastered(nextMastered);

    if (studyIndex + 1 >= studyDeck.length) {
      setStudyComplete(true);
      onUpdateSession(undefined);
      onLogFlashcardSession?.({
        title: studyTitle,
        cardsReviewed: nextReviewed,
        masteredCount: nextMastered,
        reviewCount: Math.max(0, nextReviewed - nextMastered),
        pointsEarned: nextMastered * 4 + nextReviewed,
      });
    } else {
      const nextIdx = studyIndex + 1;
      setStudyIndex(nextIdx);
      setIsFlipped(false);
      setTypedAnswer('');
      setTypedFeedback('none');
      persistStudySession(studyDeck, nextIdx);
    }
  };

  const handleCheckTypedAnswer = () => {
    if (!currentCard || !typedAnswer.trim()) return;
    const normUser = normalizeCompare(typedAnswer);
    const normExpected = normalizeCompare(currentCard.backMain);
    const isClose =
      normUser === normExpected ||
      (normUser.length >= 4 && normExpected.includes(normUser)) ||
      (normExpected.length >= 4 && normUser.includes(normExpected));
    setTypedFeedback(isClose ? 'close' : 'review');
    setIsFlipped(true);
    setShowCustomKeyboardPanel(false);
  };

  // Group CRUD modal handlers
  const openCreateGroupModal = () => {
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    setEditingGroup(null);
    setGroupNameInput('');
    setGroupColorInput('amber');
    setGroupIconInput('sparkles');
    setGroupSubjectInput('');
    setShowGroupModal(true);
  };

  const openEditGroupModal = (group: FlashcardGroup) => {
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    setEditingGroup(group);
    setGroupNameInput(group.name);
    setGroupColorInput(group.colorId);
    setGroupIconInput(group.iconId);
    setGroupSubjectInput(group.subjectId ?? '');
    setShowGroupModal(true);
  };

  const handleGroupFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest || !groupNameInput.trim()) return;
    if (editingGroup) {
      onUpdateFlashcardGroup(editingGroup.id, {
        name: groupNameInput.trim(),
        colorId: groupColorInput,
        iconId: groupIconInput,
      });
    } else {
      const created = onCreateFlashcardGroup({
        name: groupNameInput.trim(),
        colorId: groupColorInput,
        iconId: groupIconInput,
        subjectId: groupSubjectInput || undefined,
      });
      setCardGroupId(created.id);
    }
    setShowGroupModal(false);
  };

  // Card create/edit handlers
  const openCreateCardView = (preselectGroupId?: string) => {
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    setEditingCardId(undefined);
    setCardFront('');
    setCardBack('');
    setCardSubject('francais');
    setCardGroupId(
      preselectGroupId ?? state.flashcardGroups[0]?.id ?? 'grp-general'
    );
    setFormNotice(null);
    setView('create');
  };

  const openEditCardView = (card: CustomFlashcard) => {
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    setEditingCardId(card.id);
    setCardFront(card.front);
    setCardBack(card.back);
    setCardSubject(card.subjectId);
    setCardGroupId(card.groupId ?? state.flashcardGroups[0]?.id ?? 'grp-general');
    setFormNotice(null);
    setView('create');
  };

  const handleSaveCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    if (!cardFront.trim() || !cardBack.trim()) {
      setFormNotice('Renseigne le recto et le verso avant de sauvegarder.');
      return;
    }
    onSaveCustomFlashcard(
      {
        front: cardFront.trim(),
        back: cardBack.trim(),
        subjectId: cardSubject,
        grade: state.profile.grade,
        chapterTitle:
          state.flashcardGroups.find((g) => g.id === cardGroupId)?.name ??
          'Mes flashcards',
        groupId: cardGroupId,
      },
      editingCardId
    );
    setFormNotice('Flashcard enregistrée avec succès !');
    setTimeout(() => {
      setView(activeGroupId ? 'group-detail' : 'home');
    }, 350);
  };

  const handleShareSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareModalGroup || !shareFriendUid || !onShareGroupWithFriend) return;
    const friend = acceptedCloudFriends.find((f) => f.uid === shareFriendUid);
    if (!friend) return;
    const cards = state.customFlashcards.filter(
      (c) => c.groupId === shareModalGroup.id
    );
    setIsSharing(true);
    setShareNotice(null);
    try {
      await onShareGroupWithFriend(
        shareModalGroup,
        cards,
        friend.uid,
        friend.name
      );
      setShareNotice(`Paquet partagé avec ${friend.name} !`);
    } catch (err) {
      setShareNotice(
        err instanceof Error
          ? err.message
          : 'Impossible de partager ce groupe pour le moment.'
      );
    } finally {
      setIsSharing(false);
    }
  };

  const [customKeyboardMode, setCustomKeyboardMode] =
    useState<CustomKeyboardMode>('maths');

  useEffect(() => {
    if (!currentCard) return;
    setCustomKeyboardMode(
      currentCard.subjectId === 'maths' ||
        currentCard.subjectId === 'physique-chimie'
        ? 'maths'
        : 'langues'
    );
  }, [currentCard?.id, currentCard?.subjectId]);

  const canUseCustomKeyboard = shouldUseCustomKeyboard(
    'flashcard-answer',
    keyboardPreference
  );
  const typedInputRef = useRef<HTMLInputElement | null>(null);

  // ==================== VIEW: STUDY ====================
  if (view === 'study') {
    if (studyComplete || !currentCard) {
      const pct =
        sessionReviewed > 0
          ? Math.round((sessionMastered / sessionReviewed) * 100)
          : 0;
      return (
        <div className="max-w-2xl mx-auto px-3 sm:px-6 py-6">
          <div className="rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#343982] text-center space-y-5 shadow-lg">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400 text-slate-950 border-2 border-slate-950 flex items-center justify-center">
              <Sparkles className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
                Session Flashcards terminée !
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {studyTitle}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#2B306E]">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Cartes vues
                </p>
                <p className="text-xl font-extrabold font-mono-num text-slate-950 dark:text-white">
                  {sessionReviewed}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-700/40">
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  Validées
                </p>
                <p className="text-xl font-extrabold font-mono-num text-emerald-700 dark:text-emerald-300">
                  {sessionMastered}
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40">
                <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  Maîtrise
                </p>
                <p className="text-xl font-extrabold font-mono-num text-amber-700 dark:text-amber-300">
                  {pct}%
                </p>
              </div>
            </div>

            {isGuest && (
              <GuestNoticeCard
                title="Mode invité (4 cartes max)"
                description="Connecte ton compte gratuitement pour sauvegarder ta répétition espacée et réviser sans limite de cartes."
                onConnect={onOpenConnectPrompt}
              />
            )}

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setStudyIndex(0);
                  setIsFlipped(false);
                  setStudyComplete(false);
                  setSessionReviewed(0);
                  setSessionMastered(0);
                  setTypedAnswer('');
                  setTypedFeedback('none');
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-slate-100 dark:bg-[#191D4D] text-slate-900 dark:text-white font-extrabold text-sm border border-slate-300 dark:border-[#343982] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Revoir ces cartes</span>
              </button>
              <button
                type="button"
                onClick={() => setView('setup')}
                className="pop-btn min-h-[44px] px-5 py-2.5 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Nouvelle session</span>
              </button>
              <button
                type="button"
                onClick={() => setView('home')}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl text-slate-600 dark:text-slate-300 font-bold text-sm hover:bg-slate-100 dark:hover:bg-[#191D4D] cursor-pointer"
              >
                Accueil Flashcards
              </button>
            </div>
          </div>
        </div>
      );
    }

    const cardSrs = state.srsCards[currentCard.id];
    const progressPct = Math.round(((studyIndex + 1) / studyDeck.length) * 100);

    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-4 space-y-4">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setView('home')}
            className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-slate-800 dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quitter</span>
          </button>

          <div className="text-center min-w-0 flex-1">
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              {studyTitle}
            </p>
            <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
              Carte {studyIndex + 1} / {studyDeck.length}
            </p>
          </div>

          <button
            type="button"
            aria-label={
              typedAnswerMode ? 'Fermer la réponse écrite' : 'Réponse écrite'
            }
            title="Réponse écrite"
            onClick={() => {
              const next = !typedAnswerMode;
              setTypedAnswerMode(next);
              setShowCustomKeyboardPanel(
                next && keyboardPreference === 'quizflash'
              );
            }}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 cursor-pointer ${
              typedAnswerMode
                ? 'bg-violet-600 text-white border-violet-600'
                : 'bg-white dark:bg-[#13153A] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#343982]'
            }`}
          >
            <Keyboard className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Réponse écrite</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-2 rounded-full bg-slate-200 dark:bg-[#1B1F4E] overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-violet-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Flip Card */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsFlipped((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsFlipped((v) => !v);
            }
          }}
          className="w-full min-h-[240px] sm:min-h-[280px] rounded-3xl p-5 sm:p-7 bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#3A4096] shadow-md flex flex-col justify-between gap-4 cursor-pointer transition-transform active:scale-[0.99]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <PlanetIcon subjectId={currentCard.subjectId} size={22} />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                {currentCard.collectionName}
              </span>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 ${
                isFlipped
                  ? 'bg-emerald-400/20 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-400/25 text-amber-800 dark:text-amber-300'
              }`}
            >
              {isFlipped ? 'Réponse' : 'Question'}
            </span>
          </div>

          <div className="py-3 text-center space-y-3">
            {!isFlipped ? (
              <p className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white leading-snug whitespace-pre-line">
                {currentCard.front}
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-300 leading-snug">
                  {currentCard.backMain}
                </p>
                {currentCard.backDetail && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0D0F2B] p-3 rounded-2xl border border-slate-200 dark:border-[#2C3174]">
                    {currentCard.backDetail}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatNextReviewLabel(cardSrs)}
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-violet-600 dark:text-amber-300">
              <Eye className="w-3.5 h-3.5" />
              {isFlipped ? 'Touchez pour revoir la question' : 'Touchez pour révéler'}
            </span>
          </div>
        </div>

        {/* Optional Typed Answer Drill + CustomKeyboard */}
        {typedAnswerMode && !isFlipped && (
          <div className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="flashcard-typed-answer"
                className="text-xs font-extrabold text-slate-800 dark:text-white"
              >
                Écris ta réponse avant de retourner la carte :
              </label>
              {onToggleKeyboardPreference && (
                <button
                  type="button"
                  onClick={() => {
                    const nextPref: KeyboardPreference =
                      keyboardPreference === 'quizflash' ? 'native' : 'quizflash';
                    onToggleKeyboardPreference(nextPref);
                    setShowCustomKeyboardPanel(nextPref === 'quizflash');
                  }}
                  className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-[#1B1F4E] text-[11px] font-bold text-slate-700 dark:text-amber-300 cursor-pointer"
                >
                  {keyboardPreference === 'quizflash'
                    ? 'Clavier QuizFlash actif'
                    : 'Clavier téléphone actif'}
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                id="flashcard-typed-answer"
                ref={typedInputRef}
                type="text"
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                onFocus={() => {
                  if (keyboardPreference === 'quizflash') {
                    setShowCustomKeyboardPanel(true);
                  }
                }}
                placeholder="Tape ta réponse ici..."
                className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#343982] text-sm font-semibold text-slate-950 dark:text-white"
              />
              <button
                type="button"
                onClick={handleCheckTypedAnswer}
                className="pop-btn min-h-[44px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 cursor-pointer shrink-0"
              >
                Vérifier
              </button>
            </div>

            {showCustomKeyboardPanel && canUseCustomKeyboard && (
              <CustomKeyboard
                mode={customKeyboardMode}
                onChangeMode={setCustomKeyboardMode}
                value={typedAnswer}
                onChange={setTypedAnswer}
                onSubmit={handleCheckTypedAnswer}
                preference={keyboardPreference}
                onTogglePreference={(next) => {
                  onToggleKeyboardPreference?.(next);
                  setShowCustomKeyboardPanel(next === 'quizflash');
                  if (next === 'native') {
                    typedInputRef.current?.focus();
                  }
                }}
              />
            )}
          </div>
        )}

        {typedFeedback !== 'none' && (
          <div
            className={`p-3 rounded-2xl text-xs font-bold border ${
              typedFeedback === 'close'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-800 dark:text-emerald-300'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-800 dark:text-amber-300'
            }`}
          >
            {typedFeedback === 'close'
              ? `Bien joué ! Ta réponse « ${typedAnswer} » correspond.`
              : `Tu as écrit « ${typedAnswer} » — compare avec la réponse ci-dessus.`}
          </div>
        )}

        {/* Reveal or 4 SRS Rating Buttons */}
        {!isFlipped ? (
          <button
            type="button"
            onClick={() => setIsFlipped(true)}
            className="pop-btn w-full min-h-[48px] py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base border-2 border-slate-950 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Eye className="w-5 h-5" />
            <span>Voir la réponse</span>
          </button>
        ) : (
          <div className="space-y-2">
            <p className="text-center text-xs font-bold text-slate-600 dark:text-slate-300">
              Comment as-tu réussi cette carte ?
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SRS_RATING_OPTIONS.map((opt) => (
                <button
                  key={opt.rating}
                  type="button"
                  onClick={() => handleRateCurrentCard(opt.rating)}
                  className={`min-h-[52px] px-3 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-transform active:scale-95 ${
                    opt.rating === 'again'
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-800 dark:text-rose-200'
                      : opt.rating === 'hard'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-200'
                      : opt.rating === 'good'
                      ? 'bg-violet-50 dark:bg-violet-950/40 border-violet-400 text-violet-900 dark:text-violet-200'
                      : 'bg-emerald-400 border-slate-950 text-slate-950'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="text-[10px] font-mono-num opacity-80">
                    {previewSrsIntervalLabel(cardSrs, opt.rating)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== VIEW: SETUP ====================
  if (view === 'setup') {
    return (
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setView('home')}
            className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-slate-800 dark:text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour</span>
          </button>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
            Préparer ma révision
          </h2>
          <div className="w-16" />
        </div>

        {isGuest && (
          <GuestNoticeCard
            title="Mode invité : aperçu de révision (4 cartes)"
            description="Tu peux tester les flashcards du programme par niveau et par notion. Connecte-toi pour enregistrer ta progression et réviser jusqu'à 20 cartes par session."
            onConnect={onOpenConnectPrompt}
          />
        )}

        {/* 1. Strict Grade Level Selector */}
        <section className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-extrabold uppercase tracking-wide text-violet-600 dark:text-amber-300">
              1. Ta classe (sans mélange de niveaux)
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {ALL_GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setSetupGrade(g);
                    setSelectedChapters([]);
                    setSelectedNotionId('all');
                  }}
                  className={`min-h-[44px] px-2 py-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer transition-colors ${
                    setupGrade === g
                      ? 'bg-amber-400 text-slate-950 border-slate-950'
                      : 'bg-slate-50 dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2C3174]'
                  }`}
                >
                  {GRADE_LABELS[g]}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Subject Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold uppercase tracking-wide text-violet-600 dark:text-amber-300 block">
              2. Matière
            </label>
            <GalaxySelect
              value={setupSubject}
              options={subjectOptions}
              onChange={(val) => {
                setSetupSubject(val as SubjectId | 'all');
                setSelectedChapters([]);
                setSelectedNotionId('all');
              }}
              ariaLabel="Choisir une matière pour les flashcards"
            />
          </div>

          {/* 3. Chapter & Notion Search + Multi-chapter Selection */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wide text-violet-600 dark:text-amber-300">
                3. Chapitres & notions ({GRADE_LABELS[setupGrade]})
              </p>
              {selectedChapters.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedChapters([]);
                    setSelectedNotionId('all');
                  }}
                  className="text-xs font-bold text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  Tout désélectionner ({selectedChapters.length})
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={notionSearch}
                onChange={(e) => setNotionSearch(e.target.value)}
                placeholder="Rechercher un chapitre ou une notion (ex: fractions, Révolution)..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm text-slate-900 dark:text-white"
              />
            </div>

            {catalogError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 text-xs flex items-center justify-between gap-2">
                <span className="text-rose-800 dark:text-rose-200 font-semibold">
                  {catalogError}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetBankCacheForRetry();
                    void loadCatalogSafe();
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-rose-600 text-white font-extrabold cursor-pointer shrink-0"
                >
                  Réessayer
                </button>
              </div>
            )}

            {/* Multi-chapter checkboxes */}
            {availableChaptersList.length > 0 && (
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {availableChaptersList.map((ch) => {
                  const checked = selectedChapters.includes(ch.title);
                  return (
                    <button
                      key={`${ch.subjectId}-${ch.title}`}
                      type="button"
                      onClick={() => {
                        setSelectedNotionId('all');
                        setSelectedChapters((prev) =>
                          prev.includes(ch.title)
                            ? prev.filter((item) => item !== ch.title)
                            : [...prev, ch.title]
                        );
                      }}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-amber-50 dark:bg-[#1E2257] border-amber-400 text-slate-950 dark:text-white'
                          : 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2B306E] text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-amber-400 border-slate-950 text-slate-950'
                              : 'border-slate-400 dark:border-slate-500'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold truncate">
                            {ch.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {ch.subjectName}
                            {ch.notionCount > 0
                              ? ` · ${ch.notionCount} notions`
                              : ''}
                            {ch.bankCount > 0
                              ? ` · ${ch.bankCount} QCM`
                              : ''}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quick notion focus */}
            {matchingNotions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  Cibler une notion précise (optionnel) :
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedNotionId('all')}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer ${
                      selectedNotionId === 'all'
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-100 dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2C3174]'
                    }`}
                  >
                    Toutes les notions
                  </button>
                  {matchingNotions.slice(0, 8).map(({ notion }) => (
                    <button
                      key={notion.id}
                      type="button"
                      onClick={() => setSelectedNotionId(notion.id)}
                      className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer ${
                        selectedNotionId === notion.id
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-slate-100 dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2C3174]'
                      }`}
                    >
                      {notion.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 4. Personal groups (Signed-in only) */}
          {!isGuest && state.flashcardGroups.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-extrabold uppercase tracking-wide text-violet-600 dark:text-amber-300">
                4. Inclure mes paquets personnels (optionnel)
              </p>
              <div className="flex flex-wrap gap-2">
                {state.flashcardGroups.map((grp) => {
                  const active = selectedGroupIds.includes(grp.id);
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() =>
                        setSelectedGroupIds((prev) =>
                          prev.includes(grp.id)
                            ? prev.filter((id) => id !== grp.id)
                            : [...prev, grp.id]
                        )
                      }
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-slate-950'
                          : 'bg-slate-50 dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2C3174]'
                      }`}
                    >
                      {grp.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. Formulation, Difficulty & Count */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-slate-800 dark:text-white">
                Formulation des cartes
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Variées' },
                    { id: 'question-answer', label: 'Question → Réponse' },
                    { id: 'notion-def', label: 'Notion → Définition' },
                    { id: 'explain-notion', label: 'Explication → Notion' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFormulation(item.id)}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      formulation === item.id
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-50 dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2C3174]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-extrabold text-slate-800 dark:text-white">
                Difficulté & nombre de cartes
              </p>
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Toutes' },
                    { id: 'facile', label: 'Facile' },
                    { id: 'moyen', label: 'Moyen' },
                    { id: 'difficile', label: 'Difficile' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficultyFilter(d.id)}
                    className={`flex-1 min-h-[40px] px-2 py-1 rounded-xl text-xs font-bold border cursor-pointer ${
                      difficultyFilter === d.id
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-slate-50 dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2C3174]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5 pt-1">
                {CARD_COUNT_OPTIONS.map((cnt) => {
                  const disabled = isGuest && cnt > GUEST_MAX_DEMO_FLASHCARDS;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      disabled={disabled}
                      onClick={() => setCardCount(cnt)}
                      className={`flex-1 min-h-[40px] rounded-xl text-xs font-extrabold border cursor-pointer ${
                        isGuest && cnt === 5
                          ? 'bg-amber-400 text-slate-950 border-slate-950'
                          : !isGuest && cardCount === cnt
                          ? 'bg-amber-400 text-slate-950 border-slate-950'
                          : 'bg-slate-50 dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2C3174] disabled:opacity-40'
                      }`}
                    >
                      {isGuest && cnt === 5
                        ? `${GUEST_MAX_DEMO_FLASHCARDS} (démo)`
                        : `${cnt}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            {!isGuest && (
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={includeCourses}
                  onChange={(e) => setIncludeCourses(e.target.checked)}
                  className="w-4 h-4 accent-amber-400"
                />
                <span>Inclure mes cours importés</span>
              </label>
            )}
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px]">
              <input
                type="checkbox"
                checked={onlyDueCards}
                onChange={(e) => setOnlyDueCards(e.target.checked)}
                className="w-4 h-4 accent-amber-400"
              />
              <span>Uniquement les cartes dues aujourd’hui</span>
            </label>
          </div>

          {setupNotice && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 text-xs font-bold text-amber-900 dark:text-amber-200">
              {setupNotice}
            </div>
          )}

          <button
            type="button"
            disabled={isGeneratingDeck}
            onClick={() => void handleLaunchConfiguredSession()}
            className="pop-btn w-full min-h-[48px] py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base border-2 border-slate-950 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-5 h-5" />
            <span>
              {isGeneratingDeck
                ? 'Préparation des cartes...'
                : isGuest
                ? `Lancer l’aperçu (${GUEST_MAX_DEMO_FLASHCARDS} cartes)`
                : `Lancer la révision (${cardCount} cartes max)`}
            </span>
          </button>
        </section>
      </div>
    );
  }

  // ==================== VIEW: CREATE / EDIT CARD ====================
  if (view === 'create') {
    if (isGuest) {
      return (
        <div className="max-w-xl mx-auto px-3 sm:px-6 py-6 space-y-4">
          <button
            type="button"
            onClick={() => setView('home')}
            className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour</span>
          </button>
          <GuestNoticeCard
            title="Création réservée aux comptes connectés"
            description="Connecte-toi gratuitement pour créer tes propres flashcards, organiser tes paquets et les réviser avec l'algorithme SRS."
            onConnect={onOpenConnectPrompt}
          />
        </div>
      );
    }

    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-6 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setView(activeGroupId ? 'group-detail' : 'home')}
            className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour</span>
          </button>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
            {editingCardId ? 'Modifier la flashcard' : 'Nouvelle flashcard'}
          </h2>
          <div className="w-16" />
        </div>

        <form
          onSubmit={handleSaveCardSubmit}
          className="p-5 rounded-3xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Groupe
              </label>
              <select
                value={cardGroupId}
                onChange={(e) => setCardGroupId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm font-semibold"
              >
                {state.flashcardGroups.map((grp) => (
                  <option key={grp.id} value={grp.id}>
                    {grp.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Matière
              </label>
              <select
                value={cardSubject}
                onChange={(e) => setCardSubject(e.target.value as SubjectId)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm font-semibold"
              >
                {PLANET_SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              Recto (Question, mot ou notion)
            </label>
            <textarea
              required
              rows={3}
              value={cardFront}
              onChange={(e) => setCardFront(e.target.value)}
              placeholder="Ex : Quelle est la formule du théorème de Pythagore ?"
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
              Verso (Réponse ou définition)
            </label>
            <textarea
              required
              rows={3}
              value={cardBack}
              onChange={(e) => setCardBack(e.target.value)}
              placeholder="Ex : Dans un triangle rectangle, AB² + AC² = BC²."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
            />
          </div>

          {formNotice && (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
              {formNotice}
            </p>
          )}

          <button
            type="submit"
            className="pop-btn w-full min-h-[48px] py-3 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Enregistrer la flashcard</span>
          </button>
        </form>
      </div>
    );
  }

  // ==================== VIEW: GROUP DETAIL ====================
  if (view === 'group-detail' && activeGroup) {
    const theme = getGroupColorTheme(activeGroup.colorId);
    return (
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveGroupId(null);
              setView('home');
            }}
            className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Groupes</span>
          </button>

          <div className="flex items-center gap-2">
            {!isGuest && (
              <>
                <button
                  type="button"
                  onClick={() => openEditGroupModal(activeGroup)}
                  className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Modifier</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCreateCardView(activeGroup.id)}
                  className="pop-btn min-h-[44px] px-3.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className={`w-12 h-12 rounded-2xl border-2 border-slate-950 flex items-center justify-center shrink-0 ${theme.iconBgClass}`}
            >
              {renderGroupIcon(activeGroup.iconId, 'w-6 h-6')}
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-slate-950 dark:text-white">
                {activeGroup.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeGroupCards.length} carte(s) personnelle(s)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={activeGroupCards.length === 0}
              onClick={() =>
                startStudyWithCards(
                  activeGroupCards.map((c) => ({
                    id: c.id,
                    front: c.front,
                    backMain: c.back,
                    subjectId: c.subjectId,
                    collectionName: activeGroup.name,
                    source: 'custom',
                    customCard: c,
                  })),
                  activeGroup.name,
                  activeGroupCards.length
                )
              }
              className="pop-btn min-h-[44px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold border-2 border-slate-950 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Play className="w-4 h-4" />
              <span>Réviser ce groupe</span>
            </button>

            {isCloudSignedIn &&
              onLaunchSharedDeckCoop &&
              activeGroupCards.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onLaunchSharedDeckCoop(activeGroup, activeGroupCards)
                  }
                  className="min-h-[44px] px-3.5 rounded-xl bg-violet-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Salle coop</span>
                </button>
              )}
          </div>
        </div>

        {activeGroupCards.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white dark:bg-[#13153A] border border-dashed border-slate-300 dark:border-[#343982] text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Ce groupe est encore vide.
            </p>
            {!isGuest && (
              <button
                type="button"
                onClick={() => openCreateCardView(activeGroup.id)}
                className="pop-btn min-h-[44px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Créer ma première carte</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeGroupCards.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                    {c.front}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {c.back}
                  </p>
                </div>

                {!isGuest && (
                  <div className="flex items-center gap-2 shrink-0">
                    {state.flashcardGroups.length > 1 && (
                      <select
                        aria-label="Déplacer vers un autre groupe"
                        value={c.groupId}
                        onChange={(e) =>
                          onMoveCustomFlashcard(c.id, e.target.value)
                        }
                        className="min-h-[40px] px-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-200 dark:border-[#2C3174] text-xs font-semibold"
                      >
                        {state.flashcardGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditCardView(c)}
                      aria-label="Modifier cette carte"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-[#1B1F4E] flex items-center justify-center cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomFlashcard(c.id)}
                      aria-label="Supprimer cette carte"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ==================== VIEW: HOME ====================
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 space-y-5">
      {/* Main Hero Card */}
      <section className="rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-violet-950 via-[#18174A] to-[#0E1032] text-white border-2 border-slate-950 dark:border-[#3A4096] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Flashcards · Programme {GRADE_LABELS[state.profile.grade]}
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              {totalDueToday > 0
                ? `${totalDueToday} carte(s) à revoir aujourd’hui`
                : 'Ton deck du jour est à jour !'}
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100">
              Répétition espacée à 4 niveaux, notions officielles classées et réponse écrite.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleQuickDailyReview}
              className="pop-btn min-h-[48px] px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>
                {totalDueToday > 0
                  ? 'Réviser maintenant'
                  : 'Réviser le programme'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setView('setup')}
              className="min-h-[48px] px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/20 text-white font-bold text-sm border border-white/25 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              <span>Choisir mes chapitres</span>
            </button>
          </div>
        </div>
      </section>

      {isGuest && (
        <GuestNoticeCard
          title="Mode invité : aperçu de 4 flashcards par session"
          description="Tu peux tester les cartes du programme par classe et notion. La création de paquets personnels, les cours importés et la sauvegarde SRS cloud nécessitent un compte gratuit."
          onConnect={onOpenConnectPrompt}
        />
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setView('setup')}
          className="min-h-[52px] p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] hover:border-amber-400 text-left flex items-center gap-3 cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 border border-slate-950 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-extrabold text-slate-950 dark:text-white">
              Explorer les notions
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Multi-chapitres & difficultés
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openCreateCardView()}
          className="min-h-[52px] p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] hover:border-amber-400 text-left flex items-center gap-3 cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0">
            {isGuest ? <Lock className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
          </span>
          <div>
            <p className="text-sm font-extrabold text-slate-950 dark:text-white">
              Nouvelle flashcard
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isGuest ? 'Compte requis' : 'Créer une carte perso'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={openCreateGroupModal}
          className="min-h-[52px] p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] hover:border-amber-400 text-left flex items-center gap-3 cursor-pointer"
        >
          <span className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
            {isGuest ? (
              <Lock className="w-5 h-5" />
            ) : (
              <FolderPlus className="w-5 h-5" />
            )}
          </span>
          <div>
            <p className="text-sm font-extrabold text-slate-950 dark:text-white">
              Nouveau groupe
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isGuest ? 'Compte requis' : 'Classer tes fiches'}
            </p>
          </div>
        </button>
      </div>

      {/* Incoming Shared Groups */}
      {!isGuest && isCloudSignedIn && incomingSharedGroups.length > 0 && (
        <section className="p-4 rounded-3xl bg-violet-50 dark:bg-[#181B4B] border border-violet-300 dark:border-[#3A4096] space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wide text-violet-700 dark:text-amber-300">
            Groupes reçus de tes amis ({incomingSharedGroups.length})
          </p>
          <div className="space-y-2">
            {incomingSharedGroups.map((share) => (
              <div
                key={share.id}
                className="p-3 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-violet-200 dark:border-[#2C3174] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                    {share.groupName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Partagé par {share.senderName} · {share.cards.length} carte(s)
                  </p>
                </div>
                {onRespondSharedGroup && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={respondShareBusyId === share.id}
                      onClick={async () => {
                        setRespondShareBusyId(share.id);
                        try {
                          await onRespondSharedGroup(share, 'accept');
                        } finally {
                          setRespondShareBusyId(null);
                        }
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl bg-emerald-400 text-slate-950 text-xs font-extrabold border border-slate-950 cursor-pointer"
                    >
                      Ajouter
                    </button>
                    <button
                      type="button"
                      disabled={respondShareBusyId === share.id}
                      onClick={async () => {
                        setRespondShareBusyId(share.id);
                        try {
                          await onRespondSharedGroup(share, 'refuse');
                        } finally {
                          setRespondShareBusyId(null);
                        }
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-[#191D4D] text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
                    >
                      Ignorer
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Personal Groups Section (Signed-in Users) */}
      {!isGuest && (
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-amber-500" />
              <span>Mes groupes de flashcards ({state.flashcardGroups.length})</span>
            </h3>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  placeholder="Filtrer mes groupes..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs font-semibold"
                />
              </div>

              <select
                aria-label="Trier mes groupes"
                value={groupSort}
                onChange={(e) => setGroupSort(e.target.value as GroupSortMode)}
                className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs font-bold"
              >
                <option value="recent">Récents</option>
                <option value="alpha">A → Z</option>
                <option value="count">Cartes</option>
                <option value="mastery">Maîtrise</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredGroups.map(({ group, cards, masteryPct, dueCount }) => {
              const theme = getGroupColorTheme(group.colorId);
              return (
                <div
                  key={group.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveGroupId(group.id);
                        setView('group-detail');
                      }}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className={`w-11 h-11 rounded-2xl border-2 border-slate-950 flex items-center justify-center shrink-0 ${theme.iconBgClass}`}
                      >
                        {renderGroupIcon(group.iconId, 'w-5 h-5')}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                          {group.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {cards.length} carte(s) · {masteryPct}% maîtrisées
                          {dueCount > 0 ? ` · ${dueCount} à revoir` : ''}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {isCloudSignedIn &&
                        acceptedCloudFriends.length > 0 &&
                        onShareGroupWithFriend && (
                          <button
                            type="button"
                            onClick={() => {
                              setShareModalGroup(group);
                              setShareFriendUid(
                                acceptedCloudFriends[0]?.uid ?? ''
                              );
                              setShareNotice(null);
                            }}
                            aria-label={`Partager ${group.name}`}
                            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-[#1E2257] flex items-center justify-center cursor-pointer"
                          >
                            <Share2 className="w-4 h-4 text-violet-500" />
                          </button>
                        )}
                      {state.flashcardGroups.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteFlashcardGroup(group.id)}
                          aria-label={`Supprimer ${group.name}`}
                          className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 text-rose-500" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cards.length === 0}
                      onClick={() =>
                        startStudyWithCards(
                          cards.map((c) => ({
                            id: c.id,
                            front: c.front,
                            backMain: c.back,
                            subjectId: c.subjectId,
                            collectionName: group.name,
                            source: 'custom',
                            customCard: c,
                          })),
                          group.name,
                          cards.length
                        )
                      }
                      className="pop-btn flex-1 min-h-[40px] px-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Réviser</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveGroupId(group.id);
                        setView('group-detail');
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-[#1B1F4E] text-slate-800 dark:text-white text-xs font-bold cursor-pointer"
                    >
                      Ouvrir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Course shortcut */}
      {!isGuest && (
        <div className="p-4 rounded-2xl bg-slate-100 dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Tu as un contrôle bientôt ? Transforme directement tes cours PDF ou notes en flashcards.
          </p>
          <button
            type="button"
            onClick={onGoToCourses}
            className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1F4E] border border-slate-300 dark:border-[#3A4096] text-xs font-extrabold text-slate-900 dark:text-white shrink-0 cursor-pointer"
          >
            Mes cours
          </button>
        </div>
      )}

      {/* Group Create/Edit Modal */}
      {showGroupModal && !isGuest && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleGroupFormSubmit}
            className="w-full max-w-md rounded-3xl p-5 bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#3A4096] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                {editingGroup ? 'Modifier le groupe' : 'Créer un groupe'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGroupModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Nom du groupe
              </label>
              <input
                type="text"
                required
                value={groupNameInput}
                onChange={(e) => setGroupNameInput(e.target.value)}
                placeholder="Ex : Contrôle de SVT"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm font-semibold"
              />
              {!editingGroup && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {GROUP_NAME_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setGroupNameInput(s)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#1B1F4E] text-[11px] font-bold cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Couleur
              </p>
              <div className="flex flex-wrap gap-2">
                {GROUP_COLOR_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setGroupColorInput(t.id)}
                    aria-label={t.label}
                    className={`w-9 h-9 rounded-xl border-2 cursor-pointer ${t.iconBgClass} ${
                      groupColorInput === t.id
                        ? 'ring-2 ring-amber-400 border-slate-950 scale-105'
                        : 'border-slate-300'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Icône
              </p>
              <div className="flex flex-wrap gap-2">
                {GROUP_ICON_OPTIONS.map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => setGroupIconInput(ic.id)}
                    aria-label={ic.label}
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer ${
                      groupIconInput === ic.id
                        ? 'bg-amber-400 text-slate-950 border-slate-950'
                        : 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2C3174]'
                    }`}
                  >
                    {renderGroupIcon(ic.id, 'w-4 h-4')}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="pop-btn w-full min-h-[44px] rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 cursor-pointer"
            >
              {editingGroup ? 'Enregistrer' : 'Créer le groupe'}
            </button>
          </form>
        </div>
      )}

      {/* Share Group Modal */}
      {shareModalGroup && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleShareSubmit}
            className="w-full max-w-md rounded-3xl p-5 bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#3A4096] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                Partager « {shareModalGroup.name} »
              </h3>
              <button
                type="button"
                onClick={() => setShareModalGroup(null)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <select
              value={shareFriendUid}
              onChange={(e) => setShareFriendUid(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm font-semibold"
            >
              {acceptedCloudFriends.map((f) => (
                <option key={f.uid} value={f.uid}>
                  {f.name}
                </option>
              ))}
            </select>

            {shareNotice && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{shareNotice}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={isSharing || !shareFriendUid}
              className="pop-btn w-full min-h-[44px] rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{isSharing ? 'Envoi...' : 'Envoyer à cet ami'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
