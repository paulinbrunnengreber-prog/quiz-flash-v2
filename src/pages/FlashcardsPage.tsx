import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightLeft,
  BookOpen,
  Check,
  Clock,
  Edit3,
  Eye,
  FolderOpen,
  FolderPlus,
  Layers,
  MoreVertical,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Share2,
  ShieldCheck,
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
  GradeLevel,
  SharedFlashcardGroupRecord,
  SubjectId,
} from '../types';
import { getAllFlashcards, getSubjectById, PLANET_SUBJECTS } from '../data/curriculum';
import {
  getGroupColorTheme,
  GROUP_COLOR_THEMES,
  GROUP_ICON_OPTIONS,
  renderGroupIcon,
} from '../data/flashcardGroups';
import { ALL_GRADES, GRADE_LABELS } from '../utils/storage';
import {
  countDueCards,
  formatNextReviewLabel,
  isCardDueToday,
  sortCardIdsBySrs,
} from '../utils/spacedRepetition';
import {
  BankCatalog,
  loadBankCatalog,
  queryBankQuestions,
  SUBJECT_ID_TO_BANK_SLUG,
} from '../utils/questionBank';
import { GalaxySelect, GalaxySelectOption } from '../components/GalaxySelect';
import { PlanetIcon } from '../components/PlanetIcons';

type FlashcardView = 'home' | 'setup' | 'study' | 'create' | 'group-detail';
type GroupSortMode = 'recent' | 'alpha' | 'count' | 'mastery';

interface StudyCard {
  id: string;
  front: string;
  backMain: string;
  backDetail?: string;
  subjectId: SubjectId;
  collectionName: string;
  source: 'custom' | 'course' | 'curriculum' | 'bank';
  customCard?: CustomFlashcard;
}

interface FlashcardsPageProps {
  state: AppState;
  isCloudSignedIn?: boolean;
  acceptedCloudFriends?: { uid: string; name: string }[];
  incomingSharedGroups?: SharedFlashcardGroupRecord[];
  sentSharedGroups?: SharedFlashcardGroupRecord[];
  initialSubjectFilter?: SubjectId | 'all';
  initialChapterTitle?: string;
  onMarkFlashcard: (cardId: string, mastered: boolean) => void;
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
  onLaunchSharedDeckCoop?: (group: FlashcardGroup, cards: CustomFlashcard[]) => void;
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

export const FlashcardsPage: React.FC<FlashcardsPageProps> = ({
  state,
  isCloudSignedIn = false,
  acceptedCloudFriends = [],
  incomingSharedGroups = [],
  sentSharedGroups = [],
  initialSubjectFilter = 'all',
  initialChapterTitle = 'all',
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
  const hasExternalFilter =
    initialSubjectFilter !== 'all' ||
    (Boolean(initialChapterTitle) && initialChapterTitle !== 'all');

  const [view, setView] = useState<FlashcardView>(
    hasExternalFilter ? 'study' : 'home'
  );
  const [returnView, setReturnView] = useState<FlashcardView>('home');
  const [catalog, setCatalog] = useState<BankCatalog | null>(null);

  // Groups UI state
  const [groupSearch, setGroupSearch] = useState('');
  const [groupSort, setGroupSort] = useState<GroupSortMode>('recent');
  const [openMenuGroupId, setOpenMenuGroupId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [cardSearchInGroup, setCardSearchInGroup] = useState('');
  const [movingCardId, setMovingCardId] = useState<string | null>(null);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(
    null
  );
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  // Create / Edit Group Modal state
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<FlashcardGroup | null>(null);
  const [groupFormName, setGroupFormName] = useState('');
  const [groupFormColor, setGroupFormColor] =
    useState<FlashcardGroupColorId>('amber');
  const [groupFormIcon, setGroupFormIcon] =
    useState<FlashcardGroupIconId>('sparkles');

  // Setup state (4 simple choices for curriculum & 200k bank)
  const [setupGrade, setSetupGrade] = useState<GradeLevel | 'all'>(
    state.profile.grade
  );
  const [setupSubject, setSetupSubject] = useState<SubjectId | 'all'>(
    initialSubjectFilter
  );
  const [setupChapter, setSetupChapter] = useState<string>(
    initialChapterTitle || 'all'
  );
  const [setupCount, setSetupCount] = useState<number>(10);
  const [loadingDeck, setLoadingDeck] = useState(false);

  // Active study deck state
  const [activeDeck, setActiveDeck] = useState<StudyCard[]>([]);
  const [deckIndex, setDeckIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionKnownCount, setSessionKnownCount] = useState(0);
  const [sessionReviewIds, setSessionReviewIds] = useState<string[]>([]);
  const [sessionFinished, setSessionFinished] = useState(false);
  const activeSessionMetaRef = useRef<{
    title: string;
    subjectId?: SubjectId;
    groupId?: string;
  }>({ title: 'Révision Flashcards' });

  // Share group modal state
  const [shareModalTarget, setShareModalTarget] = useState<{
    group: FlashcardGroup;
    cards: CustomFlashcard[];
  } | null>(null);
  const [shareBusyUid, setShareBusyUid] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [respondingShareId, setRespondingShareId] = useState<string | null>(null);

  // Create / Edit Flashcard Form (ONLY: Question, Réponse, Groupe + inline new group creator)
  const [editingCard, setEditingCard] = useState<CustomFlashcard | null>(null);
  const [formQuestion, setFormQuestion] = useState('');
  const [formAnswer, setFormAnswer] = useState('');
  const [formGroupId, setFormGroupId] = useState<string>('');
  const [inlineNewGroupOpen, setInlineNewGroupOpen] = useState(false);
  const [inlineGroupName, setInlineGroupName] = useState('');
  const [inlineGroupColor, setInlineGroupColor] =
    useState<FlashcardGroupColorId>('amber');
  const [inlineGroupIcon, setInlineGroupIcon] =
    useState<FlashcardGroupIconId>('sparkles');
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Load 200k bank catalog once
  useEffect(() => {
    loadBankCatalog()
      .then((cat) => setCatalog(cat))
      .catch(() => {});
  }, []);

  // Close group edit menu when clicking outside
  useEffect(() => {
    if (!openMenuGroupId) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuGroupId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenuGroupId]);

  const masteredSet = useMemo(
    () => new Set(state.masteredFlashcardIds),
    [state.masteredFlashcardIds]
  );

  // Group stats (cards, mastered count, mastery %)
  const enrichedGroups = useMemo(() => {
    const cardsByGroup = new Map<string, CustomFlashcard[]>();
    state.customFlashcards.forEach((card) => {
      if (!card.groupId) return;
      const list = cardsByGroup.get(card.groupId) ?? [];
      list.push(card);
      cardsByGroup.set(card.groupId, list);
    });

    const items = state.flashcardGroups.map((group) => {
      const cards = cardsByGroup.get(group.id) ?? [];
      const masteredCount = cards.filter((c) => masteredSet.has(c.id)).length;
      const masteryPercent =
        cards.length > 0 ? Math.round((masteredCount / cards.length) * 100) : 0;
      return {
        group,
        cards,
        masteredCount,
        masteryPercent,
      };
    });

    const q = groupSearch.trim().toLowerCase();
    const filtered = q
      ? items.filter((item) => item.group.name.toLowerCase().includes(q))
      : items;

    return [...filtered].sort((a, b) => {
      switch (groupSort) {
        case 'alpha':
          return a.group.name.localeCompare(b.group.name, 'fr');
        case 'count':
          return b.cards.length - a.cards.length;
        case 'mastery':
          return b.masteryPercent - a.masteryPercent;
        case 'recent':
        default:
          return b.group.createdAt.localeCompare(a.group.createdAt);
      }
    });
  }, [state.flashcardGroups, state.customFlashcards, masteredSet, groupSearch, groupSort]);

  const selectedGroupEntry = useMemo(
    () => enrichedGroups.find((item) => item.group.id === selectedGroupId) ?? null,
    [enrichedGroups, selectedGroupId]
  );

  // Static local cards pool (custom + courses + curriculum)
  const localCardsPool = useMemo<StudyCard[]>(() => {
    const groupMap = new Map(state.flashcardGroups.map((g) => [g.id, g]));

    const customList: StudyCard[] = state.customFlashcards.map((c) => ({
      id: c.id,
      front: cleanCardText(c.front),
      backMain: cleanCardText(c.back),
      subjectId: c.subjectId,
      collectionName:
        (c.groupId ? groupMap.get(c.groupId)?.name : undefined) ||
        c.chapterTitle ||
        'Mes cartes',
      source: 'custom',
      customCard: c,
    }));

    const courseList: StudyCard[] = state.importedCourses.flatMap((course) =>
      course.generatedCards.map((fc, idx) => ({
        id: `${course.id}-fc-${idx}`,
        front: cleanCardText(fc.front),
        backMain: cleanCardText(fc.back),
        subjectId: course.subjectId,
        collectionName: course.title,
        source: 'course',
      }))
    );

    const curriculumList: StudyCard[] = getAllFlashcards().map((fc) => ({
      id: fc.id,
      front: cleanCardText(fc.front),
      backMain: cleanCardText(fc.back),
      subjectId: fc.subjectId,
      collectionName: fc.chapterTitle,
      source: 'curriculum',
    }));

    return [...customList, ...courseList, ...curriculumList];
  }, [state.customFlashcards, state.flashcardGroups, state.importedCourses]);

  // Launch a study session (with SRS ordering unless exact shuffled order requested)
  const startStudyDeck = async (params: {
    grade: GradeLevel | 'all';
    subject: SubjectId | 'all';
    chapter: string;
    count: number;
    backTo?: FlashcardView;
    exactCards?: StudyCard[];
    sessionTitle?: string;
    groupId?: string;
    preserveOrder?: boolean;
  }) => {
    setReturnView(params.backTo ?? 'setup');
    setSessionFinished(false);
    setDeckIndex(0);
    setFlipped(false);
    setSessionKnownCount(0);
    setSessionReviewIds([]);
    activeSessionMetaRef.current = {
      title:
        params.sessionTitle ||
        (params.chapter !== 'all'
          ? params.chapter.replace(/^(group:|course:|custom:)/, '')
          : params.subject !== 'all'
            ? getSubjectById(params.subject).name
            : 'Révision Flashcards'),
      subjectId: params.subject !== 'all' ? params.subject : undefined,
      groupId: params.groupId,
    };

    if (params.exactCards) {
      const ordered = params.preserveOrder
        ? params.exactCards
        : sortCardIdsBySrs(
            params.exactCards,
            state.srsCards,
            state.reviewFlashcardIds,
            state.masteredFlashcardIds
          );
      setActiveDeck(ordered);
      setView('study');
      return;
    }

    setLoadingDeck(true);
    setView('study');

    try {
      const targetCount = params.count;

      const matchingLocal = localCardsPool.filter((card) => {
        if (params.subject !== 'all' && card.subjectId !== params.subject) {
          return false;
        }
        if (params.chapter !== 'all') {
          if (params.chapter.startsWith('group:')) {
            const gid = params.chapter.slice(6);
            return card.source === 'custom' && card.customCard?.groupId === gid;
          }
          if (params.chapter.startsWith('custom:')) {
            return (
              card.source === 'custom' &&
              card.collectionName === params.chapter.slice(7)
            );
          }
          if (params.chapter.startsWith('course:')) {
            return (
              card.source === 'course' &&
              card.collectionName === params.chapter.slice(7)
            );
          }
          return card.collectionName === params.chapter;
        }
        return true;
      });

      const isPersonalOnly =
        params.chapter.startsWith('group:') ||
        params.chapter.startsWith('custom:') ||
        params.chapter.startsWith('course:');

      let bankCards: StudyCard[] = [];
      if (!isPersonalOnly) {
        const effectiveGrade: GradeLevel =
          params.grade === 'all' ? state.profile.grade : params.grade;
        const chapterArg = params.chapter !== 'all' ? params.chapter : undefined;

        if (params.subject !== 'all') {
          const slug = SUBJECT_ID_TO_BANK_SLUG[params.subject];
          const qs = await queryBankQuestions({
            grade: effectiveGrade,
            subjectSlug: slug,
            chapter: chapterArg,
            count: targetCount,
          }).catch(() => []);
          bankCards = qs.map((q) => ({
            id: `bank-fc-${q.id}`,
            front: cleanCardText(q.question),
            backMain: cleanCardText(q.options[q.correctIndex] ?? ''),
            backDetail:
              q.explanation &&
              cleanCardText(q.explanation) !==
                cleanCardText(q.options[q.correctIndex] ?? '')
                ? cleanCardText(q.explanation)
                : undefined,
            subjectId: params.subject as SubjectId,
            collectionName:
              q.chapter ?? getSubjectById(params.subject as SubjectId).name,
            source: 'bank',
          }));
        } else {
          const perSubj = Math.max(
            2,
            Math.ceil(targetCount / PLANET_SUBJECTS.length)
          );
          const results = await Promise.all(
            PLANET_SUBJECTS.map((subj) =>
              queryBankQuestions({
                grade: effectiveGrade,
                subjectSlug: SUBJECT_ID_TO_BANK_SLUG[subj.id],
                count: perSubj,
              })
                .then((qs) =>
                  qs.map((q) => ({
                    id: `bank-fc-${q.id}`,
                    front: cleanCardText(q.question),
                    backMain: cleanCardText(q.options[q.correctIndex] ?? ''),
                    backDetail:
                      q.explanation &&
                      cleanCardText(q.explanation) !==
                        cleanCardText(q.options[q.correctIndex] ?? '')
                        ? cleanCardText(q.explanation)
                        : undefined,
                    subjectId: subj.id,
                    collectionName: q.chapter ?? subj.name,
                    source: 'bank' as const,
                  }))
                )
                .catch(() => [] as StudyCard[])
            )
          );
          bankCards = shuffleArray(results.flat());
        }
      }

      const seen = new Set<string>();
      const combined: StudyCard[] = [];
      for (const card of [...matchingLocal, ...bankCards]) {
        const key = card.front.toLowerCase();
        if (!seen.has(key) && card.front && card.backMain) {
          seen.add(key);
          combined.push(card);
        }
        if (combined.length >= targetCount) break;
      }

      const orderedCombined = sortCardIdsBySrs(
        combined,
        state.srsCards,
        state.reviewFlashcardIds,
        state.masteredFlashcardIds
      );
      setActiveDeck(orderedCombined);
      onUpdateSession({
        grade: params.grade,
        subjectId: params.subject,
        chapter: params.chapter,
        onlyUnmastered: false,
        shuffled: false,
        deckOrderIds: orderedCombined.map((c) => c.id),
        currentIndex: 0,
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setLoadingDeck(false);
    }
  };

  // Auto-launch when arriving directly from Galaxy chapter or Courses tab
  useEffect(() => {
    if (
      initialSubjectFilter !== 'all' ||
      (initialChapterTitle && initialChapterTitle !== 'all')
    ) {
      setSetupSubject(initialSubjectFilter);
      setSetupChapter(initialChapterTitle || 'all');
      void startStudyDeck({
        grade: state.profile.grade,
        subject: initialSubjectFilter,
        chapter: initialChapterTitle || 'all',
        count: 15,
        backTo: 'home',
      });
    }
  }, [initialSubjectFilter, initialChapterTitle]);

  // Study helper for a FlashcardGroup (prioritizes SRS due/difficult cards unless shuffled)
  const reviseGroup = (
    group: FlashcardGroup,
    cards: CustomFlashcard[],
    shuffled = false,
    backTo: FlashcardView = 'home'
  ) => {
    if (cards.length === 0) return;
    const orderedCards = shuffled
      ? shuffleArray(cards)
      : sortCardIdsBySrs(
          cards,
          state.srsCards,
          state.reviewFlashcardIds,
          state.masteredFlashcardIds
        );
    const studyCards: StudyCard[] = orderedCards.map((c) => ({
      id: c.id,
      front: cleanCardText(c.front),
      backMain: cleanCardText(c.back),
      subjectId: c.subjectId,
      collectionName: group.name,
      source: 'custom',
      customCard: c,
    }));
    void startStudyDeck({
      grade: state.profile.grade,
      subject: group.subjectId ?? 'all',
      chapter: `group:${group.id}`,
      count: studyCards.length,
      backTo,
      exactCards: studyCards,
      sessionTitle: group.name,
      groupId: group.id,
      preserveOrder: shuffled,
    });
  };

  const reviseDueCardsToday = () => {
    const sourceCards = localCardsPool.filter((c) => {
      if (state.customFlashcards.length > 0) {
        return c.source === 'custom' && isCardDueToday(state.srsCards[c.id]);
      }
      return isCardDueToday(state.srsCards[c.id]);
    });
    const fallbackAll =
      sourceCards.length > 0
        ? sourceCards
        : localCardsPool.slice(0, 12);
    const prioritized = sortCardIdsBySrs(
      fallbackAll,
      state.srsCards,
      state.reviewFlashcardIds,
      state.masteredFlashcardIds
    ).slice(0, 20);

    void startStudyDeck({
      grade: state.profile.grade,
      subject: 'all',
      chapter: 'all',
      count: prioritized.length,
      backTo: 'home',
      exactCards: prioritized,
      sessionTitle: 'Révision espacée du jour',
      preserveOrder: true,
    });
  };

  // Open Group Create/Edit Modal
  const openCreateGroupModal = () => {
    setEditingGroup(null);
    setGroupFormName('');
    setGroupFormColor('amber');
    setGroupFormIcon('sparkles');
    setGroupModalOpen(true);
  };

  const openEditGroupModal = (group: FlashcardGroup) => {
    setEditingGroup(group);
    setGroupFormName(group.name);
    setGroupFormColor(group.colorId);
    setGroupFormIcon(group.iconId);
    setOpenMenuGroupId(null);
    setGroupModalOpen(true);
  };

  const handleGroupModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = groupFormName.trim();
    if (!trimmed) return;
    if (editingGroup) {
      onUpdateFlashcardGroup(editingGroup.id, {
        name: trimmed,
        colorId: groupFormColor,
        iconId: groupFormIcon,
      });
    } else {
      const created = onCreateFlashcardGroup({
        name: trimmed,
        colorId: groupFormColor,
        iconId: groupFormIcon,
      });
      setSelectedGroupId(created.id);
    }
    setGroupModalOpen(false);
    setEditingGroup(null);
  };

  // Open Create/Edit Card View
  const openCreateForm = (prefillGroupId?: string, backTo: FlashcardView = 'home') => {
    setReturnView(backTo);
    setEditingCard(null);
    setFormQuestion('');
    setFormAnswer('');
    const defaultId = prefillGroupId || state.flashcardGroups[0]?.id || '';
    setFormGroupId(defaultId);
    setInlineNewGroupOpen(state.flashcardGroups.length === 0);
    setInlineGroupName('');
    setInlineGroupColor('amber');
    setInlineGroupIcon('sparkles');
    setSaveFeedback(null);
    setFormError(null);
    setView('create');
  };

  const openEditCardForm = (card: CustomFlashcard, backTo: FlashcardView = 'group-detail') => {
    setReturnView(backTo);
    setEditingCard(card);
    setFormQuestion(card.front);
    setFormAnswer(card.back);
    setFormGroupId(card.groupId || state.flashcardGroups[0]?.id || '');
    setInlineNewGroupOpen(false);
    setInlineGroupName('');
    setSaveFeedback(null);
    setFormError(null);
    setView('create');
  };

  const handleInlineGroupCreate = () => {
    const trimmed = inlineGroupName.trim();
    if (!trimmed) return;
    const created = onCreateFlashcardGroup({
      name: trimmed,
      colorId: inlineGroupColor,
      iconId: inlineGroupIcon,
    });
    setFormGroupId(created.id);
    setInlineNewGroupOpen(false);
    setInlineGroupName('');
    setFormError(null);
  };

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestion.trim() || !formAnswer.trim()) return;

    let targetGroupId = formGroupId;
    let targetGroup = state.flashcardGroups.find((g) => g.id === targetGroupId);

    // If user typed a new group inline without clicking "Créer", create it automatically!
    if (!targetGroup && inlineGroupName.trim()) {
      targetGroup = onCreateFlashcardGroup({
        name: inlineGroupName.trim(),
        colorId: inlineGroupColor,
        iconId: inlineGroupIcon,
      });
      targetGroupId = targetGroup.id;
      setFormGroupId(targetGroup.id);
      setInlineNewGroupOpen(false);
      setInlineGroupName('');
    }

    if (!targetGroup) {
      setFormError('Choisis ou crée un groupe pour enregistrer ta carte.');
      setInlineNewGroupOpen(true);
      return;
    }

    onSaveCustomFlashcard(
      {
        front: formQuestion.trim(),
        back: formAnswer.trim(),
        subjectId: targetGroup.subjectId ?? editingCard?.subjectId ?? 'maths',
        grade: editingCard ? editingCard.grade : state.profile.grade,
        chapterTitle: targetGroup.name,
        groupId: targetGroupId,
      },
      editingCard?.id
    );

    setFormError(null);
    if (editingCard) {
      setEditingCard(null);
      setSelectedGroupId(targetGroupId);
      setView('group-detail');
      return;
    }

    setFormQuestion('');
    setFormAnswer('');
    setSaveFeedback(`Flashcard enregistrée dans « ${targetGroup.name} » !`);
  };

  // Setup dropdown options
  const gradeOptions = useMemo<GalaxySelectOption[]>(
    () => [
      ...ALL_GRADES.map((g) => ({
        value: g,
        label: GRADE_LABELS[g],
        subtitle: 'Programme officiel',
      })),
      {
        value: 'all',
        label: 'Tous les niveaux',
        subtitle: 'Mélange collège et lycée',
      },
    ],
    []
  );

  const subjectOptions = useMemo<GalaxySelectOption[]>(
    () => [
      {
        value: 'all',
        label: 'Toutes les matières',
        subtitle: 'Mélange libre',
        icon: (
          <span className="w-6 h-6 rounded-lg bg-amber-400 text-slate-950 border border-slate-950 flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5" />
          </span>
        ),
      },
      ...PLANET_SUBJECTS.map((subj) => ({
        value: subj.id,
        label: subj.name,
        subtitle: subj.subtitle,
        subjectId: subj.id,
      })),
    ],
    []
  );

  const chapterOptions = useMemo<GalaxySelectOption[]>(() => {
    const opts: GalaxySelectOption[] = [
      {
        value: 'all',
        label: 'Tous les chapitres',
        subtitle: 'Toutes les notions disponibles',
      },
    ];

    state.flashcardGroups.forEach((grp) => {
      const count = state.customFlashcards.filter(
        (c) => c.groupId === grp.id
      ).length;
      if (count > 0) {
        opts.push({
          value: `group:${grp.id}`,
          label: grp.name,
          group: 'Mes groupes de Flashcards',
          count,
          countLabel: 'cartes',
          icon: (
            <span
              className={`w-6 h-6 rounded-lg border border-slate-950 flex items-center justify-center shrink-0 ${getGroupColorTheme(grp.colorId).iconBgClass}`}
            >
              {renderGroupIcon(grp.iconId, 'w-3.5 h-3.5')}
            </span>
          ),
        });
      }
    });

    state.importedCourses
      .filter((c) => setupSubject === 'all' || c.subjectId === setupSubject)
      .forEach((course) => {
        opts.push({
          value: `course:${course.title}`,
          label: course.title,
          group: 'Mes cours importés',
          subjectId: course.subjectId,
          count: course.generatedCards.length,
          countLabel: 'cartes',
        });
      });

    PLANET_SUBJECTS.filter(
      (s) => setupSubject === 'all' || s.id === setupSubject
    ).forEach((subj) => {
      subj.chapters.forEach((ch) => {
        opts.push({
          value: ch.title,
          label: ch.title,
          group: 'Chapitres clés',
          subjectId: subj.id,
        });
      });
    });

    const effectiveGrade: GradeLevel =
      setupGrade === 'all' ? state.profile.grade : setupGrade;
    if (catalog && setupSubject !== 'all') {
      const slug = SUBJECT_ID_TO_BANK_SLUG[setupSubject];
      const bankChapters =
        catalog.subjects[slug]?.grades[effectiveGrade]?.chapters ?? [];
      bankChapters.forEach((ch) => {
        if (!opts.some((o) => o.value === ch.name)) {
          opts.push({
            value: ch.name,
            label: ch.name,
            group: `Programme de ${GRADE_LABELS[effectiveGrade]}`,
            subjectId: setupSubject,
            count: ch.count,
            countLabel: 'questions',
          });
        }
      });
    }

    return opts;
  }, [
    setupGrade,
    setupSubject,
    state.flashcardGroups,
    state.customFlashcards,
    state.importedCourses,
    state.profile.grade,
    catalog,
  ]);

  const groupSelectOptions = useMemo<GalaxySelectOption[]>(
    () =>
      state.flashcardGroups.map((grp) => {
        const count = state.customFlashcards.filter(
          (c) => c.groupId === grp.id
        ).length;
        const theme = getGroupColorTheme(grp.colorId);
        return {
          value: grp.id,
          label: grp.name,
          subtitle: `${count} carte${count > 1 ? 's' : ''}`,
          icon: (
            <span
              className={`w-7 h-7 rounded-lg border border-slate-950 flex items-center justify-center shrink-0 ${theme.iconBgClass}`}
            >
              {renderGroupIcon(grp.iconId, 'w-4 h-4')}
            </span>
          ),
        };
      }),
    [state.flashcardGroups, state.customFlashcards]
  );

  // Study actions
  const currentCard = activeDeck[deckIndex];

  const handleCardDecision = (known: boolean) => {
    if (!currentCard) return;
    onMarkFlashcard(currentCard.id, known);

    const nextKnownCount = known ? sessionKnownCount + 1 : sessionKnownCount;
    const nextReviewIds = known
      ? sessionReviewIds
      : sessionReviewIds.includes(currentCard.id)
        ? sessionReviewIds
        : [...sessionReviewIds, currentCard.id];

    if (known) {
      setSessionKnownCount(nextKnownCount);
    } else {
      setSessionReviewIds(nextReviewIds);
    }

    const nextIdx = deckIndex + 1;
    setFlipped(false);

    if (nextIdx >= activeDeck.length) {
      setSessionFinished(true);
      onUpdateSession(undefined);
      onLogFlashcardSession?.({
        title: activeSessionMetaRef.current.title,
        subjectId: activeSessionMetaRef.current.subjectId,
        groupId: activeSessionMetaRef.current.groupId,
        cardsReviewed: activeDeck.length,
        masteredCount: nextKnownCount,
        reviewCount: nextReviewIds.length,
        pointsEarned: nextKnownCount * 10 + nextReviewIds.length * 4,
      });
    } else {
      setDeckIndex(nextIdx);
      if (state.flashcardSession) {
        onUpdateSession({
          ...state.flashcardSession,
          currentIndex: nextIdx,
          updatedAt: new Date().toISOString(),
        });
      }
    }
  };

  const handleShuffleStudyDeck = () => {
    if (activeDeck.length <= 1) return;
    setActiveDeck((prev) => shuffleArray(prev));
    setDeckIndex(0);
    setFlipped(false);
    setSessionFinished(false);
    setSessionKnownCount(0);
    setSessionReviewIds([]);
  };

  const handleResumeLastSession = () => {
    const sess = state.flashcardSession;
    if (!sess) return;
    setSetupGrade(sess.grade);
    setSetupSubject(sess.subjectId);
    setSetupChapter(sess.chapter);
    void startStudyDeck({
      grade: sess.grade,
      subject: sess.subjectId,
      chapter: sess.chapter,
      count: Math.max(5, Math.min(20, sess.deckOrderIds.length || 10)),
      backTo: 'home',
    });
  };

  // =========================================================
  // GROUP MODAL (Create or Rename/Edit Group)
  // =========================================================
  const renderGroupModal = () => {
    if (!groupModalOpen) return null;
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingGroup ? 'Modifier le groupe' : 'Nouveau groupe'}
        className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <form
          onSubmit={handleGroupModalSubmit}
          className="w-full max-w-lg rounded-3xl p-5 sm:p-7 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_8px_0_#09091a] space-y-5 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-amber-500" />
              <span>
                {editingGroup ? 'Modifier le groupe' : 'Nouveau groupe'}
              </span>
            </h2>
            <button
              type="button"
              onClick={() => setGroupModalOpen(false)}
              aria-label="Fermer"
              className="w-9 h-9 rounded-xl bg-white dark:bg-[#191D4D] border-2 border-slate-950 dark:border-[#3D449E] flex items-center justify-center text-slate-900 dark:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="grp-name"
              className="block text-sm font-extrabold text-slate-900 dark:text-white"
            >
              Nom du groupe
            </label>
            <input
              id="grp-name"
              type="text"
              required
              maxLength={60}
              value={groupFormName}
              onChange={(e) => setGroupFormName(e.target.value)}
              placeholder="Ex : Vocabulaire anglais"
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-[#3A4096] focus:border-amber-500 text-base font-medium text-slate-950 dark:text-white focus:outline-none"
            />
            {!editingGroup && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {GROUP_NAME_SUGGESTIONS.map((sugg) => (
                  <button
                    key={sugg}
                    type="button"
                    onClick={() => setGroupFormName(sugg)}
                    className="px-2.5 py-1 rounded-xl text-xs font-bold bg-white dark:bg-[#191D4D] text-slate-700 dark:text-slate-200 border border-slate-950/20 dark:border-[#3A4096] hover:border-amber-400 cursor-pointer"
                  >
                    {sugg}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Color picker */}
          <div className="space-y-2">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
              Couleur du groupe
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {GROUP_COLOR_THEMES.map((theme) => {
                const active = groupFormColor === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    title={theme.label}
                    aria-label={theme.label}
                    onClick={() => setGroupFormColor(theme.id)}
                    className={`h-10 rounded-xl ${theme.swatchClass} border-2 flex items-center justify-center cursor-pointer transition-transform ${
                      active
                        ? 'border-slate-950 dark:border-white scale-105 ring-2 ring-amber-400'
                        : 'border-slate-950/35 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {active && <Check className="w-4 h-4 text-slate-950 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon picker */}
          <div className="space-y-2">
            <p className="text-sm font-extrabold text-slate-900 dark:text-white">
              Icône
            </p>
            <div className="grid grid-cols-5 gap-2">
              {GROUP_ICON_OPTIONS.map((opt) => {
                const active = groupFormIcon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.label}
                    onClick={() => setGroupFormIcon(opt.id)}
                    className={`p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-slate-950 shadow-[0_2px_0_#09091a]'
                        : 'bg-white dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-200 border-slate-950/20 dark:border-[#3A4096]'
                    }`}
                  >
                    {renderGroupIcon(opt.id, 'w-5 h-5')}
                    <span className="truncate max-w-full">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setGroupModalOpen(false)}
              className="flex-1 py-3 px-4 rounded-2xl bg-white dark:bg-[#191D4D] text-slate-900 dark:text-white font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="pop-btn flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{editingGroup ? 'Enregistrer' : 'Créer le groupe'}</span>
            </button>
          </div>
        </form>
      </div>
    );
  };

  const renderShareModal = () => {
    if (!shareModalTarget) return null;
    const { group, cards } = shareModalTarget;
    const alreadySentTo = new Set(
      sentSharedGroups
        .filter((s) => s.groupName === group.name && s.status !== 'refused')
        .map((s) => s.recipientUid)
    );

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Partager ${group.name}`}
        className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div className="w-full max-w-md rounded-3xl p-5 sm:p-6 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_8px_0_#09091a] space-y-4 max-h-[88vh] overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              <Share2 className="w-5 h-5 text-amber-500" />
              <span>Partager « {group.name} »</span>
            </h2>
            <button
              type="button"
              onClick={() => {
                setShareModalTarget(null);
                setShareFeedback(null);
              }}
              aria-label="Fermer"
              className="w-9 h-9 rounded-xl bg-white dark:bg-[#191D4D] border-2 border-slate-950 dark:border-[#3D449E] flex items-center justify-center text-slate-900 dark:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 rounded-2xl bg-[#EFE2BC] dark:bg-[#181C4C] border border-slate-950/20 dark:border-[#363C90] flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p>
              Tes groupes restent <strong>privés par défaut</strong>. Ton ami reçoit une{' '}
              <strong>copie indépendante</strong> ({cards.length} carte
              {cards.length > 1 ? 's' : ''}) : ses modifications ne touchent jamais ton groupe.
            </p>
          </div>

          {shareFeedback && (
            <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-950/50 border border-emerald-500 text-xs font-extrabold text-emerald-900 dark:text-emerald-200">
              {shareFeedback}
            </div>
          )}

          {!isCloudSignedIn ? (
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#343982] space-y-3 text-center">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Connecte-toi avec un compte pour envoyer ce groupe à tes amis acceptés.
              </p>
              {onOpenConnectPrompt && (
                <button
                  type="button"
                  onClick={() => {
                    setShareModalTarget(null);
                    onOpenConnectPrompt();
                  }}
                  className="pop-btn px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs border-2 border-slate-950 cursor-pointer"
                >
                  Connexion / Compte
                </button>
              )}
            </div>
          ) : acceptedCloudFriends.length === 0 ? (
            <p className="text-xs text-slate-600 dark:text-slate-300 p-4 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-200 dark:border-[#2C3174] text-center">
              Tu n’as pas encore d’ami accepté dans l’onglet Amis. Seuls les amis acceptés peuvent recevoir un groupe.
            </p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Choisir un ami accepté ({acceptedCloudFriends.length})
              </p>
              {acceptedCloudFriends.map((friend) => {
                const isSending = shareBusyUid === friend.uid;
                const sent = alreadySentTo.has(friend.uid);
                return (
                  <div
                    key={friend.uid}
                    className="p-3 rounded-2xl bg-white dark:bg-[#0D0F2B] border-2 border-slate-950/20 dark:border-[#32377A] flex items-center justify-between gap-2"
                  >
                    <span className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                      {friend.name}
                    </span>
                    <button
                      type="button"
                      disabled={isSending || cards.length === 0 || !onShareGroupWithFriend}
                      onClick={async () => {
                        if (!onShareGroupWithFriend) return;
                        setShareBusyUid(friend.uid);
                        setShareFeedback(null);
                        try {
                          await onShareGroupWithFriend(
                            group,
                            cards,
                            friend.uid,
                            friend.name
                          );
                          setShareFeedback(
                            `Groupe envoyé à ${friend.name} !`
                          );
                        } catch (err) {
                          setShareFeedback(
                            err instanceof Error
                              ? err.message
                              : 'Impossible d’envoyer ce groupe.'
                          );
                        } finally {
                          setShareBusyUid(null);
                        }
                      }}
                      className="pop-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-xs border-2 border-slate-950 cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {isSending ? 'Envoi...' : sent ? 'Renvoyer' : 'Envoyer'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  // =========================================================
  // 1. HOME VIEW — "Nouveau groupe", "Nouvelle Flashcard", search/sort, colorful group cards
  // =========================================================
  if (view === 'home') {
    const hasSavedSession =
      Boolean(state.flashcardSession) &&
      state.flashcardSession!.currentIndex > 0 &&
      state.flashcardSession!.currentIndex <
        (state.flashcardSession!.deckOrderIds.length || 1);

    const srsSourceIds =
      state.customFlashcards.length > 0
        ? state.customFlashcards.map((c) => c.id)
        : localCardsPool.slice(0, 20).map((c) => c.id);
    const srsCounts = countDueCards(
      srsSourceIds,
      state.srsCards,
      state.reviewFlashcardIds
    );
    const pendingIncomingShares = incomingSharedGroups.filter(
      (s) => s.status === 'pending'
    );

    const sortOptions: GalaxySelectOption[] = [
      { value: 'recent', label: 'Plus récents' },
      { value: 'alpha', label: 'Nom A → Z' },
      { value: 'count', label: 'Nombre de cartes' },
      { value: 'mastery', label: '% maîtrisées' },
    ];

    return (
      <div className="max-w-5xl mx-auto space-y-6 pb-10">
        {/* Header + Two Prominent Main Buttons */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              Répétition espacée sans pénalité & groupes privés
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              Flashcards
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openCreateGroupModal}
              className="pop-btn inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#FFF8E7] hover:bg-[#FEF0CB] dark:bg-[#171A4A] dark:hover:bg-[#1E225D] text-slate-950 dark:text-white font-extrabold text-sm sm:text-base border-2 border-slate-950 dark:border-amber-400 shadow-[0_4px_0_#09091a] cursor-pointer"
            >
              <FolderPlus className="w-5 h-5 text-amber-500" />
              <span>Nouveau groupe</span>
            </button>

            <button
              type="button"
              onClick={() => openCreateForm(undefined, 'home')}
              className="pop-btn inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base border-2 border-slate-950 shadow-[0_4px_0_#09091a] cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.8]" />
              <span>Nouvelle Flashcard</span>
            </button>
          </div>
        </div>

        {/* Spaced Repetition Daily Summary Card (Zero Penalty) */}
        <div className="rounded-3xl p-4 sm:p-5 bg-[#FFF8E7] dark:bg-[#141740] border-2 border-slate-950 dark:border-amber-400 shadow-[0_5px_0_#09091a] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-400 border-2 border-slate-950 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6 text-slate-950" />
            </div>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
                  {srsCounts.dueToday > 0
                    ? `${srsCounts.dueToday} carte${srsCounts.dueToday > 1 ? 's' : ''} à réviser aujourd’hui`
                    : 'Toutes tes cartes du jour sont révisées !'}
                </h2>
                {srsCounts.difficult > 0 && (
                  <span className="px-2 py-0.5 rounded-lg text-[11px] font-extrabold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                    {srsCounts.difficult} difficile{srsCounts.difficult > 1 ? 's' : ''} prioritaire{srsCounts.difficult > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Les cartes difficiles reviennent souvent ; les maîtrisées s’espacent ({srsCounts.masteredSpaced} espacée{srsCounts.masteredSpaced > 1 ? 's' : ''}). Aucune pénalité si tu t’absentes !
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={reviseDueCardsToday}
            className="pop-btn inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer shrink-0"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>
              {srsCounts.dueToday > 0 ? 'Réviser aujourd’hui' : 'Réviser librement'}
            </span>
          </button>
        </div>

        {/* Pending Shared Flashcard Groups from Accepted Friends */}
        {pendingIncomingShares.length > 0 && (
          <section className="rounded-3xl p-4 sm:p-5 bg-violet-50 dark:bg-[#191D4D] border-2 border-slate-950 dark:border-violet-400 shadow-[0_4px_0_#09091a] space-y-3">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-violet-600 dark:text-violet-300" />
              <span>
                Groupes partagés par tes amis ({pendingIncomingShares.length})
              </span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pendingIncomingShares.map((share) => {
                const isBusy = respondingShareId === share.id;
                return (
                  <div
                    key={share.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#0D0F2B] border-2 border-slate-950/30 dark:border-[#3D449E] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-extrabold text-violet-600 dark:text-violet-300">
                        Envoyé par {share.senderName} · {share.cards.length} carte
                        {share.cards.length > 1 ? 's' : ''}
                      </p>
                      <p className="text-base font-extrabold text-slate-950 dark:text-white">
                        {share.groupName}
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Accepte pour copier ce groupe dans ta collection personnelle (modifiable séparément).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy || !onRespondSharedGroup}
                        onClick={async () => {
                          if (!onRespondSharedGroup) return;
                          setRespondingShareId(share.id);
                          try {
                            await onRespondSharedGroup(share, 'accept');
                          } finally {
                            setRespondingShareId(null);
                          }
                        }}
                        className="pop-btn flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs border-2 border-slate-950 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accepter & copier</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || !onRespondSharedGroup}
                        onClick={async () => {
                          if (!onRespondSharedGroup) return;
                          setRespondingShareId(share.id);
                          try {
                            await onRespondSharedGroup(share, 'refuse');
                          } finally {
                            setRespondingShareId(null);
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold text-xs border border-rose-300 dark:border-rose-800 cursor-pointer"
                      >
                        Refuser
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Resume interrupted session */}
        {hasSavedSession && state.flashcardSession && (
          <div className="rounded-2xl p-4 bg-[#FFF8E7] dark:bg-[#141740] border-2 border-slate-950 dark:border-amber-400 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-[0_4px_0_#09091a]">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
              <p className="text-sm sm:text-base font-extrabold text-slate-950 dark:text-white">
                Reprendre ta dernière révision ({state.flashcardSession.currentIndex + 1}/
                {state.flashcardSession.deckOrderIds.length})
              </p>
            </div>
            <button
              type="button"
              onClick={handleResumeLastSession}
              className="pop-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Reprendre</span>
            </button>
          </div>
        )}

        {/* Quick Curriculum & Bank Study Launcher Banner */}
        <div className="rounded-3xl p-4 sm:p-5 bg-[#EFE2BC] dark:bg-[#151845] border-2 border-slate-950 dark:border-[#3D449E] shadow-[0_4px_0_#09091a] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-slate-950 flex items-center justify-center shrink-0">
              <Layers className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
                Réviser les chapitres du programme (6e → Terminale)
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                Choisis ton niveau, ta matière et un chapitre pour t’entraîner immédiatement.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setView('setup')}
            className="pop-btn inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer shrink-0"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Réviser le programme</span>
          </button>
        </div>

        {/* Search & Sort Groups */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-slate-950 dark:text-white">
              Mes groupes de Flashcards ({state.flashcardGroups.length})
            </h2>

            {state.flashcardGroups.length > 0 && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-60">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={groupSearch}
                    onChange={(e) => setGroupSearch(e.target.value)}
                    placeholder="Rechercher un groupe..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#3A4096] text-sm font-semibold text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="sm:w-48">
                  <GalaxySelect
                    ariaLabel="Trier les groupes"
                    value={groupSort}
                    onChange={(val) => setGroupSort(val as GroupSortMode)}
                    options={sortOptions}
                    searchable={false}
                    compact
                  />
                </div>
              </div>
            )}
          </div>

          {/* Groups Grid */}
          {state.flashcardGroups.length === 0 ? (
            <div className="rounded-3xl p-8 sm:p-12 text-center bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_6px_0_#09091a] space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-amber-400 border-2 border-slate-950 flex items-center justify-center mx-auto shadow-[0_3px_0_#09091a]">
                <FolderOpen className="w-8 h-8 text-slate-950" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <p className="text-xl font-extrabold text-slate-950 dark:text-white">
                  Crée ton premier groupe de Flashcards
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Exemples : Vocabulaire anglais, Formules de maths, Contrôle de vendredi, Définitions de géographie.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={openCreateGroupModal}
                  className="pop-btn inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>Nouveau groupe</span>
                </button>
                <button
                  type="button"
                  onClick={onGoToCourses}
                  className="pop-btn inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-[#191D4D] text-slate-950 dark:text-white font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Importer depuis Mes cours</span>
                </button>
              </div>
            </div>
          ) : enrichedGroups.length === 0 ? (
            <div className="rounded-2xl p-6 text-center bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950/30 dark:border-[#343982] text-sm font-semibold text-slate-600 dark:text-slate-300">
              Aucun groupe ne correspond à « {groupSearch} ».
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {enrichedGroups.map(({ group, cards, masteryPercent }) => {
                const theme = getGroupColorTheme(group.colorId);
                const isMenuOpen = openMenuGroupId === group.id;
                const isConfirmDelete = confirmDeleteGroupId === group.id;

                return (
                  <div
                    key={group.id}
                    className={`relative rounded-3xl p-5 border-2 shadow-[0_5px_0_#09091a] flex flex-col justify-between gap-4 transition-transform ${theme.cardBgClass}`}
                  >
                    {/* Header: Icon + Name + Modification Menu */}
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedGroupId(group.id);
                          setCardSearchInGroup('');
                          setMovingCardId(null);
                          setView('group-detail');
                        }}
                        className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <span
                          className={`w-12 h-12 rounded-2xl border-2 border-slate-950 flex items-center justify-center shrink-0 shadow-[0_2px_0_#09091a] group-hover:scale-105 transition-transform ${theme.iconBgClass}`}
                        >
                          {renderGroupIcon(group.iconId, 'w-6 h-6')}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-lg font-extrabold text-slate-950 dark:text-white truncate group-hover:underline">
                            {group.name}
                          </h3>
                          <p className="text-xs font-extrabold font-mono-num text-slate-700 dark:text-slate-300">
                            {cards.length} flashcard{cards.length > 1 ? 's' : ''}
                          </p>
                        </div>
                      </button>

                      {/* Edit Menu Button */}
                      <div
                        className="relative shrink-0"
                        ref={isMenuOpen ? menuContainerRef : undefined}
                      >
                        <button
                          type="button"
                          aria-label={`Options pour ${group.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuGroupId(isMenuOpen ? null : group.id);
                            setConfirmDeleteGroupId(null);
                          }}
                          className="w-9 h-9 rounded-xl bg-white/85 dark:bg-[#0D0F2B]/80 border-2 border-slate-950/30 dark:border-[#3D449E] flex items-center justify-center text-slate-900 dark:text-white hover:border-slate-950 cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 mt-1.5 w-48 rounded-2xl bg-[#FFFDF5] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_6px_0_#09091a] py-1.5 z-30">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuGroupId(null);
                                setSelectedGroupId(group.id);
                                setView('group-detail');
                              }}
                              className="w-full px-3.5 py-2 text-left text-xs font-bold text-slate-900 dark:text-white hover:bg-amber-400/30 flex items-center gap-2 cursor-pointer"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                              <span>Ouvrir et gérer</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditGroupModal(group)}
                              className="w-full px-3.5 py-2 text-left text-xs font-bold text-slate-900 dark:text-white hover:bg-amber-400/30 flex items-center gap-2 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Renommer / Modifier</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuGroupId(null);
                                setShareFeedback(null);
                                setShareModalTarget({ group, cards });
                              }}
                              className="w-full px-3.5 py-2 text-left text-xs font-bold text-indigo-700 dark:text-amber-300 hover:bg-amber-400/30 flex items-center gap-2 cursor-pointer"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>Partager à un ami</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuGroupId(null);
                                setConfirmDeleteGroupId(group.id);
                              }}
                              className="w-full px-3.5 py-2 text-left text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Supprimer</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Mastery % & Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-extrabold">
                        <span className="text-slate-700 dark:text-slate-300">
                          Cartes maîtrisées
                        </span>
                        <span className="font-mono-num text-slate-950 dark:text-amber-300">
                          {masteryPercent}%
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-white/80 dark:bg-[#0D0F2B] border border-slate-950/25 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${theme.progressClass}`}
                          style={{ width: `${masteryPercent}%` }}
                        />
                      </div>
                    </div>

                    {/* Delete Confirm OR Action Buttons */}
                    {isConfirmDelete ? (
                      <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-500 space-y-2">
                        <p className="text-xs font-extrabold text-rose-800 dark:text-rose-200">
                          Supprimer « {group.name} » et ses {cards.length} carte
                          {cards.length > 1 ? 's' : ''} ?
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteGroupId(null)}
                            className="flex-1 py-1.5 px-2.5 rounded-xl bg-white dark:bg-[#191D4D] text-slate-900 dark:text-white text-xs font-bold border border-slate-950/30 cursor-pointer"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteFlashcardGroup(group.id);
                              setConfirmDeleteGroupId(null);
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded-xl bg-rose-500 text-white text-xs font-extrabold border border-slate-950 cursor-pointer"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={cards.length === 0}
                          onClick={() => reviseGroup(group, cards, false, 'home')}
                          className={`pop-btn flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] ${
                            cards.length > 0
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                              : 'bg-slate-200 dark:bg-[#1A1E50] text-slate-500 dark:text-slate-400 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Réviser</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openCreateForm(group.id, 'home')}
                          title="Ajouter une carte dans ce groupe"
                          className="pop-btn px-3 py-2.5 rounded-xl bg-white/90 dark:bg-[#0D0F2B] hover:bg-white text-slate-950 dark:text-white font-bold text-xs border-2 border-slate-950 dark:border-[#3D449E] cursor-pointer inline-flex items-center gap-1"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Carte</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {renderGroupModal()}
        {renderShareModal()}
      </div>
    );
  }

  // =========================================================
  // 2. GROUP DETAIL VIEW — Revise, Add, Edit, Move, Shuffle, Delete cards inside a group
  // =========================================================
  if (view === 'group-detail') {
    if (!selectedGroupEntry) {
      return (
        <div className="max-w-2xl mx-auto py-10 text-center space-y-4">
          <p className="text-lg font-extrabold text-slate-950 dark:text-white">
            Groupe introuvable
          </p>
          <button
            type="button"
            onClick={() => setView('home')}
            className="pop-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour aux groupes</span>
          </button>
        </div>
      );
    }

    const { group, cards, masteredCount, masteryPercent } = selectedGroupEntry;
    const theme = getGroupColorTheme(group.colorId);
    const otherGroups = state.flashcardGroups.filter((g) => g.id !== group.id);
    const q = cardSearchInGroup.trim().toLowerCase();
    const visibleCards = q
      ? cards.filter(
          (c) =>
            c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q)
        )
      : cards;

    return (
      <div className="max-w-4xl mx-auto space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setView('home')}
            className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#161945] text-slate-950 dark:text-white font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] shadow-[0_2px_0_#09091a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Mes groupes</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShareFeedback(null);
                setShareModalTarget({ group, cards });
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-sm border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Partager</span>
            </button>

            <button
              type="button"
              onClick={() => openEditGroupModal(group)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EFE2BC] dark:bg-[#191D4D] text-slate-950 dark:text-amber-300 font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Modifier le groupe</span>
            </button>
          </div>
        </div>

        {/* Group Banner Card */}
        <div
          className={`rounded-3xl p-5 sm:p-7 border-2 shadow-[0_6px_0_#09091a] space-y-5 ${theme.cardBgClass}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <span
                className={`w-14 h-14 rounded-2xl border-2 border-slate-950 flex items-center justify-center shrink-0 shadow-[0_3px_0_#09091a] ${theme.iconBgClass}`}
              >
                {renderGroupIcon(group.iconId, 'w-7 h-7')}
              </span>
              <div className="min-w-0 space-y-0.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white truncate">
                  {group.name}
                </h1>
                <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 font-mono-num">
                  {cards.length} flashcard{cards.length > 1 ? 's' : ''} · {masteredCount}{' '}
                  maîtrisée{masteredCount > 1 ? 's' : ''} ({masteryPercent}%)
                </p>
                {group.sharedFromName && (
                  <p className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                    Copie perso partagée par {group.sharedFromName} (indépendante)
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={cards.length === 0}
                onClick={() => reviseGroup(group, cards, false, 'group-detail')}
                className={`pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] ${
                  cards.length > 0
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                    : 'bg-slate-200 text-slate-500 opacity-60 cursor-not-allowed'
                }`}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Réviser</span>
              </button>

              <button
                type="button"
                disabled={cards.length <= 1}
                onClick={() => reviseGroup(group, cards, true, 'group-detail')}
                className={`pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm border-2 border-slate-950 ${
                  cards.length > 1
                    ? 'bg-white dark:bg-[#0D0F2B] text-slate-950 dark:text-white cursor-pointer'
                    : 'bg-slate-200/70 dark:bg-[#141740] text-slate-400 opacity-60 cursor-not-allowed'
                }`}
              >
                <Shuffle className="w-4 h-4" />
                <span>Mélanger</span>
              </button>

              {onLaunchSharedDeckCoop && cards.length >= 2 && (
                <button
                  type="button"
                  onClick={() => onLaunchSharedDeckCoop(group, cards)}
                  className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Réviser ensemble</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openCreateForm(group.id, 'group-detail')}
                className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.8]" />
                <span>Ajouter une carte</span>
              </button>
            </div>
          </div>

          <div className="h-3 rounded-full bg-white/80 dark:bg-[#0D0F2B] border border-slate-950/25 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${theme.progressClass}`}
              style={{ width: `${masteryPercent}%` }}
            />
          </div>
        </div>

        {/* Search cards if more than 3 */}
        {cards.length > 3 && (
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={cardSearchInGroup}
              onChange={(e) => setCardSearchInGroup(e.target.value)}
              placeholder="Filtrer les flashcards de ce groupe..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950/30 dark:border-[#3A4096] text-sm font-semibold text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        )}

        {/* Cards List */}
        {cards.length === 0 ? (
          <div className="rounded-3xl p-8 text-center bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_5px_0_#09091a] space-y-4">
            <p className="text-lg font-extrabold text-slate-950 dark:text-white">
              Ce groupe ne contient pas encore de flashcard
            </p>
            <button
              type="button"
              onClick={() => openCreateForm(group.id, 'group-detail')}
              className="pop-btn inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter la première flashcard</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleCards.map((card) => {
              const isMastered = masteredSet.has(card.id);
              const isMoving = movingCardId === card.id;

              return (
                <div
                  key={card.id}
                  className="rounded-2xl p-4 sm:p-5 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#343982] shadow-[0_3px_0_#09091a] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold border ${
                            isMastered
                              ? 'bg-emerald-400 text-slate-950 border-slate-950'
                              : 'bg-[#EFE2BC] dark:bg-[#1D2156] text-slate-800 dark:text-amber-300 border-slate-950/20'
                          }`}
                        >
                          {isMastered ? 'Maîtrisée ✓' : 'À revoir'}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-white/80 dark:bg-[#0D0F2B] text-slate-600 dark:text-slate-300 border border-slate-950/15 dark:border-[#343982]">
                          {formatNextReviewLabel(state.srsCards[card.id])}
                        </span>
                      </div>
                      <p className="text-base font-extrabold text-slate-950 dark:text-white">
                        {card.front}
                      </p>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {card.back}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditCardForm(card, 'group-detail')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#191D4D] text-slate-950 dark:text-white text-xs font-bold border border-slate-950/30 dark:border-[#3D449E] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Modifier</span>
                      </button>

                      {otherGroups.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setMovingCardId(isMoving ? null : card.id)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFE2BC] dark:bg-[#1B1F54] text-slate-950 dark:text-amber-300 text-xs font-bold border border-slate-950/30 cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Déplacer</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteCustomFlashcard(card.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-300 dark:border-rose-800 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Supprimer</span>
                      </button>
                    </div>
                  </div>

                  {/* Move card destination picker */}
                  {isMoving && otherGroups.length > 0 && (
                    <div className="pt-3 border-t border-slate-950/15 dark:border-[#2C3174] flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 shrink-0">
                        Déplacer vers :
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {otherGroups.map((dest) => {
                          const destTheme = getGroupColorTheme(dest.colorId);
                          return (
                            <button
                              key={dest.id}
                              type="button"
                              onClick={() => {
                                onMoveCustomFlashcard(card.id, dest.id);
                                setMovingCardId(null);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 border-slate-950 cursor-pointer hover:scale-[1.02] transition-transform ${destTheme.badgeBgClass}`}
                            >
                              {renderGroupIcon(dest.iconId, 'w-3.5 h-3.5')}
                              <span>{dest.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {renderGroupModal()}
        {renderShareModal()}
      </div>
    );
  }

  // =========================================================
  // 3. SETUP VIEW — Curriculum & 200k Bank Study Launcher
  // =========================================================
  if (view === 'setup') {
    return (
      <div className="max-w-2xl mx-auto space-y-5 pb-10">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setView('home')}
            className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#161945] text-slate-950 dark:text-white font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] shadow-[0_2px_0_#09091a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour</span>
          </button>
        </div>

        <div className="rounded-3xl p-5 sm:p-8 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_6px_0_#09091a] space-y-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white text-center">
            Préparer ma révision
          </h1>

          <GalaxySelect
            label="1. Choisis ton niveau"
            value={setupGrade}
            onChange={(val) => {
              setSetupGrade(val as GradeLevel | 'all');
              setSetupChapter('all');
            }}
            options={gradeOptions}
            searchable={false}
          />

          <GalaxySelect
            label="2. Choisis ta matière"
            value={setupSubject}
            onChange={(val) => {
              setSetupSubject(val as SubjectId | 'all');
              setSetupChapter('all');
            }}
            options={subjectOptions}
            searchPlaceholder="Chercher une matière..."
          />

          <GalaxySelect
            label="3. Choisis ton chapitre ou groupe"
            value={setupChapter}
            onChange={(val) => setSetupChapter(val)}
            options={chapterOptions}
            searchPlaceholder="Chercher un chapitre..."
          />

          <div className="space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              4. Nombre de cartes
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CARD_COUNT_OPTIONS.map((count) => {
                const active = setupCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setSetupCount(count)}
                    className={`pop-btn py-3.5 px-3 rounded-2xl text-base font-extrabold font-mono-num border-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-slate-950 shadow-[0_3px_0_#09091a]'
                        : 'bg-white dark:bg-[#191D4D] text-slate-900 dark:text-white border-slate-950/30 dark:border-[#3A4096] hover:border-amber-400'
                    }`}
                  >
                    {count} cartes
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void startStudyDeck({
                grade: setupGrade,
                subject: setupSubject,
                chapter: setupChapter,
                count: setupCount,
                backTo: 'setup',
              })
            }
            className="pop-btn w-full inline-flex items-center justify-center gap-3 py-4 px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-lg sm:text-xl border-2 border-slate-950 shadow-[0_5px_0_#09091a] cursor-pointer"
          >
            <Play className="w-6 h-6 fill-slate-950" />
            <span>Commencer</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================
  // 4. CREATE / EDIT VIEW — ONLY Question, Réponse, Groupe (+ inline new group creator)
  // =========================================================
  if (view === 'create') {
    return (
      <div className="max-w-2xl mx-auto space-y-5 pb-10">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingCard(null);
              setView(returnView);
            }}
            className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#161945] text-slate-950 dark:text-white font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] shadow-[0_2px_0_#09091a] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour</span>
          </button>
        </div>

        <form
          onSubmit={handleSaveCard}
          className="rounded-3xl p-5 sm:p-8 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_6px_0_#09091a] space-y-5"
        >
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white text-center">
            {editingCard ? 'Modifier la flashcard' : 'Nouvelle flashcard'}
          </h1>

          {saveFeedback && (
            <div className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 border-2 border-emerald-500 text-sm font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center justify-center gap-2 text-center">
              <Check className="w-5 h-5 shrink-0" />
              <span>{saveFeedback}</span>
            </div>
          )}

          {formError && (
            <div className="p-3 rounded-2xl bg-rose-100 dark:bg-rose-950/50 border-2 border-rose-500 text-xs font-extrabold text-rose-800 dark:text-rose-200 text-center">
              {formError}
            </div>
          )}

          {/* 1. Question */}
          <div className="space-y-1.5">
            <label
              htmlFor="fc-question"
              className="block text-sm font-extrabold text-slate-900 dark:text-white"
            >
              Question
            </label>
            <textarea
              id="fc-question"
              rows={3}
              required
              value={formQuestion}
              onChange={(e) => setFormQuestion(e.target.value)}
              placeholder="Ex : Quelle est la formule de l’aire d’un disque ?"
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-[#3A4096] focus:border-amber-500 dark:focus:border-amber-400 text-base font-medium text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* 2. Réponse */}
          <div className="space-y-1.5">
            <label
              htmlFor="fc-answer"
              className="block text-sm font-extrabold text-slate-900 dark:text-white"
            >
              Réponse
            </label>
            <textarea
              id="fc-answer"
              rows={3}
              required
              value={formAnswer}
              onChange={(e) => setFormAnswer(e.target.value)}
              placeholder="Ex : A = π × r²"
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-[#3A4096] focus:border-amber-500 dark:focus:border-amber-400 text-base font-medium text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* 3. Groupe (+ inline group creation) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                Groupe
              </span>
              <button
                type="button"
                onClick={() => setInlineNewGroupOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#EFE2BC] dark:bg-[#191D4D] text-slate-950 dark:text-amber-300 text-xs font-extrabold border border-slate-950/30 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>
                  {inlineNewGroupOpen
                    ? 'Fermer'
                    : '+ Créer un nouveau groupe'}
                </span>
              </button>
            </div>

            {groupSelectOptions.length > 0 && (
              <GalaxySelect
                ariaLabel="Choisir le groupe"
                value={formGroupId}
                onChange={(val) => {
                  setFormGroupId(val);
                  setFormError(null);
                }}
                options={groupSelectOptions}
                placeholder="Choisis un groupe..."
                searchable={groupSelectOptions.length > 5}
                searchPlaceholder="Rechercher un groupe..."
              />
            )}

            {inlineNewGroupOpen && (
              <div className="rounded-2xl p-4 bg-white dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-amber-400 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                  Créer un nouveau groupe directement ici
                </p>
                <input
                  type="text"
                  maxLength={60}
                  value={inlineGroupName}
                  onChange={(e) => setInlineGroupName(e.target.value)}
                  placeholder="Nom du groupe (ex : Contrôle de vendredi)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950/30 dark:border-[#3A4096] text-sm font-semibold text-slate-950 dark:text-white focus:outline-none focus:border-amber-500"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  {GROUP_COLOR_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      title={t.label}
                      onClick={() => setInlineGroupColor(t.id)}
                      className={`w-7 h-7 rounded-lg ${t.swatchClass} border-2 cursor-pointer flex items-center justify-center ${
                        inlineGroupColor === t.id
                          ? 'border-slate-950 dark:border-white scale-110'
                          : 'border-slate-950/25 opacity-75'
                      }`}
                    >
                      {inlineGroupColor === t.id && (
                        <Check className="w-3.5 h-3.5 text-slate-950 stroke-[3]" />
                      )}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {GROUP_ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.label}
                      onClick={() => setInlineGroupIcon(opt.id)}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                        inlineGroupIcon === opt.id
                          ? 'bg-amber-400 text-slate-950 border-slate-950'
                          : 'bg-slate-50 dark:bg-[#171A4A] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#3A4096]'
                      }`}
                    >
                      {renderGroupIcon(opt.id, 'w-4 h-4')}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={!inlineGroupName.trim()}
                  onClick={handleInlineGroupCreate}
                  className="pop-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold border-2 border-slate-950 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Créer et sélectionner ce groupe</span>
                </button>
              </div>
            )}
          </div>

          {/* Save Button */}
          <button
            type="submit"
            className="pop-btn w-full inline-flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-lg border-2 border-slate-950 shadow-[0_5px_0_#09091a] cursor-pointer"
          >
            <Save className="w-5 h-5" />
            <span>Enregistrer la carte</span>
          </button>
        </form>
      </div>
    );
  }

  // =========================================================
  // 5. STUDY VIEW — Big centered flip card, "Afficher la réponse", "À revoir" & "Je connais", 4/20 counter
  // =========================================================
  const progressRatio =
    activeDeck.length > 0
      ? Math.round(
          ((deckIndex + (sessionFinished ? 1 : 0)) / activeDeck.length) * 100
        )
      : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-10">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setView(returnView)}
          className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#161945] text-slate-950 dark:text-white font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] shadow-[0_2px_0_#09091a] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour</span>
        </button>

        {!loadingDeck && activeDeck.length > 0 && !sessionFinished && (
          <div className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 border-2 border-slate-950 shadow-[0_2px_0_#09091a] font-mono-num font-extrabold text-base sm:text-lg">
            {deckIndex + 1}/{activeDeck.length}
          </div>
        )}

        {!loadingDeck && activeDeck.length > 1 && !sessionFinished ? (
          <button
            type="button"
            onClick={handleShuffleStudyDeck}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FFF8E7] dark:bg-[#161945] text-slate-950 dark:text-white font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            <span className="hidden sm:inline">Mélanger</span>
          </button>
        ) : (
          <div className="w-10" />
        )}
      </div>

      {!loadingDeck && activeDeck.length > 0 && (
        <div className="h-3 rounded-full bg-slate-200 dark:bg-[#1B1F52] border border-slate-950/20 overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{ width: `${sessionFinished ? 100 : progressRatio}%` }}
          />
        </div>
      )}

      {loadingDeck ? (
        <div className="rounded-3xl p-12 text-center bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_6px_0_#09091a] space-y-3">
          <Sparkles className="w-10 h-10 text-amber-500 mx-auto animate-pulse" />
          <p className="text-lg font-extrabold text-slate-950 dark:text-white">
            Préparation de tes cartes...
          </p>
        </div>
      ) : activeDeck.length === 0 ? (
        <div className="rounded-3xl p-8 sm:p-10 text-center bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_6px_0_#09091a] space-y-4">
          <p className="text-xl font-extrabold text-slate-950 dark:text-white">
            Aucune carte trouvée pour ce choix
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Essaie un autre chapitre ou crée ta propre flashcard.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setView('setup')}
              className="pop-btn inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Changer mon choix</span>
            </button>
            <button
              type="button"
              onClick={() => openCreateForm(undefined, 'home')}
              className="pop-btn inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white dark:bg-[#191D4D] text-slate-950 dark:text-white font-bold text-sm border-2 border-slate-950 dark:border-[#3D449E] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle Flashcard</span>
            </button>
          </div>
        </div>
      ) : sessionFinished ? (
        <div className="rounded-3xl p-7 sm:p-10 text-center bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_6px_0_#09091a] space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-400 border-2 border-slate-950 flex items-center justify-center mx-auto shadow-[0_3px_0_#09091a]">
            <Sparkles className="w-8 h-8 text-slate-950" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
              Bravo, session terminée !
            </h2>
            <p className="text-lg font-extrabold font-mono-num text-emerald-700 dark:text-emerald-400">
              {sessionKnownCount} / {activeDeck.length} cartes connues
            </p>
            {sessionReviewIds.length > 0 && (
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                {sessionReviewIds.length} carte
                {sessionReviewIds.length > 1 ? 's' : ''} à revoir
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 max-w-sm mx-auto">
            {sessionReviewIds.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const reviewCards = activeDeck.filter((c) =>
                    sessionReviewIds.includes(c.id)
                  );
                  void startStudyDeck({
                    grade: setupGrade,
                    subject: setupSubject,
                    chapter: setupChapter,
                    count: reviewCards.length,
                    backTo: returnView,
                    exactCards: reviewCards,
                  });
                }}
                className="pop-btn inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base border-2 border-slate-950 shadow-[0_4px_0_#09091a] cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Revoir les {sessionReviewIds.length} cartes</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setDeckIndex(0);
                setFlipped(false);
                setSessionFinished(false);
                setSessionKnownCount(0);
                setSessionReviewIds([]);
              }}
              className="pop-btn inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-white dark:bg-[#191D4D] text-slate-950 dark:text-white font-extrabold text-base border-2 border-slate-950 dark:border-[#3D449E] cursor-pointer"
            >
              <Play className="w-5 h-5" />
              <span>Recommencer</span>
            </button>

            <button
              type="button"
              onClick={() => setView('home')}
              className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-2xl text-slate-700 dark:text-slate-300 font-bold text-sm hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Retour à l’accueil Flashcards</span>
            </button>
          </div>
        </div>
      ) : (
        currentCard && (
          <div className="space-y-5">
            <div className="perspective-1000">
              <div
                role="button"
                tabIndex={0}
                onClick={() => setFlipped((f) => !f)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setFlipped((f) => !f);
                  }
                }}
                aria-label="Retourner la flashcard"
                className="w-full min-h-[300px] sm:min-h-[350px] relative transform-style-3d transition-transform duration-500 ease-out cursor-pointer focus:outline-none"
                style={{
                  transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                <div className="backface-hidden w-full min-h-[300px] sm:min-h-[350px] rounded-3xl p-6 sm:p-10 bg-[#FFF8E7] dark:bg-[#141740] border-2 border-slate-950 dark:border-amber-400 shadow-[0_7px_0_#09091a] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-400/30 dark:bg-amber-400/20 border border-slate-950/20 dark:border-amber-400/40">
                      <PlanetIcon subjectId={currentCard.subjectId} size={22} />
                      <span className="text-xs font-extrabold text-slate-900 dark:text-amber-300">
                        {getSubjectById(currentCard.subjectId).name}
                      </span>
                    </div>

                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      {formatNextReviewLabel(state.srsCards[currentCard.id])}
                    </span>
                  </div>

                  <p className="text-xl sm:text-3xl font-extrabold text-slate-950 dark:text-white text-center leading-snug py-6 px-2">
                    {currentCard.front}
                  </p>

                  <p className="text-xs font-bold text-center text-slate-500 dark:text-slate-400 truncate">
                    {currentCard.collectionName}
                  </p>
                </div>

                <div className="backface-hidden rotate-y-180 absolute inset-0 w-full min-h-[300px] sm:min-h-[350px] rounded-3xl p-6 sm:p-10 bg-[#EFE2BC] dark:bg-[#1C2058] border-2 border-slate-950 dark:border-amber-400 shadow-[0_7px_0_#09091a] flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white/70 dark:bg-[#12153A] border border-slate-950/20 dark:border-amber-400/40">
                      <PlanetIcon subjectId={currentCard.subjectId} size={22} />
                      <span className="text-xs font-extrabold text-slate-900 dark:text-amber-300">
                        {getSubjectById(currentCard.subjectId).name}
                      </span>
                    </div>

                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-amber-300">
                      Réponse
                    </span>
                  </div>

                  <div className="text-center space-y-3 py-4 px-2">
                    <p className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white leading-snug">
                      {currentCard.backMain}
                    </p>
                    {currentCard.backDetail && (
                      <p className="text-sm sm:text-base font-medium text-slate-800 dark:text-slate-200 leading-relaxed max-w-lg mx-auto">
                        {currentCard.backDetail}
                      </p>
                    )}
                  </div>

                  <p className="text-xs font-bold text-center text-slate-700 dark:text-slate-300">
                    Tu connais cette réponse ?
                  </p>
                </div>
              </div>
            </div>

            {!flipped ? (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="pop-btn w-full inline-flex items-center justify-center gap-3 py-4 px-6 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-lg border-2 border-slate-950 shadow-[0_5px_0_#09091a] cursor-pointer"
              >
                <Eye className="w-6 h-6" />
                <span>Afficher la réponse</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => handleCardDecision(false)}
                  className="pop-btn inline-flex items-center justify-center gap-2.5 py-4 px-4 rounded-2xl bg-[#FFF8E7] hover:bg-rose-50 dark:bg-[#171A4A] dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-extrabold text-base sm:text-lg border-2 border-slate-950 dark:border-rose-400 shadow-[0_5px_0_#09091a] cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>À revoir</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCardDecision(true)}
                  className="pop-btn inline-flex items-center justify-center gap-2.5 py-4 px-4 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-base sm:text-lg border-2 border-slate-950 shadow-[0_5px_0_#09091a] cursor-pointer"
                >
                  <Check className="w-5 h-5 stroke-[2.8]" />
                  <span>Je connais</span>
                </button>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};
