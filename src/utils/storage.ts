import {
  AppState,
  CustomFlashcard,
  FlashcardGroup,
  FlashcardGroupColorId,
  FlashcardGroupIconId,
  GalaxyShopState,
  GalaxyStatePrefs,
  GradeLevel,
  NotificationPreferences,
  SubjectId,
} from '../types';
import {
  DEFAULT_PROFILE_CUSTOMIZATION,
  normalizeCustomization,
} from '../data/cosmetics';

const STORAGE_KEY = 'quizflash_galaxy_pop_v2';

export const GUEST_MAX_DEMO_QUESTIONS = 5;
export const GUEST_MAX_DEMO_FLASHCARDS = 4;

export const DEFAULT_SHOP_STATE: GalaxyShopState = {
  virtualPoints: 180,
  unlockedItemIds: [
    'rocket-classic',
    'sat-beacon',
    'galaxy-bg-midnight',
  ],
  equippedRocketId: 'rocket-classic',
  equippedSatelliteId: 'sat-beacon',
  equippedDecorIds: [],
  equippedGalaxyBgId: 'galaxy-bg-midnight',
  equippedPlanetSkins: {},
};

export const DEFAULT_GALAXY_PREFS: GalaxyStatePrefs = {
  customPlanetNames: {},
  planetFlags: {},
  lightweightGraphics: false,
  discoveredNodeIds: [],
  earnedTrophyIds: [],
  completedMissionIds: [],
  personalGoals: [
    {
      id: 'goal-quiz-3',
      title: 'Réaliser 3 quiz dans la semaine',
      targetCount: 3,
      currentCount: 0,
      kind: 'quizzes',
      completed: false,
    },
    {
      id: 'goal-fc-10',
      title: 'Maîtriser 10 flashcards',
      targetCount: 10,
      currentCount: 0,
      kind: 'flashcards',
      completed: false,
    },
  ],
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  allMuted: false,
  categories: {
    friendRequests: true,
    challenges: true,
    sharedGroups: true,
    plannerReminders: true,
    reportUpdates: true,
  },
  quietHoursEnabled: false,
  quietStart: '22:00',
  quietEnd: '07:00',
  keyboardPreference: 'quizflash',
  plannerReminderEnabled: true,
};

export const GRADE_LABELS: Record<GradeLevel, string> = {
  '6e': '6e',
  '5e': '5e',
  '4e': '4e',
  '3e': '3e',
  '2de': '2de',
  '1re': '1re',
  terminale: 'Terminale',
};

export const ALL_GRADES: GradeLevel[] = [
  '6e',
  '5e',
  '4e',
  '3e',
  '2de',
  '1re',
  'terminale',
];

export const DEFAULT_APP_STATE: AppState = {
  profile: {
    name: 'Explorateur',
    grade: '6e',
    isSignedIn: false,
    isMinorProtected: true,
    parentalConsentConfirmed: false,
    xp: 140,
    streakDays: 3,
    friendCode: 'QF-NOVA-601',
    enabledSubjects: [
      'maths',
      'francais',
      'histoire-geo',
      'svt',
      'anglais',
      'physique-chimie',
    ],
    customization: { ...DEFAULT_PROFILE_CUSTOMIZATION },
  },
  theme: 'dark',
  missionHistory: [
    {
      id: 'seed-math-1',
      subjectId: 'maths',
      subjectLabel: 'Mathématiques',
      chapterId: 'maths-fractions',
      chapterTitle: 'Tous les chapitres',
      scorePercent: 0,
      correctCount: 0,
      totalCount: 5,
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    },
    {
      id: 'seed-svt-1',
      subjectId: 'svt',
      subjectLabel: 'SVT',
      chapterId: 'svt-cellule',
      chapterTitle: 'Tous les chapitres',
      scorePercent: 40,
      correctCount: 2,
      totalCount: 5,
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    },
  ],
  wrongQuestions: [],
  recentChapterIds: [],
  masteredFlashcardIds: [],
  reviewFlashcardIds: [],
  srsCards: {},
  flashcardHistory: [],
  adaptiveDifficultyBySubject: {},
  flashcardGroups: [],
  customFlashcards: [],
  importedCourses: [],
  plannerTasks: [
    {
      id: 'plan-1',
      day: 'Aujourd’hui',
      subjectId: 'maths',
      title: 'Réviser Fractions & Décimaux',
      durationMin: 10,
      done: false,
      activityKind: 'quiz',
    },
    {
      id: 'plan-2',
      day: 'Demain',
      subjectId: 'svt',
      title: 'Flashcards La cellule',
      durationMin: 10,
      done: false,
      activityKind: 'flashcards',
    },
  ],
  plannerExams: [],
  plannerReminderEnabled: true,
  challenges: [
    {
      id: 'ch-1',
      code: 'GALAXY-742',
      mode: 'pote',
      challengerName: 'Invitation exemple',
      subjectId: 'svt',
      subjectSlug: 'svt',
      chapterTitle: 'La cellule et l’unité du vivant',
      targetScore: 80,
      status: 'pending',
    },
  ],
  friends: [],
  privateGroups: [],
  feedbackReports: [],
  shop: { ...DEFAULT_SHOP_STATE },
  galaxyPrefs: { ...DEFAULT_GALAXY_PREFS },
  keyboardPreference: 'quizflash',
  notificationPrefs: {
    ...DEFAULT_NOTIFICATION_PREFS,
    categories: { ...DEFAULT_NOTIFICATION_PREFS.categories },
  },
  readNotificationIds: [],
  hasSeenWelcomeTutorial: false,
  offlinePacks: [],
  pendingCloudSync: {
    dirty: false,
    pendingMissions: [],
  },
};

const SUBJECT_COLOR_FALLBACK: Record<SubjectId, FlashcardGroupColorId> = {
  maths: 'amber',
  francais: 'rose',
  'histoire-geo': 'orange',
  svt: 'emerald',
  anglais: 'sky',
  'physique-chimie': 'violet',
};

const SUBJECT_ICON_FALLBACK: Record<SubjectId, FlashcardGroupIconId> = {
  maths: 'calculator',
  francais: 'book',
  'histoire-geo': 'globe',
  svt: 'sparkles',
  anglais: 'languages',
  'physique-chimie': 'flask',
};

function migrateFlashcardGroups(
  rawGroups: FlashcardGroup[] | undefined,
  rawCards: CustomFlashcard[]
): { groups: FlashcardGroup[]; cards: CustomFlashcard[] } {
  const groups: FlashcardGroup[] = [...(rawGroups ?? [])];
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const groupByName = new Map(groups.map((g) => [g.name.trim().toLowerCase(), g]));

  const cards = rawCards.map((card) => {
    if (card.groupId && groupById.has(card.groupId)) {
      return card;
    }
    const label = (card.chapterTitle || 'Mes cartes').trim();
    const key = label.toLowerCase();
    let group = groupByName.get(key);
    if (!group) {
      group = {
        id: `fc-grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: label,
        colorId: SUBJECT_COLOR_FALLBACK[card.subjectId] ?? 'amber',
        iconId: SUBJECT_ICON_FALLBACK[card.subjectId] ?? 'sparkles',
        subjectId: card.subjectId,
        createdAt: card.createdAt || new Date().toISOString(),
      };
      groups.push(group);
      groupById.set(group.id, group);
      groupByName.set(key, group);
    }
    return {
      ...card,
      groupId: group.id,
      chapterTitle: group.name,
    };
  });

  return { groups, cards };
}

export function normalizeShopState(raw?: Partial<GalaxyShopState>): GalaxyShopState {
  const unlockedSet = new Set([
    ...DEFAULT_SHOP_STATE.unlockedItemIds,
    ...(Array.isArray(raw?.unlockedItemIds) ? raw!.unlockedItemIds : []),
  ]);
  return {
    virtualPoints:
      typeof raw?.virtualPoints === 'number' && Number.isFinite(raw.virtualPoints)
        ? Math.max(0, Math.round(raw.virtualPoints))
        : DEFAULT_SHOP_STATE.virtualPoints,
    unlockedItemIds: Array.from(unlockedSet),
    equippedRocketId: raw?.equippedRocketId || DEFAULT_SHOP_STATE.equippedRocketId,
    equippedSatelliteId: raw?.equippedSatelliteId || DEFAULT_SHOP_STATE.equippedSatelliteId,
    equippedDecorIds: Array.isArray(raw?.equippedDecorIds) ? raw!.equippedDecorIds : [],
    equippedGalaxyBgId: raw?.equippedGalaxyBgId || DEFAULT_SHOP_STATE.equippedGalaxyBgId,
    equippedPlanetSkins: raw?.equippedPlanetSkins ?? {},
  };
}

export function normalizeGalaxyPrefs(raw?: Partial<GalaxyStatePrefs>): GalaxyStatePrefs {
  return {
    customPlanetNames:
      raw?.customPlanetNames && typeof raw.customPlanetNames === 'object'
        ? raw.customPlanetNames
        : {},
    planetFlags:
      raw?.planetFlags && typeof raw.planetFlags === 'object'
        ? raw.planetFlags
        : {},
    lightweightGraphics: Boolean(raw?.lightweightGraphics),
    discoveredNodeIds: Array.isArray(raw?.discoveredNodeIds)
      ? raw!.discoveredNodeIds
      : [],
    earnedTrophyIds: Array.isArray(raw?.earnedTrophyIds) ? raw!.earnedTrophyIds : [],
    completedMissionIds: Array.isArray(raw?.completedMissionIds)
      ? raw!.completedMissionIds
      : [],
    personalGoals:
      Array.isArray(raw?.personalGoals) && raw!.personalGoals.length > 0
        ? raw!.personalGoals
        : DEFAULT_GALAXY_PREFS.personalGoals,
  };
}

export function normalizeNotificationPrefs(
  raw?: Partial<NotificationPreferences>
): NotificationPreferences {
  return {
    allMuted: Boolean(raw?.allMuted),
    categories: {
      ...DEFAULT_NOTIFICATION_PREFS.categories,
      ...(raw?.categories ?? {}),
    },
    quietHoursEnabled: Boolean(raw?.quietHoursEnabled),
    quietStart: raw?.quietStart || DEFAULT_NOTIFICATION_PREFS.quietStart,
    quietEnd: raw?.quietEnd || DEFAULT_NOTIFICATION_PREFS.quietEnd,
    keyboardPreference:
      raw?.keyboardPreference === 'native' ? 'native' : 'quizflash',
    plannerReminderEnabled:
      raw?.plannerReminderEnabled !== undefined
        ? Boolean(raw.plannerReminderEnabled)
        : true,
  };
}

export function loadAppState(): AppState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('quizflash_galaxy_pop_v1');
    if (!raw) return DEFAULT_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const migrated = migrateFlashcardGroups(
      parsed.flashcardGroups,
      parsed.customFlashcards ?? []
    );

    return {
      ...DEFAULT_APP_STATE,
      ...parsed,
      profile: {
        ...DEFAULT_APP_STATE.profile,
        ...(parsed.profile ?? {}),
        customization: normalizeCustomization(parsed.profile?.customization),
      },
      wrongQuestions: parsed.wrongQuestions ?? [],
      srsCards: parsed.srsCards ?? {},
      flashcardHistory: parsed.flashcardHistory ?? [],
      adaptiveDifficultyBySubject: parsed.adaptiveDifficultyBySubject ?? {},
      flashcardGroups: migrated.groups,
      customFlashcards: migrated.cards,
      flashcardSession: parsed.flashcardSession,
      plannerTasks: Array.isArray(parsed.plannerTasks)
        ? parsed.plannerTasks
        : DEFAULT_APP_STATE.plannerTasks,
      plannerExams: Array.isArray(parsed.plannerExams) ? parsed.plannerExams : [],
      plannerReminderEnabled:
        parsed.plannerReminderEnabled !== undefined
          ? Boolean(parsed.plannerReminderEnabled)
          : true,
      friends: parsed.friends ?? [],
      privateGroups: parsed.privateGroups ?? [],
      feedbackReports: parsed.feedbackReports ?? [],
      shop: normalizeShopState(parsed.shop),
      galaxyPrefs: normalizeGalaxyPrefs(
        parsed.galaxyPrefs ?? parsed.profile?.customization?.galaxyPrefs
      ),
      keyboardPreference:
        parsed.keyboardPreference === 'native' ? 'native' : 'quizflash',
      notificationPrefs: normalizeNotificationPrefs(parsed.notificationPrefs),
      readNotificationIds: Array.isArray(parsed.readNotificationIds)
        ? parsed.readNotificationIds
        : [],
      hasSeenWelcomeTutorial: Boolean(parsed.hasSeenWelcomeTutorial),
      offlinePacks: Array.isArray(parsed.offlinePacks) ? parsed.offlinePacks : [],
      pendingCloudSync: {
        dirty: Boolean(parsed.pendingCloudSync?.dirty),
        pendingMissions: Array.isArray(parsed.pendingCloudSync?.pendingMissions)
          ? parsed.pendingCloudSync!.pendingMissions
          : [],
        lastQueuedAt: parsed.pendingCloudSync?.lastQueuedAt,
      },
    };
  } catch {
    return DEFAULT_APP_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota cleanly
  }
}

export function getSubjectStats(state: AppState, subjectId: SubjectId) {
  const entries = state.missionHistory.filter((m) => m.subjectId === subjectId);
  if (entries.length === 0) {
    return {
      missionsCount: 0,
      averagePercent: null as number | null,
      lastScore: null as number | null,
      stars: 0,
    };
  }
  const avg = Math.round(
    entries.reduce((acc, item) => acc + item.scorePercent, 0) / entries.length
  );
  const last = entries[0]?.scorePercent ?? 0;
  const stars = avg >= 85 ? 3 : avg >= 55 ? 2 : 1;
  return {
    missionsCount: entries.length,
    averagePercent: avg,
    lastScore: last,
    stars,
  };
}
