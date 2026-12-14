import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Compass,
  Home,
  Layers,
  Loader2,
  LogIn,
  Moon,
  Search,
  Sun,
  User,
} from 'lucide-react';
import {
  getRedirectResult,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { ADMIN_EMAIL, ADMIN_EMAILS, auth, authPersistenceReady } from './firebase';
import {
  AppState,
  CustomFlashcard,
  DifficultyLevel,
  FeedbackReport,
  FlashcardGroup,
  FlashcardGroupColorId,
  FlashcardGroupIconId,
  FlashcardSessionEntry,
  FlashcardSessionState,
  FlashcardSrsRating,
  GalaxyStatePrefs,
  GradeLevel,
  ImportedCourse,
  KeyboardPreference,
  LunarChapter,
  MainTab,
  MissionHistoryEntry,
  MultiplayerModeId,
  NotificationPreferences,
  OfflinePackRecord,
  PlannerExam,
  PlannerTask,
  ProfileCustomization,
  QuizQuestion,
  ReviseSubView,
  SharedFlashcardGroupRecord,
  SpaceSubView,
  SubjectId,
  WrongQuestionRecord,
} from './types';
import { getSubjectById, PLANET_SUBJECTS } from './data/curriculum';
import { GalacticShopItem, normalizeCustomization } from './data/cosmetics';
import {
  defaultColorForSubject,
  defaultIconForSubject,
} from './data/flashcardGroups';
import {
  DEFAULT_APP_STATE,
  DEFAULT_GALAXY_PREFS,
  loadAppState,
  saveAppState,
} from './utils/storage';
import { computeAdaptiveDifficultyUpdate } from './utils/smartRevision';
import { isMasteredOutcome, reviewSrsCard } from './utils/spacedRepetition';
import {
  generateExamRevisionPlan,
  postponeTaskOneDay,
} from './utils/planningGenerator';
import {
  queryBankQuestions,
  setCustomQuestionsCache,
  SUBJECT_ID_TO_BANK_SLUG,
} from './utils/questionBank';
import {
  CloudFriendRequest,
  CloudGroup,
  CloudReportItem,
  CloudRoom,
  CloudSyncBundleData,
  createCloudGroup,
  createCloudRoom,
  deleteCloudAccount,
  fetchPublishedCustomQuestions,
  joinCloudGroup,
  joinCloudRoom,
  loadOrCreateCloudProfile,
  lookupFriendByCode,
  pullUserSyncBundle,
  pushUserSyncBundle,
  recordCloudMission,
  respondCloudFriendRequest,
  respondToSharedFlashcardGroup,
  sendCloudFriendRequest,
  shareFlashcardGroupToFriend,
  submitCloudReport,
  subscribeFriendRequests,
  subscribeMyReports,
  subscribeSharedFlashcardGroups,
  subscribeUserGroups,
  subscribeUserRooms,
  syncFriendProfile,
  unblockCloudFriendRequest,
  updateCloudProfile,
  updateCloudRoomScore,
} from './services/firebaseService';
import { BrandLogoIcon } from './components/PlanetIcons';
import { HomePage } from './components/HomePage';
import { ReviseHubPage } from './components/ReviseHubPage';
import { MySpacePage } from './components/MySpacePage';
import type { CoursesSubTab, CourseTargetGroup } from './components/CoursesPage';
import { ActiveQuizConfig, QuizSessionModal } from './components/QuizSessionModal';
import {
  AuthModal,
  CustomizeGalaxyModal,
  mapAuthError,
} from './components/Modals';
import { InfoPageKind, InfoPagesModal } from './components/InfoPagesModal';
import {
  computeAppNotifications,
  isWithinQuietHours,
  NotificationsPopover,
} from './components/NotificationsPopover';
import { WelcomeTutorialModal } from './components/WelcomeTutorialModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

const QuizPage = lazy(() =>
  import('./components/QuizPage').then((m) => ({ default: m.QuizPage }))
);
const FlashcardsPage = lazy(() =>
  import('./pages/FlashcardsPage').then((m) => ({ default: m.FlashcardsPage }))
);
const CoursesPage = lazy(() =>
  import('./components/CoursesPage').then((m) => ({ default: m.CoursesPage }))
);
const GalaxyPage = lazy(() =>
  import('./pages/GalaxyPage').then((m) => ({ default: m.GalaxyPage }))
);
const PlanningPage = lazy(() =>
  import('./components/PlanningPage').then((m) => ({ default: m.PlanningPage }))
);
const FriendsPage = lazy(() =>
  import('./components/FriendsPage').then((m) => ({ default: m.FriendsPage }))
);
const ProfilePage = lazy(() =>
  import('./components/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const AdminPanelModal = lazy(() =>
  import('./components/AdminPanelModal').then((m) => ({
    default: m.AdminPanelModal,
  }))
);
const GlobalSearchModal = lazy(() =>
  import('./components/GlobalSearchModal').then((m) => ({
    default: m.GlobalSearchModal,
  }))
);

type LegacyNavTab =
  | 'home'
  | 'quiz'
  | 'flashcards'
  | 'courses'
  | 'galaxy'
  | 'planning'
  | 'friends'
  | 'profile';

const LazySectionFallback: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 py-12 flex flex-col items-center justify-center gap-3 text-center">
    <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
    <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
      Chargement de l’espace...
    </p>
  </div>
);

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const stateRef = useRef(state);
  stateRef.current = state;

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [reviseSubView, setReviseSubView] = useState<ReviseSubView>('hub');
  const [spaceSubView, setSpaceSubView] = useState<SpaceSubView>('hub');

  const [galaxyInitialSubject, setGalaxyInitialSubject] = useState<
    SubjectId | undefined
  >(undefined);
  const [galaxyInitialShowShop, setGalaxyInitialShowShop] = useState(false);
  const [selectedChapter, setSelectedChapter] = useState<LunarChapter | null>(
    null
  );
  const [coursesSubTab, setCoursesSubTab] = useState<CoursesSubTab>('courses');
  const [flashcardSubjectFilter, setFlashcardSubjectFilter] = useState<
    SubjectId | 'all'
  >('all');
  const [flashcardChapterFilter, setFlashcardChapterFilter] =
    useState<string>('all');
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuizConfig | null>(null);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authRedirectError, setAuthRedirectError] = useState<string | null>(
    null
  );
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showWelcomeTutorial, setShowWelcomeTutorial] = useState<boolean>(false);
  const [activeInfoPage, setActiveInfoPage] = useState<InfoPageKind | null>(
    null
  );
  const [reportedQuestionId, setReportedQuestionId] = useState<
    string | undefined
  >(undefined);

  // Firebase Auth & Cloud Sync State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudRequests, setCloudRequests] = useState<CloudFriendRequest[]>([]);
  const [cloudRooms, setCloudRooms] = useState<CloudRoom[]>([]);
  const [cloudGroups, setCloudGroups] = useState<CloudGroup[]>([]);
  const [cloudReports, setCloudReports] = useState<CloudReportItem[]>([]);
  const [sharedGroupsData, setSharedGroupsData] = useState<{
    incoming: SharedFlashcardGroupRecord[];
    sent: SharedFlashcardGroupRecord[];
  }>({ incoming: [], sent: [] });
  const hydratedUidRef = useRef<string | null>(null);
  const redirectCheckedRef = useRef(false);

  const isGuest = !firebaseUser;

  const isVerifiedAdmin = Boolean(
    firebaseUser &&
      firebaseUser.email &&
      ADMIN_EMAILS.includes(firebaseUser.email) &&
      firebaseUser.emailVerified
  );

  const requireAccount = (): boolean => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      return false;
    }
    return true;
  };

  const acceptedCloudFriends = useMemo(() => {
    if (!firebaseUser) return [];
    const uid = firebaseUser.uid;
    const map = new Map<string, string>();
    for (const req of cloudRequests) {
      if (req.status === 'accepted') {
        if (req.fromUid === uid) map.set(req.toUid, req.toName);
        else if (req.toUid === uid) map.set(req.fromUid, req.fromName);
      }
    }
    return Array.from(map.entries()).map(([friendUid, name]) => ({
      uid: friendUid,
      name,
    }));
  }, [cloudRequests, firebaseUser]);

  const appNotifications = useMemo(
    () =>
      computeAppNotifications({
        state,
        currentUid: firebaseUser?.uid,
        cloudRequests,
        cloudRooms,
        incomingSharedGroups: sharedGroupsData.incoming,
        cloudReports,
      }),
    [
      state,
      firebaseUser?.uid,
      cloudRequests,
      cloudRooms,
      sharedGroupsData.incoming,
      cloudReports,
    ]
  );

  const unreadNotificationCount = useMemo(() => {
    if (
      state.notificationPrefs.allMuted ||
      isWithinQuietHours(state.notificationPrefs)
    ) {
      return 0;
    }
    return appNotifications.filter((n) => !n.read).length;
  }, [appNotifications, state.notificationPrefs]);

  // Keyboard shortcut Ctrl+K / Cmd+K for Global Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowGlobalSearch((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Process Google OAuth redirect result once on mount (mobile Safari / redirect fallback)
  useEffect(() => {
    if (redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;
    void (async () => {
      try {
        await authPersistenceReady;
        await getRedirectResult(auth);
      } catch (err) {
        setAuthRedirectError(mapAuthError(err));
        setShowAuthModal(true);
      }
    })();
  }, []);

  useEffect(() => {
    let unsub = () => {};
    let cancelled = false;
    void authPersistenceReady.finally(() => {
      if (cancelled) return;
      unsub = onAuthStateChanged(auth, (user) => {
        setFirebaseUser(user);
        setAuthReady(true);
      });
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const flushCloudSync = async (uid: string) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    setIsSyncingCloud(true);
    try {
      const snapshot = stateRef.current;
      for (const m of snapshot.pendingCloudSync.pendingMissions) {
        await recordCloudMission(uid, {
          id: m.id,
          subjectId: m.subjectId,
          subjectLabel: m.subjectLabel,
          chapterId: m.chapterId,
          chapterTitle: m.chapterTitle,
          scorePercent: m.scorePercent,
          correctCount: m.correctCount,
          totalCount: m.totalCount,
        }).catch(() => {});
      }
      await Promise.all([
        updateCloudProfile(uid, snapshot.profile),
        pushUserSyncBundle(uid, snapshot),
        syncFriendProfile(uid, snapshot),
      ]);
      setState((prev) => ({
        ...prev,
        pendingCloudSync: {
          dirty: false,
          pendingMissions: [],
        },
      }));
    } catch (err) {
      console.error('Sync flush error:', err);
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Load cloud profile & subscribe to live Firestore feeds when authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      hydratedUidRef.current = null;
      setCloudRequests([]);
      setCloudRooms([]);
      setCloudGroups([]);
      setCloudReports([]);
      setSharedGroupsData({ incoming: [], sent: [] });
      return;
    }

    let cancelled = false;
    const uid = firebaseUser.uid;

    void (async () => {
      try {
        const [bundle, customQs, syncBundle] = await Promise.all([
          loadOrCreateCloudProfile(firebaseUser, stateRef.current.profile),
          fetchPublishedCustomQuestions(),
          pullUserSyncBundle(uid).catch((): CloudSyncBundleData => ({})),
        ]);
        if (cancelled) return;
        setCustomQuestionsCache(customQs);
        hydratedUidRef.current = uid;

        setState((prev) => {
          const hasPendingOffline = prev.pendingCloudSync.dirty;

          const existingMissionIds = new Set(prev.missionHistory.map((m) => m.id));
          const mergedMissions = hasPendingOffline
            ? [
                ...prev.missionHistory,
                ...bundle.missions.filter((m) => !existingMissionIds.has(m.id)),
              ]
            : bundle.missions.length > 0
              ? bundle.missions
              : prev.missionHistory;

          const remoteCustom = syncBundle.courses;
          const remoteLearn = syncBundle.learning;
          const remotePlanner = syncBundle.planner;
          const remoteCosmetics = syncBundle.cosmetics;
          const remotePrefs = syncBundle.preferences;

          const nextCustomization = hasPendingOffline
            ? prev.profile.customization
            : remoteCosmetics?.customization
              ? {
                  ...remoteCosmetics.customization,
                  avatarPhotoDataUrl:
                    remoteCosmetics.customization.avatarPhotoDataUrl ||
                    prev.profile.customization?.avatarPhotoDataUrl,
                  bannerPhotoDataUrl:
                    remoteCosmetics.customization.bannerPhotoDataUrl ||
                    prev.profile.customization?.bannerPhotoDataUrl,
                }
              : prev.profile.customization;

          const nextProfile = {
            ...bundle.profile,
            xp: hasPendingOffline
              ? Math.max(prev.profile.xp, bundle.profile.xp)
              : bundle.profile.xp,
            customization: nextCustomization,
          };

          const mergedOfflinePacks = (() => {
            if (!remotePrefs?.offlinePacks?.length) return prev.offlinePacks;
            const byId = new Map(prev.offlinePacks.map((p) => [p.id, p]));
            for (const p of remotePrefs.offlinePacks) {
              if (!byId.has(p.id)) byId.set(p.id, p);
            }
            return Array.from(byId.values());
          })();

          const nextState: AppState = {
            ...prev,
            profile: nextProfile,
            missionHistory: mergedMissions,
            masteredFlashcardIds:
              !hasPendingOffline && remoteLearn?.masteredFlashcardIds?.length
                ? remoteLearn.masteredFlashcardIds
                : prev.masteredFlashcardIds,
            reviewFlashcardIds:
              !hasPendingOffline && remoteLearn?.reviewFlashcardIds?.length
                ? remoteLearn.reviewFlashcardIds
                : prev.reviewFlashcardIds,
            recentChapterIds:
              !hasPendingOffline && remoteLearn?.recentChapterIds?.length
                ? remoteLearn.recentChapterIds
                : prev.recentChapterIds,
            adaptiveDifficultyBySubject:
              !hasPendingOffline &&
              remoteLearn?.adaptiveDifficultyBySubject &&
              Object.keys(remoteLearn.adaptiveDifficultyBySubject).length > 0
                ? remoteLearn.adaptiveDifficultyBySubject
                : prev.adaptiveDifficultyBySubject,
            wrongQuestions:
              !hasPendingOffline && remoteLearn?.wrongQuestions?.length
                ? remoteLearn.wrongQuestions
                : prev.wrongQuestions,
            srsCards:
              !hasPendingOffline &&
              remoteLearn?.srsCards &&
              Object.keys(remoteLearn.srsCards).length > 0
                ? remoteLearn.srsCards
                : prev.srsCards,
            flashcardHistory:
              !hasPendingOffline && remoteLearn?.flashcardHistory?.length
                ? remoteLearn.flashcardHistory
                : prev.flashcardHistory,
            flashcardGroups:
              !hasPendingOffline && remoteCustom?.flashcardGroups?.length
                ? remoteCustom.flashcardGroups
                : prev.flashcardGroups,
            customFlashcards:
              !hasPendingOffline && remoteCustom?.customFlashcards?.length
                ? remoteCustom.customFlashcards
                : prev.customFlashcards,
            importedCourses:
              !hasPendingOffline && remoteCustom?.importedCourses?.length
                ? remoteCustom.importedCourses
                : prev.importedCourses,
            plannerTasks:
              !hasPendingOffline && remotePlanner?.plannerTasks?.length
                ? remotePlanner.plannerTasks
                : prev.plannerTasks,
            plannerExams:
              !hasPendingOffline && remotePlanner?.plannerExams?.length
                ? remotePlanner.plannerExams
                : prev.plannerExams,
            plannerReminderEnabled:
              !hasPendingOffline &&
              remotePrefs?.plannerReminderEnabled !== undefined
                ? remotePrefs.plannerReminderEnabled
                : prev.plannerReminderEnabled,
            challenges:
              !hasPendingOffline && remotePlanner?.challenges?.length
                ? remotePlanner.challenges
                : prev.challenges,
            shop:
              !hasPendingOffline && remoteCosmetics?.shop
                ? remoteCosmetics.shop
                : prev.shop,
            galaxyPrefs:
              !hasPendingOffline && remoteCosmetics?.galaxyPrefs
                ? remoteCosmetics.galaxyPrefs
                : prev.galaxyPrefs,
            theme:
              !hasPendingOffline && remotePrefs?.theme
                ? remotePrefs.theme
                : prev.theme,
            keyboardPreference:
              !hasPendingOffline && remotePrefs?.keyboardPreference
                ? remotePrefs.keyboardPreference
                : prev.keyboardPreference,
            hasSeenWelcomeTutorial:
              prev.hasSeenWelcomeTutorial ||
              Boolean(remotePrefs?.hasSeenWelcomeTutorial),
            notificationPrefs:
              !hasPendingOffline && remotePrefs?.notificationPrefs
                ? remotePrefs.notificationPrefs
                : prev.notificationPrefs,
            readNotificationIds:
              !hasPendingOffline && remotePrefs?.readNotificationIds?.length
                ? remotePrefs.readNotificationIds
                : prev.readNotificationIds,
            offlinePacks: mergedOfflinePacks,
          };
          void syncFriendProfile(uid, nextState).catch(() => {});
          return nextState;
        });

        // If user revised offline before signing in, push local data immediately
        if (stateRef.current.pendingCloudSync.dirty) {
          void flushCloudSync(uid);
        }

        // Check ?defi=CODE invite link
        const params = new URLSearchParams(window.location.search);
        const inviteCode = params.get('defi');
        if (inviteCode) {
          await joinCloudRoom(inviteCode, uid, bundle.profile.name).catch(
            () => null
          );
          setActiveTab('space');
          setSpaceSubView('friends');
          window.history.replaceState({}, '', window.location.pathname);
        }
      } catch (err) {
        console.error('Cloud hydration error:', err);
      }
    })();

    const unsubReqs = subscribeFriendRequests(uid, setCloudRequests);
    const unsubRooms = subscribeUserRooms(uid, setCloudRooms);
    const unsubGroups = subscribeUserGroups(uid, setCloudGroups);
    const unsubReports = subscribeMyReports(uid, setCloudReports);
    const unsubSharedGroups = subscribeSharedFlashcardGroups(
      uid,
      setSharedGroupsData
    );

    return () => {
      cancelled = true;
      unsubReqs();
      unsubRooms();
      unsubGroups();
      unsubReports();
      unsubSharedGroups();
    };
  }, [authReady, firebaseUser?.uid]);

  // Auto-flush queued offline changes when connection returns
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const handleOnline = () => {
      if (hydratedUidRef.current === firebaseUser.uid) {
        void flushCloudSync(firebaseUser.uid);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authReady, firebaseUser?.uid]);

  // Debounced multi-device cloud sync (never on keystroke)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    if (hydratedUidRef.current !== firebaseUser.uid) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (!state.pendingCloudSync.dirty) {
        setState((prev) => ({
          ...prev,
          pendingCloudSync: {
            ...prev.pendingCloudSync,
            dirty: true,
            lastQueuedAt: new Date().toISOString(),
          },
        }));
      }
      return;
    }

    const timer = window.setTimeout(() => {
      void flushCloudSync(firebaseUser.uid);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    authReady,
    firebaseUser,
    state.profile,
    state.theme,
    state.keyboardPreference,
    state.missionHistory.length,
    state.wrongQuestions,
    state.masteredFlashcardIds,
    state.reviewFlashcardIds,
    state.srsCards,
    state.flashcardHistory.length,
    state.adaptiveDifficultyBySubject,
    state.flashcardGroups,
    state.customFlashcards,
    state.importedCourses,
    state.plannerTasks,
    state.plannerExams,
    state.plannerReminderEnabled,
    state.challenges,
    state.shop,
    state.galaxyPrefs,
    state.hasSeenWelcomeTutorial,
    state.notificationPrefs,
    state.readNotificationIds,
    state.offlinePacks,
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveAppState(state);
  }, [state]);

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleToggleKeyboardPreference = (next: KeyboardPreference) => {
    setState((prev) => ({
      ...prev,
      keyboardPreference: next,
      notificationPrefs: {
        ...prev.notificationPrefs,
        keyboardPreference: next,
      },
    }));
  };

  const navigateToMain = (
    tab: MainTab,
    subView?: ReviseSubView | SpaceSubView
  ) => {
    setShowNotifications(false);
    setActiveTab(tab);
    if (tab === 'revise') {
      const nextSub = (subView as ReviseSubView) ?? 'hub';
      setReviseSubView(nextSub);
      if (nextSub === 'flashcards') {
        setFlashcardSubjectFilter('all');
        setFlashcardChapterFilter('all');
      }
    } else if (tab === 'space') {
      setSpaceSubView((subView as SpaceSubView) ?? 'hub');
    } else if (tab === 'galaxy') {
      setSelectedChapter(null);
      setGalaxyInitialShowShop(false);
    }
  };

  const navigateLegacyTab = (tab: LegacyNavTab) => {
    switch (tab) {
      case 'home':
        navigateToMain('home');
        break;
      case 'quiz':
      case 'flashcards':
      case 'courses':
        navigateToMain('revise', tab);
        break;
      case 'galaxy':
        navigateToMain('galaxy');
        break;
      case 'planning':
      case 'friends':
      case 'profile':
        navigateToMain('space', tab);
        break;
    }
  };

  const markChapterVisited = (chapterId: string) => {
    if (!firebaseUser) return;
    setState((prev) => ({
      ...prev,
      recentChapterIds: [
        chapterId,
        ...prev.recentChapterIds.filter((id) => id !== chapterId),
      ].slice(0, 8),
    }));
  };

  const handleOpenGalaxy = (subjectId?: SubjectId, openShop = false) => {
    setGalaxyInitialSubject(subjectId);
    setGalaxyInitialShowShop(openShop);
    setSelectedChapter(null);
    setActiveTab('galaxy');
  };

  const handleOpenChapter = (chapter: LunarChapter) => {
    markChapterVisited(chapter.id);
    setGalaxyInitialSubject(chapter.subjectId);
    setGalaxyInitialShowShop(false);
    setSelectedChapter(chapter);
    setActiveTab('galaxy');
  };

  const handleStartExpressMission = async (preferredSubjectId?: SubjectId) => {
    const primarySubject =
      preferredSubjectId ?? state.missionHistory[0]?.subjectId ?? 'maths';
    const slug = SUBJECT_ID_TO_BANK_SLUG[primarySubject];
    const bankQs = await queryBankQuestions({
      grade: state.profile.grade,
      subjectSlug: slug,
      difficulty: state.adaptiveDifficultyBySubject[primarySubject] ?? 'all',
      count: 5,
    }).catch(() => []);

    const subj = getSubjectById(primarySubject);
    const fallbackQs = subj.chapters.flatMap((c) => c.questions).slice(0, 5);
    setActiveQuiz({
      title: `Quiz express 5 questions · ${subj.name}`,
      subjectId: primarySubject,
      subjectSlug: slug,
      grade: state.profile.grade,
      difficulty: state.adaptiveDifficultyBySubject[primarySubject] ?? 'all',
      questionCount: 5,
      chapterId: 'express',
      questions: bankQs.length >= 5 ? bankQs : fallbackQs,
      durationSeconds: 300,
    });
  };

  const handleStartSubjectMission = async (
    subjectId: SubjectId,
    preferredDifficulty?: DifficultyLevel,
    chapterTitle?: string
  ) => {
    const subj = getSubjectById(subjectId);
    const slug = SUBJECT_ID_TO_BANK_SLUG[subjectId];
    const diff =
      preferredDifficulty ?? state.adaptiveDifficultyBySubject[subjectId] ?? 'all';
    const bankQs = await queryBankQuestions({
      grade: state.profile.grade,
      subjectSlug: slug,
      chapter: chapterTitle,
      difficulty: diff,
      count: 5,
    }).catch(() => []);
    const fallbackQs = subj.chapters.flatMap((c) => c.questions).slice(0, 5);
    setActiveQuiz({
      title: chapterTitle
        ? `${subj.name} — ${chapterTitle}`
        : `${subj.name} — Mission express`,
      subjectId,
      subjectSlug: slug,
      grade: state.profile.grade,
      difficulty: diff,
      questionCount: 5,
      chapterId: chapterTitle || subj.chapters[0].id,
      questions: bankQs.length >= 3 ? bankQs : fallbackQs,
      durationSeconds: 300,
    });
  };

  const handleRelaunchMission = async (mission: MissionHistoryEntry) => {
    const subj = getSubjectById(mission.subjectId);
    const slug = mission.subjectSlug || SUBJECT_ID_TO_BANK_SLUG[mission.subjectId];
    const targetGrade = mission.grade || state.profile.grade;
    const count = mission.questionCount || Math.max(5, mission.totalCount || 5);
    const chapterParam =
      mission.chapterId &&
      mission.chapterId !== 'express' &&
      mission.chapterTitle &&
      !mission.chapterTitle.includes('—')
        ? mission.chapterTitle
        : undefined;

    let bankQs = await queryBankQuestions({
      grade: targetGrade,
      subjectSlug: slug,
      chapter: chapterParam,
      difficulty: mission.difficulty ?? 'all',
      count,
    }).catch(() => []);

    if (bankQs.length < 3 && chapterParam) {
      bankQs = await queryBankQuestions({
        grade: targetGrade,
        subjectSlug: slug,
        difficulty: mission.difficulty ?? 'all',
        count,
      }).catch(() => []);
    }

    const fallbackQs = subj.chapters.flatMap((c) => c.questions).slice(0, count);
    setActiveQuiz({
      title: mission.chapterTitle || `${subj.name} — Reprise`,
      subjectId: mission.subjectId,
      subjectSlug: slug,
      grade: targetGrade,
      difficulty: mission.difficulty ?? 'all',
      questionCount: count,
      chapterId: mission.chapterId || 'express',
      questions: bankQs.length >= 3 ? bankQs : fallbackQs,
      durationSeconds: Math.max(180, count * 45),
    });
  };

  const handleLaunchWrongQuestionsQuiz = () => {
    if (!requireAccount()) return;
    const unresolved = state.wrongQuestions.filter((w) => !w.resolved);
    if (unresolved.length === 0) return;
    const qs: QuizQuestion[] = unresolved.slice(0, 10).map((w) => ({
      id: w.id,
      question: w.question,
      options: w.options,
      correctIndex: w.correctIndex,
      explanation: w.explanation,
      chapter: w.chapterTitle,
    }));
    setActiveQuiz({
      title: 'Quiz de correction des erreurs',
      subjectId: unresolved[0].subjectId,
      chapterId: 'express',
      questions: qs,
      durationSeconds: Math.max(180, qs.length * 45),
      modeLabel: 'Révision erreurs',
    });
  };

  const handleQuizComplete = (result: {
    subjectId: SubjectId;
    subjectSlug?: string;
    grade?: GradeLevel;
    difficulty?: DifficultyLevel;
    questionCount?: number;
    chapterId: string | 'express';
    chapterTitle: string;
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    challengeId?: string;
    roomCode?: string;
    wrongRecords: WrongQuestionRecord[];
    correctQuestionIds?: string[];
  }) => {
    // Guest demo quiz stays read-only: no persistent XP, points, history, or cloud writes
    if (!firebaseUser) return;

    const xpGain = Math.max(20, result.correctCount * 25);
    const pointsGain = Math.max(
      10,
      result.correctCount * 10 + (result.scorePercent >= 80 ? 15 : 5)
    );
    const missionId = `mission-${Date.now()}`;
    const subjectLabel = getSubjectById(result.subjectId).name;
    const completedAt = new Date().toISOString();
    const isOnlineNow = typeof navigator === 'undefined' || navigator.onLine;

    const newMissionEntry: MissionHistoryEntry = {
      id: missionId,
      subjectId: result.subjectId,
      subjectLabel,
      subjectSlug: result.subjectSlug,
      grade: result.grade ?? stateRef.current.profile.grade,
      difficulty: result.difficulty,
      questionCount: result.questionCount ?? result.totalCount,
      chapterId: result.chapterId,
      chapterTitle: result.chapterTitle,
      scorePercent: result.scorePercent,
      correctCount: result.correctCount,
      totalCount: result.totalCount,
      completedAt,
    };

    if (isOnlineNow) {
      void recordCloudMission(firebaseUser.uid, {
        id: missionId,
        subjectId: result.subjectId,
        subjectLabel,
        chapterId: result.chapterId,
        chapterTitle: result.chapterTitle,
        scorePercent: result.scorePercent,
        correctCount: result.correctCount,
        totalCount: result.totalCount,
      }).catch(() => {});
    }

    setState((prev) => {
      const existingMap = new Map(
        prev.wrongQuestions.map((item) => [item.id, item])
      );
      if (result.correctQuestionIds?.length) {
        for (const cid of result.correctQuestionIds) {
          const prevErr = existingMap.get(cid);
          if (prevErr && !prevErr.resolved) {
            existingMap.set(cid, { ...prevErr, resolved: true });
          }
        }
      }
      for (const wr of result.wrongRecords) {
        existingMap.set(wr.id, wr);
      }

      const nextAdaptive = computeAdaptiveDifficultyUpdate(
        prev.adaptiveDifficultyBySubject[result.subjectId],
        result.scorePercent
      );

      const basePrefs = prev.galaxyPrefs ?? DEFAULT_GALAXY_PREFS;
      const updatedGoals = basePrefs.personalGoals.map((g) => {
        if (g.kind !== 'quizzes') return g;
        const nextCount = g.currentCount + 1;
        return {
          ...g,
          currentCount: nextCount,
          completed: nextCount >= g.targetCount,
        };
      });

      return {
        ...prev,
        profile: {
          ...prev.profile,
          xp: prev.profile.xp + xpGain,
        },
        shop: {
          ...prev.shop,
          virtualPoints: prev.shop.virtualPoints + pointsGain,
        },
        galaxyPrefs: {
          ...basePrefs,
          personalGoals: updatedGoals,
        },
        adaptiveDifficultyBySubject: {
          ...prev.adaptiveDifficultyBySubject,
          [result.subjectId]: nextAdaptive,
        },
        missionHistory: [newMissionEntry, ...prev.missionHistory],
        wrongQuestions: Array.from(existingMap.values()).slice(0, 60),
        challenges: result.challengeId
          ? prev.challenges.map((ch) =>
              ch.id === result.challengeId
                ? {
                    ...ch,
                    myScore: result.scorePercent,
                    status:
                      result.scorePercent >= ch.targetScore ? 'won' : 'retry',
                  }
                : ch
            )
          : prev.challenges,
        pendingCloudSync: !isOnlineNow
          ? {
              dirty: true,
              pendingMissions: [
                ...prev.pendingCloudSync.pendingMissions,
                newMissionEntry,
              ].slice(-30),
              lastQueuedAt: completedAt,
            }
          : prev.pendingCloudSync,
      };
    });
  };

  const handleOpenCoursesTab = (tab: CoursesSubTab = 'courses') => {
    setCoursesSubTab(tab);
    navigateToMain('revise', 'courses');
  };

  const handleOpenFlashcardsForChapter = (chapter: LunarChapter) => {
    markChapterVisited(chapter.id);
    setFlashcardSubjectFilter(chapter.subjectId);
    setFlashcardChapterFilter(chapter.title);
    setActiveTab('revise');
    setReviseSubView('flashcards');
  };

  const handleCreateFlashcardGroup = (input: {
    name: string;
    colorId: FlashcardGroupColorId;
    iconId: FlashcardGroupIconId;
    subjectId?: SubjectId;
  }): FlashcardGroup => {
    const created: FlashcardGroup = {
      id: `fc-grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: input.name.trim(),
      colorId: input.colorId,
      iconId: input.iconId,
      subjectId: input.subjectId,
      createdAt: new Date().toISOString(),
    };
    if (!requireAccount()) return created;
    setState((prev) => ({
      ...prev,
      flashcardGroups: [created, ...prev.flashcardGroups],
    }));
    return created;
  };

  const handleUpdateFlashcardGroup = (
    groupId: string,
    patch: {
      name: string;
      colorId: FlashcardGroupColorId;
      iconId: FlashcardGroupIconId;
    }
  ) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      flashcardGroups: prev.flashcardGroups.map((g) =>
        g.id === groupId ? { ...g, ...patch } : g
      ),
      customFlashcards: prev.customFlashcards.map((c) =>
        c.groupId === groupId ? { ...c, chapterTitle: patch.name } : c
      ),
    }));
  };

  const handleDeleteFlashcardGroup = (groupId: string) => {
    if (!requireAccount()) return;
    setState((prev) => {
      const removedCardIds = new Set(
        prev.customFlashcards
          .filter((c) => c.groupId === groupId)
          .map((c) => c.id)
      );
      return {
        ...prev,
        flashcardGroups: prev.flashcardGroups.filter((g) => g.id !== groupId),
        customFlashcards: prev.customFlashcards.filter(
          (c) => c.groupId !== groupId
        ),
        masteredFlashcardIds: prev.masteredFlashcardIds.filter(
          (id) => !removedCardIds.has(id)
        ),
        reviewFlashcardIds: prev.reviewFlashcardIds.filter(
          (id) => !removedCardIds.has(id)
        ),
      };
    });
  };

  const handleMoveCustomFlashcard = (cardId: string, targetGroupId: string) => {
    if (!requireAccount()) return;
    setState((prev) => {
      const destGroup = prev.flashcardGroups.find((g) => g.id === targetGroupId);
      if (!destGroup) return prev;
      return {
        ...prev,
        customFlashcards: prev.customFlashcards.map((c) =>
          c.id === cardId
            ? {
                ...c,
                groupId: destGroup.id,
                chapterTitle: destGroup.name,
                subjectId: destGroup.subjectId ?? c.subjectId,
              }
            : c
        ),
      };
    });
  };

  const handleSaveCustomFlashcard = (
    card: Omit<CustomFlashcard, 'id' | 'createdAt'>,
    editingId?: string
  ) => {
    if (!requireAccount()) return;
    setState((prev) => {
      if (editingId) {
        return {
          ...prev,
          customFlashcards: prev.customFlashcards.map((c) =>
            c.id === editingId ? { ...c, ...card } : c
          ),
        };
      }
      const newCard: CustomFlashcard = {
        ...card,
        id: `custom-fc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        customFlashcards: [newCard, ...prev.customFlashcards],
      };
    });
  };

  const handleDeleteCustomFlashcard = (cardId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      customFlashcards: prev.customFlashcards.filter((c) => c.id !== cardId),
      masteredFlashcardIds: prev.masteredFlashcardIds.filter(
        (id) => id !== cardId
      ),
      reviewFlashcardIds: prev.reviewFlashcardIds.filter((id) => id !== cardId),
    }));
  };

  const handleUpdateFlashcardSession = (
    session: FlashcardSessionState | undefined
  ) => {
    if (!firebaseUser) return;
    setState((prev) => ({
      ...prev,
      flashcardSession: session,
    }));
  };

  const handleMarkFlashcard = (
    cardId: string,
    rating: FlashcardSrsRating | boolean
  ) => {
    // Guest demo stays non-persistent
    if (!firebaseUser) return;
    setState((prev) => {
      const nextSrs = reviewSrsCard(prev.srsCards[cardId], cardId, rating);
      const mastered = isMasteredOutcome(nextSrs.lastOutcome);
      const masteredSet = new Set(prev.masteredFlashcardIds);
      const reviewSet = new Set(prev.reviewFlashcardIds);
      if (mastered) {
        masteredSet.add(cardId);
        reviewSet.delete(cardId);
      } else {
        reviewSet.add(cardId);
        masteredSet.delete(cardId);
      }

      const xpGain =
        rating === 'easy' || rating === true
          ? 12
          : rating === 'good'
            ? 8
            : rating === 'hard'
              ? 5
              : 3;
      const ptsGain = mastered ? 5 : 2;

      const basePrefs = prev.galaxyPrefs ?? DEFAULT_GALAXY_PREFS;
      const updatedGoals = basePrefs.personalGoals.map((g) => {
        if (g.kind !== 'flashcards') return g;
        const nextCount = masteredSet.size;
        return {
          ...g,
          currentCount: nextCount,
          completed: nextCount >= g.targetCount,
        };
      });

      return {
        ...prev,
        profile: {
          ...prev.profile,
          xp: prev.profile.xp + xpGain,
        },
        shop: {
          ...prev.shop,
          virtualPoints: prev.shop.virtualPoints + ptsGain,
        },
        galaxyPrefs: {
          ...basePrefs,
          personalGoals: updatedGoals,
        },
        srsCards: {
          ...prev.srsCards,
          [cardId]: nextSrs,
        },
        masteredFlashcardIds: Array.from(masteredSet),
        reviewFlashcardIds: Array.from(reviewSet),
      };
    });
  };

  const handleLogFlashcardSession = (
    entry: Omit<FlashcardSessionEntry, 'id' | 'completedAt'>
  ) => {
    if (!firebaseUser) return;
    const newEntry: FlashcardSessionEntry = {
      ...entry,
      id: `fc-hist-${Date.now()}`,
      completedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      shop: {
        ...prev.shop,
        virtualPoints: prev.shop.virtualPoints + entry.pointsEarned,
      },
      flashcardHistory: [newEntry, ...prev.flashcardHistory].slice(0, 50),
    }));
  };

  const handleShareFlashcardGroup = async (
    group: FlashcardGroup,
    cards: CustomFlashcard[],
    recipientUid: string,
    recipientName: string
  ) => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      throw new Error('Connecte-toi pour partager un groupe avec un ami.');
    }
    await shareFlashcardGroupToFriend({
      senderUid: firebaseUser.uid,
      senderName: state.profile.name,
      recipientUid,
      recipientName,
      group,
      cards,
    });
  };

  const handleRespondSharedFlashcardGroup = async (
    share: SharedFlashcardGroupRecord,
    action: 'accept' | 'refuse'
  ) => {
    if (!requireAccount()) return;
    if (action === 'refuse') {
      await respondToSharedFlashcardGroup(share.id, 'refused');
      return;
    }

    const nowIso = new Date().toISOString();
    const copiedGroupId = `fc-grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newGroup: FlashcardGroup = {
      id: copiedGroupId,
      name: share.groupName,
      colorId: share.colorId,
      iconId: share.iconId,
      subjectId: share.subjectId,
      sharedFromUid: share.senderUid,
      sharedFromName: share.senderName,
      sharedDeckKey: share.id,
      createdAt: nowIso,
    };
    const newCards: CustomFlashcard[] = share.cards.map((c, idx) => ({
      id: `custom-fc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      front: c.front,
      back: c.back,
      subjectId: c.subjectId || share.subjectId,
      grade: stateRef.current.profile.grade,
      chapterTitle: share.groupName,
      groupId: copiedGroupId,
      createdAt: nowIso,
    }));

    setState((prev) => ({
      ...prev,
      flashcardGroups: [newGroup, ...prev.flashcardGroups],
      customFlashcards: [...newCards, ...prev.customFlashcards],
    }));

    await respondToSharedFlashcardGroup(share.id, 'accepted', copiedGroupId);
  };

  const launchCoopQuizFromCards = async (
    title: string,
    subjectId: SubjectId,
    rawCards: { id: string; front: string; back: string }[]
  ) => {
    if (!requireAccount()) return;
    if (rawCards.length === 0) return;
    const subj = getSubjectById(subjectId);
    const fallbackPool = subj.chapters.flatMap((c) =>
      c.questions.flatMap((q) => q.options)
    );
    const allBacks = rawCards.map((c) => c.back.trim()).filter(Boolean);

    const quizQuestions: QuizQuestion[] = rawCards.slice(0, 12).map((card, idx) => {
      const correct = card.back.trim() || 'Réponse attendue';
      const distractors: string[] = [];
      for (const candidate of allBacks) {
        if (candidate !== correct && !distractors.includes(candidate)) {
          distractors.push(candidate);
        }
        if (distractors.length >= 3) break;
      }
      for (const fallbackOpt of fallbackPool) {
        if (distractors.length >= 3) break;
        if (fallbackOpt !== correct && !distractors.includes(fallbackOpt)) {
          distractors.push(fallbackOpt);
        }
      }
      while (distractors.length < 3) {
        distractors.push(`Option ${distractors.length + 1}`);
      }
      const options = [correct, ...distractors.slice(0, 3)];
      const correctShift = idx % 4;
      const rotated = [
        ...options.slice(correctShift),
        ...options.slice(0, correctShift),
      ];
      const correctIndex = rotated.indexOf(correct);
      return {
        id: `coop-fc-${card.id}-${idx}`,
        question: card.front,
        options: rotated,
        correctIndex: correctIndex >= 0 ? correctIndex : 0,
        explanation: `Flashcard : ${correct}`,
        chapter: title,
      };
    });

    let roomCode: string | undefined;
    if (firebaseUser && (typeof navigator === 'undefined' || navigator.onLine)) {
      const room = await createCloudRoom({
        hostUid: firebaseUser.uid,
        hostName: stateRef.current.profile.name,
        mode: 'coop',
        grade: stateRef.current.profile.grade,
        subjectId,
        chapterTitle: `Flashcards : ${title}`,
        targetScore: 80,
      }).catch(() => null);
      if (room) roomCode = room;
    }

    setActiveQuiz({
      title: `Révision ensemble · ${title}`,
      subjectId,
      grade: stateRef.current.profile.grade,
      questionCount: quizQuestions.length,
      chapterId: 'express',
      questions: quizQuestions,
      durationSeconds: Math.max(180, quizQuestions.length * 40),
      roomCode,
      targetScore: 80,
      modeLabel: 'Flashcards à deux',
    });
  };

  const handleLaunchSharedDeckCoop = (
    group: FlashcardGroup,
    cards: CustomFlashcard[]
  ) => {
    void launchCoopQuizFromCards(
      group.name,
      group.subjectId ?? 'maths',
      cards.map((c) => ({ id: c.id, front: c.front, back: c.back }))
    );
  };

  const handleLaunchSharedGroupCoopByShare = (
    share: SharedFlashcardGroupRecord
  ) => {
    void launchCoopQuizFromCards(
      share.groupName,
      share.subjectId,
      share.cards.map((c, idx) => ({
        id: `${share.id}-${idx}`,
        front: c.front,
        back: c.back,
      }))
    );
  };

  const handleImportCourse = (
    title: string,
    folder: string,
    subjectId: SubjectId,
    content: string,
    targetGroup: CourseTargetGroup,
    imagePreview?: string
  ) => {
    if (!requireAccount()) return;
    const lines = content
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);

    const generatedCards = lines.slice(0, 15).map((line, idx) => {
      const colonParts = line.split(':');
      if (colonParts.length >= 2) {
        return {
          front: `Définis : ${colonParts[0].trim()}`,
          back: colonParts.slice(1).join(':').trim(),
        };
      }
      return {
        front: `${title} — Notion ${idx + 1}`,
        back: line,
      };
    });

    const courseId = `course-${Date.now()}`;
    const nowIso = new Date().toISOString();

    setState((prev) => {
      let resolvedGroup =
        targetGroup.mode === 'existing'
          ? prev.flashcardGroups.find((g) => g.id === targetGroup.groupId)
          : undefined;
      let nextGroups = prev.flashcardGroups;

      if (!resolvedGroup) {
        const groupName =
          targetGroup.mode === 'new' && targetGroup.groupName?.trim()
            ? targetGroup.groupName.trim()
            : title;
        resolvedGroup = {
          id: `fc-grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: groupName,
          colorId: defaultColorForSubject(subjectId),
          iconId: defaultIconForSubject(subjectId),
          subjectId,
          createdAt: nowIso,
        };
        nextGroups = [resolvedGroup, ...prev.flashcardGroups];
      }

      const newFlashcards: CustomFlashcard[] = generatedCards.map((fc, idx) => ({
        id: `custom-fc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        front: fc.front,
        back: fc.back,
        subjectId,
        grade: prev.profile.grade,
        chapterTitle: resolvedGroup!.name,
        groupId: resolvedGroup!.id,
        createdAt: nowIso,
        sourceCourseId: courseId,
      }));

      return {
        ...prev,
        flashcardGroups: nextGroups,
        customFlashcards: [...newFlashcards, ...prev.customFlashcards],
        importedCourses: [
          {
            id: courseId,
            title,
            folder,
            subjectId,
            content,
            imagePreview,
            createdAt: nowIso,
            generatedCards,
          },
          ...prev.importedCourses,
        ],
      };
    });
  };

  const handleSaveCourseCardsToGroup = (
    course: ImportedCourse,
    targetGroup: CourseTargetGroup
  ): number => {
    if (!requireAccount()) return 0;
    if (course.generatedCards.length === 0) return 0;
    const nowIso = new Date().toISOString();

    setState((prev) => {
      let resolvedGroup =
        targetGroup.mode === 'existing'
          ? prev.flashcardGroups.find((g) => g.id === targetGroup.groupId)
          : undefined;
      let nextGroups = prev.flashcardGroups;

      if (!resolvedGroup) {
        const groupName =
          targetGroup.mode === 'new' && targetGroup.groupName?.trim()
            ? targetGroup.groupName.trim()
            : course.title;
        resolvedGroup = {
          id: `fc-grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: groupName,
          colorId: defaultColorForSubject(course.subjectId),
          iconId: defaultIconForSubject(course.subjectId),
          subjectId: course.subjectId,
          createdAt: nowIso,
        };
        nextGroups = [resolvedGroup, ...prev.flashcardGroups];
      }

      const newFlashcards: CustomFlashcard[] = course.generatedCards.map(
        (fc, idx) => ({
          id: `custom-fc-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          front: fc.front,
          back: fc.back,
          subjectId: course.subjectId,
          grade: prev.profile.grade,
          chapterTitle: resolvedGroup!.name,
          groupId: resolvedGroup!.id,
          createdAt: nowIso,
          sourceCourseId: course.id,
        })
      );

      return {
        ...prev,
        flashcardGroups: nextGroups,
        customFlashcards: [...newFlashcards, ...prev.customFlashcards],
      };
    });

    return course.generatedCards.length;
  };

  const handleDeleteCourse = (courseId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      importedCourses: prev.importedCourses.filter((c) => c.id !== courseId),
    }));
  };

  const handleMarkErrorResolved = (errorId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      wrongQuestions: prev.wrongQuestions.map((w) =>
        w.id === errorId ? { ...w, resolved: true } : w
      ),
    }));
  };

  const handleAddPlannerTask = (taskInput: Omit<PlannerTask, 'id'>) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      plannerTasks: [
        {
          ...taskInput,
          id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        },
        ...prev.plannerTasks,
      ],
    }));
  };

  const handleTogglePlannerTask = (taskId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      plannerTasks: prev.plannerTasks.map((t) =>
        t.id === taskId ? { ...t, done: !t.done } : t
      ),
    }));
  };

  const handlePostponePlannerTask = (taskId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      plannerTasks: prev.plannerTasks.map((t) =>
        t.id === taskId ? postponeTaskOneDay(t) : t
      ),
    }));
  };

  const handleEditPlannerTask = (
    taskId: string,
    patch: Partial<PlannerTask>
  ) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      plannerTasks: prev.plannerTasks.map((t) =>
        t.id === taskId ? { ...t, ...patch } : t
      ),
    }));
  };

  const handleDeletePlannerTask = (taskId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      plannerTasks: prev.plannerTasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleAddPlannerExam = (
    examInput: Omit<PlannerExam, 'id' | 'createdAt'>
  ) => {
    if (!requireAccount()) return;
    const exam: PlannerExam = {
      ...examInput,
      id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    const generatedTasks = generateExamRevisionPlan({ exam });
    setState((prev) => ({
      ...prev,
      plannerExams: [exam, ...prev.plannerExams],
      plannerTasks: [...generatedTasks, ...prev.plannerTasks],
    }));
  };

  const handleDeletePlannerExam = (examId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      plannerExams: prev.plannerExams.filter((ex) => ex.id !== examId),
      plannerTasks: prev.plannerTasks.filter((t) => t.sourceExamId !== examId),
    }));
  };

  const handleTogglePlannerReminder = (enabled: boolean) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      plannerReminderEnabled: enabled,
      notificationPrefs: {
        ...prev.notificationPrefs,
        plannerReminderEnabled: enabled,
        categories: {
          ...prev.notificationPrefs.categories,
          plannerReminders: enabled,
        },
      },
    }));
  };

  const handleLaunchPlanningActivity = (
    kind: 'course' | 'flashcards' | 'quiz',
    subjectId: SubjectId,
    chapterTitle?: string
  ) => {
    if (kind === 'course') {
      navigateToMain('revise', 'courses');
      return;
    }
    if (kind === 'flashcards') {
      setFlashcardSubjectFilter(subjectId);
      setFlashcardChapterFilter(chapterTitle || 'all');
      setActiveTab('revise');
      setReviseSubView('flashcards');
      return;
    }
    void handleStartSubjectMission(subjectId, undefined, chapterTitle);
  };

  const handleLaunchChallenge = async (
    challengeOrRoomCode: string,
    isRoom?: boolean
  ) => {
    if (!requireAccount()) return;
    if (isRoom) {
      const room = cloudRooms.find((r) => r.code === challengeOrRoomCode);
      if (!room) return;
      const subj = getSubjectById(room.subjectId);
      const slug = SUBJECT_ID_TO_BANK_SLUG[room.subjectId];
      const bankQs = await queryBankQuestions({
        grade: room.grade,
        subjectSlug: slug,
        difficulty: room.mode === 'boss' ? 'difficile' : 'all',
        count: room.mode === 'eclair' ? 5 : 8,
      }).catch(() => []);
      const fallbackQs = subj.chapters.flatMap((c) => c.questions).slice(0, 5);
      setActiveQuiz({
        title: `Salon ${room.code} · ${room.hostName}`,
        subjectId: room.subjectId,
        chapterId: subj.chapters[0].id,
        questions: bankQs.length >= 3 ? bankQs : fallbackQs,
        durationSeconds: room.mode === 'eclair' ? 120 : 300,
        roomCode: room.code,
        targetScore: room.targetScore,
        modeLabel: room.mode.toUpperCase(),
      });
      return;
    }

    const ch = state.challenges.find((item) => item.id === challengeOrRoomCode);
    if (!ch) return;
    const subj = getSubjectById(ch.subjectId);
    const slug = ch.subjectSlug || SUBJECT_ID_TO_BANK_SLUG[ch.subjectId];
    const bankQs = await queryBankQuestions({
      grade: state.profile.grade,
      subjectSlug: slug,
      difficulty: ch.mode === 'boss' ? 'difficile' : 'all',
      count: ch.mode === 'eclair' ? 5 : 8,
    }).catch(() => []);
    const fallbackQs = subj.chapters.flatMap((c) => c.questions).slice(0, 5);
    setActiveQuiz({
      title: `Défi · ${ch.challengerName}`,
      subjectId: ch.subjectId,
      chapterId: subj.chapters[0].id,
      questions: bankQs.length >= 3 ? bankQs : fallbackQs,
      durationSeconds: ch.mode === 'eclair' ? 120 : 300,
      challengeId: ch.id,
      targetScore: ch.targetScore,
      modeLabel: ch.mode.toUpperCase(),
    });
  };

  const handleCreateChallenge = async (
    subjectId: SubjectId,
    mode: MultiplayerModeId,
    targetScore: number
  ) => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      throw new Error('Connecte-toi pour créer un salon multijoueur.');
    }
    const subj = getSubjectById(subjectId);
    await createCloudRoom({
      hostUid: firebaseUser.uid,
      hostName: state.profile.name,
      mode,
      grade: state.profile.grade,
      subjectId,
      chapterTitle: subj.chapters[0].title,
      targetScore,
    });
  };

  const handleJoinRoomByCode = async (code: string) => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      throw new Error('Connecte-toi pour rejoindre un salon par code.');
    }
    const room = await joinCloudRoom(code, firebaseUser.uid, state.profile.name);
    if (!room) {
      throw new Error(`Aucun salon trouvé avec le code ${code}.`);
    }
  };

  const handleSendFriendInviteByCode = async (code: string) => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      throw new Error('Connecte-toi pour envoyer une invitation par code ami.');
    }
    const card = await lookupFriendByCode(code);
    if (!card) {
      throw new Error(`Aucun élève trouvé avec le code ${code}.`);
    }
    await sendCloudFriendRequest(firebaseUser.uid, state.profile.name, card);
  };

  const handleRespondFriendRequest = async (
    requestId: string,
    status: 'accepted' | 'blocked'
  ) => {
    if (!requireAccount()) return;
    await respondCloudFriendRequest(requestId, status);
  };

  const handleBlockFriend = (friendId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      friends: prev.friends.map((f) =>
        f.id === friendId ? { ...f, blocked: true } : f
      ),
    }));
  };

  const handleUnblockLocalFriend = (friendId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      friends: prev.friends.map((f) =>
        f.id === friendId ? { ...f, blocked: false } : f
      ),
    }));
  };

  const handleUnblockCloudFriend = async (requestId: string) => {
    if (!requireAccount()) return;
    await unblockCloudFriendRequest(requestId);
  };

  const handleCreateGroup = async (name: string) => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      throw new Error('Connecte-toi pour créer un groupe d’étude.');
    }
    await createCloudGroup(firebaseUser.uid, state.profile.name, name);
  };

  const handleJoinGroupByCode = async (code: string) => {
    if (!firebaseUser) {
      setShowAuthModal(true);
      throw new Error('Connecte-toi pour rejoindre un groupe.');
    }
    const grp = await joinCloudGroup(code, firebaseUser.uid, state.profile.name);
    if (!grp) {
      throw new Error(`Aucun groupe trouvé avec le code ${code}.`);
    }
  };

  const handleSubmitReport = async (
    report: Omit<FeedbackReport, 'id' | 'status' | 'createdAt'>
  ) => {
    if (firebaseUser) {
      await submitCloudReport(firebaseUser.uid, state.profile.name, report);
      return;
    }
    setState((prev) => ({
      ...prev,
      feedbackReports: [
        {
          ...report,
          id: `rep-${Date.now()}`,
          status: 'enregistre',
          createdAt: new Date().toISOString(),
        },
        ...prev.feedbackReports,
      ],
    }));
  };

  const handleUpdateGrade = (grade: GradeLevel) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, grade },
    }));
  };

  const handleToggleSubject = (subjectId: SubjectId) => {
    if (!requireAccount()) return;
    setState((prev) => {
      const exists = prev.profile.enabledSubjects.includes(subjectId);
      if (exists && prev.profile.enabledSubjects.length <= 1) {
        return prev;
      }
      const next = exists
        ? prev.profile.enabledSubjects.filter((id) => id !== subjectId)
        : [...prev.profile.enabledSubjects, subjectId];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          enabledSubjects: PLANET_SUBJECTS.map((p) => p.id).filter((id) =>
            next.includes(id)
          ),
        },
      };
    });
  };

  const handleSaveProfile = (
    name: string,
    grade: GradeLevel,
    parentalConsent: boolean
  ) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name,
        grade,
        parentalConsentConfirmed: parentalConsent,
        isSignedIn: Boolean(firebaseUser),
      },
    }));
  };

  const handleSaveProfileCustomization = (payload: {
    name: string;
    grade: GradeLevel;
    customization: ProfileCustomization;
  }) => {
    if (!requireAccount()) return;
    setState((prev) => {
      const nextState: AppState = {
        ...prev,
        profile: {
          ...prev.profile,
          name: payload.name,
          grade: payload.grade,
          customization: payload.customization,
        },
      };
      if (firebaseUser) {
        void syncFriendProfile(firebaseUser.uid, nextState).catch(() => {});
      }
      return nextState;
    });
  };

  const applyEquippedShopItem = (
    prev: AppState,
    item: GalacticShopItem,
    targetPlanetId?: SubjectId
  ): AppState => {
    const nextShop = { ...prev.shop };
    let nextProfile = prev.profile;

    switch (item.category) {
      case 'rockets':
        nextShop.equippedRocketId = item.id;
        break;
      case 'satellites':
        nextShop.equippedSatelliteId = item.id;
        break;
      case 'decorations': {
        const exists = nextShop.equippedDecorIds.includes(item.id);
        nextShop.equippedDecorIds = exists
          ? nextShop.equippedDecorIds.filter((id) => id !== item.id)
          : [...nextShop.equippedDecorIds, item.id];
        break;
      }
      case 'galaxyBgs':
        nextShop.equippedGalaxyBgId = item.id;
        break;
      case 'planetSkins': {
        const planetKey = targetPlanetId ?? 'maths';
        const currentSkin = nextShop.equippedPlanetSkins[planetKey];
        const nextSkins = { ...nextShop.equippedPlanetSkins };
        if (currentSkin === item.id) {
          delete nextSkins[planetKey];
        } else {
          nextSkins[planetKey] = item.id;
        }
        nextShop.equippedPlanetSkins = nextSkins;
        break;
      }
      case 'profile': {
        if (item.profileTarget) {
          const baseCust = normalizeCustomization(prev.profile.customization);
          const updatedCust = { ...baseCust };
          if (item.profileTarget.kind === 'avatar') {
            updatedCust.avatarMode = 'preset';
            updatedCust.avatarPresetId = item.profileTarget.presetId;
          } else if (item.profileTarget.kind === 'frame') {
            updatedCust.avatarFrameId = item.profileTarget.presetId;
          } else if (item.profileTarget.kind === 'banner') {
            updatedCust.bannerMode = 'preset';
            updatedCust.bannerPresetId = item.profileTarget.presetId;
          } else if (item.profileTarget.kind === 'title') {
            updatedCust.customTitle = item.profileTarget.presetId;
          }
          nextProfile = { ...prev.profile, customization: updatedCust };
        }
        break;
      }
    }

    return {
      ...prev,
      profile: nextProfile,
      shop: nextShop,
    };
  };

  const handleUnlockShopItem = (item: GalacticShopItem) => {
    if (!requireAccount()) return;
    setState((prev) => {
      if (prev.shop.unlockedItemIds.includes(item.id)) return prev;
      if (prev.shop.virtualPoints < item.pricePoints) return prev;
      const unlockedState: AppState = {
        ...prev,
        shop: {
          ...prev.shop,
          virtualPoints: prev.shop.virtualPoints - item.pricePoints,
          unlockedItemIds: [...prev.shop.unlockedItemIds, item.id],
        },
      };
      return applyEquippedShopItem(unlockedState, item);
    });
  };

  const handleEquipShopItem = (
    item: GalacticShopItem,
    targetPlanetId?: SubjectId
  ) => {
    if (!requireAccount()) return;
    setState((prev) => {
      const owned =
        item.pricePoints === 0 || prev.shop.unlockedItemIds.includes(item.id);
      if (!owned) return prev;
      return applyEquippedShopItem(prev, item, targetPlanetId);
    });
  };

  const handleUpdateGalaxyPrefs = (patch: Partial<GalaxyStatePrefs>) => {
    const patchKeys = Object.keys(patch);
    const isOnlyLightweightToggle =
      patchKeys.length === 1 && patchKeys[0] === 'lightweightGraphics';
    if (!isOnlyLightweightToggle && !requireAccount()) return;

    setState((prev) => {
      const base = prev.galaxyPrefs ?? DEFAULT_GALAXY_PREFS;
      return {
        ...prev,
        galaxyPrefs: {
          ...base,
          ...patch,
          customPlanetNames:
            patch.customPlanetNames ?? base.customPlanetNames,
          planetFlags: patch.planetFlags ?? base.planetFlags,
          discoveredNodeIds:
            patch.discoveredNodeIds ?? base.discoveredNodeIds,
          earnedTrophyIds: patch.earnedTrophyIds ?? base.earnedTrophyIds,
          completedMissionIds:
            patch.completedMissionIds ?? base.completedMissionIds,
          personalGoals: patch.personalGoals ?? base.personalGoals,
        },
      };
    });
  };

  const handleSaveOfflinePack = (pack: OfflinePackRecord) => {
    if (!requireAccount()) return;
    setState((prev) => {
      const filtered = prev.offlinePacks.filter((p) => p.id !== pack.id);
      return {
        ...prev,
        offlinePacks: [pack, ...filtered].slice(0, 30),
      };
    });
  };

  const handleRemoveOfflinePack = (packId: string) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      offlinePacks: prev.offlinePacks.filter((p) => p.id !== packId),
    }));
  };

  const handleUpdateNotificationPrefs = (prefs: NotificationPreferences) => {
    if (!requireAccount()) return;
    setState((prev) => ({
      ...prev,
      notificationPrefs: prefs,
    }));
  };

  const handleMarkNotificationsRead = (ids: string[]) => {
    if (ids.length === 0) return;
    setState((prev) => {
      const merged = Array.from(
        new Set([...prev.readNotificationIds, ...ids])
      ).slice(-200);
      return {
        ...prev,
        readNotificationIds: merged,
      };
    });
  };

  const handleFinishWelcomeTutorial = () => {
    setShowWelcomeTutorial(false);
    setState((prev) => ({
      ...prev,
      hasSeenWelcomeTutorial: true,
    }));
  };

  const handleSignOut = () => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: 'Explorateur',
        email: undefined,
        isSignedIn: false,
      },
    }));
  };

  const handleDeleteAccount = async () => {
    await deleteCloudAccount(state.profile.friendCode);
    setState(DEFAULT_APP_STATE);
    navigateToMain('home');
  };

  const handleResetProgress = () => {
    setState(DEFAULT_APP_STATE);
    navigateToMain('home');
  };

  const navItems: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Accueil', icon: <Home className="w-4 h-4" /> },
    { id: 'revise', label: 'Réviser', icon: <Layers className="w-4 h-4" /> },
    { id: 'galaxy', label: 'Galaxie', icon: <Compass className="w-4 h-4" /> },
    { id: 'space', label: 'Mon espace', icon: <User className="w-4 h-4" /> },
  ];

  const reduceEffects =
    state.profile.customization?.visualEffectsEnabled === false ||
    Boolean(state.galaxyPrefs?.lightweightGraphics);

  return (
    <div
      className={`cosmic-canvas min-h-screen flex flex-col ${
        reduceEffects ? 'reduce-effects' : ''
      }`}
    >
      {/* Top Header */}
      <header className="print:hidden sticky top-0 z-30 pt-safe backdrop-blur-md bg-white/90 dark:bg-[#090A1E]/90 border-b border-slate-200 dark:border-[#1E2252]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-15 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigateToMain('home')}
            className="min-h-[44px] flex items-center gap-2 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <BrandLogoIcon size={30} />
            <span className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white">
              QuizFlash
            </span>
          </button>

          {/* Desktop 4-Destination Navigation */}
          <nav
            aria-label="Menu principal"
            className="hidden lg:flex items-center gap-1.5 text-sm font-bold"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToMain(item.id)}
                  className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-2 border-slate-950 shadow-[0_2px_0_#09091a]'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#171A46]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
            <PWAInstallButton />

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setShowGlobalSearch(true)}
              aria-label="Recherche globale (Ctrl+K)"
              title="Rechercher partout (Ctrl+K)"
              className="touch-target px-2.5 sm:px-3 rounded-xl bg-slate-100 dark:bg-[#15173D] hover:bg-slate-200 dark:hover:bg-[#1E2154] border border-slate-300 dark:border-[#32377A] flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 text-indigo-500 dark:text-amber-300" />
              <span className="hidden xl:inline text-xs font-bold">
                Rechercher
              </span>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications((p) => !p)}
                aria-label="Notifications"
                title="Centre de notifications"
                className="relative touch-target rounded-xl bg-slate-100 dark:bg-[#15173D] hover:bg-slate-200 dark:hover:bg-[#1E2154] border border-slate-300 dark:border-[#32377A] flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4 text-amber-500 dark:text-amber-300" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold font-mono-num flex items-center justify-center border-2 border-white dark:border-[#090A1E]">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <NotificationsPopover
                  state={state}
                  notifications={appNotifications}
                  onClose={() => setShowNotifications(false)}
                  onMarkAllRead={(ids) => handleMarkNotificationsRead(ids)}
                  onMarkOneRead={(id) => handleMarkNotificationsRead([id])}
                  onUpdatePrefs={handleUpdateNotificationPrefs}
                  onOpenTarget={(tab, isFeedback) => {
                    setShowNotifications(false);
                    if (isFeedback) {
                      setActiveInfoPage('feedback');
                    } else {
                      navigateLegacyTab(tab);
                    }
                  }}
                />
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                state.theme === 'dark'
                  ? 'Passer au thème clair'
                  : 'Passer au thème sombre'
              }
              className="touch-target rounded-xl bg-slate-100 dark:bg-[#15173D] hover:bg-slate-200 dark:hover:bg-[#1E2154] border border-slate-300 dark:border-[#32377A] flex items-center justify-center text-amber-500 dark:text-amber-300 transition-colors cursor-pointer"
            >
              {state.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              aria-label={
                state.profile.isSignedIn
                  ? `Compte ${state.profile.name}`
                  : 'Connexion'
              }
              className="pop-btn min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-slate-100 dark:bg-[#161942] hover:bg-slate-200 dark:hover:bg-[#1F2359] text-slate-900 dark:text-slate-100 text-xs sm:text-sm font-semibold border border-slate-300 dark:border-[#353A82] cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 text-indigo-500 dark:text-indigo-300 shrink-0" />
              <span className="hidden sm:inline">
                {firebaseUser ? state.profile.name : 'Connexion'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 w-full mx-auto px-3 sm:px-6 pt-4 sm:pt-6 pb-nav-safe lg:pb-10 ${
          activeTab === 'galaxy' ? 'max-w-6xl' : 'max-w-5xl'
        }`}
      >
        {activeTab === 'home' && (
          <HomePage
            state={state}
            isGuest={isGuest}
            onOpenConnectPrompt={() => setShowAuthModal(true)}
            onOpenRevise={(sub) => navigateToMain('revise', sub ?? 'hub')}
            onOpenGalaxy={(subjId) => handleOpenGalaxy(subjId, false)}
            onOpenSpace={(sub) => navigateToMain('space', sub ?? 'hub')}
            onOpenChapter={handleOpenChapter}
            onQuickQuiz={(subjId) => {
              void handleStartExpressMission(subjId);
            }}
            onOpenInfoPage={(p) => setActiveInfoPage(p)}
          />
        )}

        {activeTab === 'revise' && (
          <ReviseHubPage
            state={state}
            isGuest={isGuest}
            subView={reviseSubView}
            onSelectSubView={(sub) => setReviseSubView(sub)}
          >
            <Suspense fallback={<LazySectionFallback />}>
              {reviseSubView === 'quiz' && (
                <QuizPage
                  state={state}
                  isGuest={isGuest}
                  onOpenConnectPrompt={() => setShowAuthModal(true)}
                  onLaunchQuiz={(config) => setActiveQuiz(config)}
                  onLaunchWrongQuestionsQuiz={handleLaunchWrongQuestionsQuiz}
                  onSaveOfflinePack={handleSaveOfflinePack}
                />
              )}

              {reviseSubView === 'flashcards' && (
                <FlashcardsPage
                  state={state}
                  isGuest={isGuest}
                  isCloudSignedIn={Boolean(firebaseUser)}
                  acceptedCloudFriends={acceptedCloudFriends}
                  incomingSharedGroups={sharedGroupsData.incoming}
                  sentSharedGroups={sharedGroupsData.sent}
                  initialSubjectFilter={flashcardSubjectFilter}
                  initialChapterTitle={flashcardChapterFilter}
                  keyboardPreference={state.keyboardPreference}
                  onToggleKeyboardPreference={handleToggleKeyboardPreference}
                  onMarkFlashcard={handleMarkFlashcard}
                  onCreateFlashcardGroup={handleCreateFlashcardGroup}
                  onUpdateFlashcardGroup={handleUpdateFlashcardGroup}
                  onDeleteFlashcardGroup={handleDeleteFlashcardGroup}
                  onSaveCustomFlashcard={handleSaveCustomFlashcard}
                  onMoveCustomFlashcard={handleMoveCustomFlashcard}
                  onDeleteCustomFlashcard={handleDeleteCustomFlashcard}
                  onUpdateSession={handleUpdateFlashcardSession}
                  onShareGroupWithFriend={handleShareFlashcardGroup}
                  onRespondSharedGroup={handleRespondSharedFlashcardGroup}
                  onLaunchSharedDeckCoop={handleLaunchSharedDeckCoop}
                  onLogFlashcardSession={handleLogFlashcardSession}
                  onOpenConnectPrompt={() => setShowAuthModal(true)}
                  onGoToCourses={() => handleOpenCoursesTab('courses')}
                />
              )}

              {reviseSubView === 'courses' && (
                <CoursesPage
                  state={state}
                  isGuest={isGuest}
                  onOpenConnectPrompt={() => setShowAuthModal(true)}
                  activeSubTab={coursesSubTab}
                  onChangeSubTab={setCoursesSubTab}
                  onImportCourse={handleImportCourse}
                  onSaveCourseCardsToGroup={handleSaveCourseCardsToGroup}
                  onDeleteCourse={handleDeleteCourse}
                  onOpenCourseInFlashcards={(course) => {
                    setFlashcardSubjectFilter(course.subjectId);
                    setFlashcardChapterFilter(`course:${course.title}`);
                    setActiveTab('revise');
                    setReviseSubView('flashcards');
                  }}
                  onLaunchQuiz={(config) => setActiveQuiz(config)}
                  onLaunchWrongQuestionsQuiz={handleLaunchWrongQuestionsQuiz}
                  onMarkErrorResolved={handleMarkErrorResolved}
                />
              )}
            </Suspense>
          </ReviseHubPage>
        )}

        {activeTab === 'galaxy' && (
          <Suspense fallback={<LazySectionFallback />}>
            <GalaxyPage
              state={state}
              isGuest={isGuest}
              onOpenConnectPrompt={() => setShowAuthModal(true)}
              initialSubjectId={galaxyInitialSubject}
              initialShowShop={galaxyInitialShowShop}
              selectedChapter={selectedChapter}
              onSelectChapter={(ch) => {
                if (ch) markChapterVisited(ch.id);
                setSelectedChapter(ch);
              }}
              onLaunchQuiz={(quiz) => setActiveQuiz(quiz)}
              onOpenFlashcardsForChapter={handleOpenFlashcardsForChapter}
              onUnlockShopItem={handleUnlockShopItem}
              onEquipShopItem={handleEquipShopItem}
              onUpdateGalaxyPrefs={handleUpdateGalaxyPrefs}
            />
          </Suspense>
        )}

        {activeTab === 'space' && (
          <MySpacePage
            state={state}
            isGuest={isGuest}
            subView={spaceSubView}
            onSelectSubView={(sub) => setSpaceSubView(sub)}
            onOpenConnectPrompt={() => setShowAuthModal(true)}
            onToggleTheme={toggleTheme}
            onUpdateGrade={handleUpdateGrade}
            onToggleKeyboardPreference={handleToggleKeyboardPreference}
            onToggleLightweightGalaxy={(next) =>
              handleUpdateGalaxyPrefs({ lightweightGraphics: next })
            }
            onOpenTutorial={() => setShowWelcomeTutorial(true)}
            onOpenInfoPage={(p) => setActiveInfoPage(p)}
            onRelaunchMission={(m) => {
              void handleRelaunchMission(m);
            }}
            onLaunchWrongQuestionsQuiz={handleLaunchWrongQuestionsQuiz}
            onResetProgress={handleResetProgress}
            onSignOut={firebaseUser ? handleSignOut : undefined}
          >
            <Suspense fallback={<LazySectionFallback />}>
              {spaceSubView === 'planning' && (
                <PlanningPage
                  state={state}
                  isGuest={isGuest}
                  onOpenConnectPrompt={() => setShowAuthModal(true)}
                  onAddTask={handleAddPlannerTask}
                  onToggleTask={handleTogglePlannerTask}
                  onPostponeTask={handlePostponePlannerTask}
                  onEditTask={handleEditPlannerTask}
                  onDeleteTask={handleDeletePlannerTask}
                  onAddExam={handleAddPlannerExam}
                  onDeleteExam={handleDeletePlannerExam}
                  onToggleReminder={handleTogglePlannerReminder}
                  onLaunchActivity={handleLaunchPlanningActivity}
                />
              )}

              {spaceSubView === 'friends' && (
                <FriendsPage
                  state={state}
                  isGuest={isGuest}
                  isCloudSignedIn={Boolean(firebaseUser)}
                  currentUid={firebaseUser?.uid}
                  cloudRequests={cloudRequests}
                  cloudRooms={cloudRooms}
                  cloudGroups={cloudGroups}
                  incomingSharedGroups={sharedGroupsData.incoming}
                  onRespondSharedGroup={handleRespondSharedFlashcardGroup}
                  onLaunchSharedGroupCoopByShare={handleLaunchSharedGroupCoopByShare}
                  onSendFriendInviteByCode={handleSendFriendInviteByCode}
                  onRespondFriendRequest={handleRespondFriendRequest}
                  onBlockLocalFriend={handleBlockFriend}
                  onCreateGroup={handleCreateGroup}
                  onJoinGroupByCode={handleJoinGroupByCode}
                  onLaunchChallenge={handleLaunchChallenge}
                  onCreateChallenge={handleCreateChallenge}
                  onJoinRoomByCode={handleJoinRoomByCode}
                  onOpenConnectPrompt={() => setShowAuthModal(true)}
                />
              )}

              {spaceSubView === 'profile' && (
                <ProfilePage
                  state={state}
                  isGuest={isGuest}
                  firebaseUser={firebaseUser}
                  cloudRequests={cloudRequests}
                  isVerifiedAdmin={isVerifiedAdmin}
                  isCloudSignedIn={Boolean(firebaseUser)}
                  isSyncingCloud={isSyncingCloud}
                  keyboardPreference={state.keyboardPreference}
                  onToggleKeyboardPreference={handleToggleKeyboardPreference}
                  lightweightGalaxy={Boolean(state.galaxyPrefs?.lightweightGraphics)}
                  onToggleLightweightGalaxy={(next) =>
                    handleUpdateGalaxyPrefs({ lightweightGraphics: next })
                  }
                  onUpdateGrade={handleUpdateGrade}
                  onToggleSubject={handleToggleSubject}
                  onToggleTheme={toggleTheme}
                  onSaveProfileCustomization={handleSaveProfileCustomization}
                  onUpdateNotificationPrefs={handleUpdateNotificationPrefs}
                  onUnblockCloudFriend={handleUnblockCloudFriend}
                  onUnblockLocalFriend={handleUnblockLocalFriend}
                  onRelaunchMission={(m) => {
                    void handleRelaunchMission(m);
                  }}
                  onLaunchWrongQuestionsQuiz={handleLaunchWrongQuestionsQuiz}
                  onSyncNow={
                    firebaseUser
                      ? () => flushCloudSync(firebaseUser.uid)
                      : undefined
                  }
                  onRemoveOfflinePack={handleRemoveOfflinePack}
                  onOpenWelcomeTutorial={() => setShowWelcomeTutorial(true)}
                  onOpenSignIn={() => setShowAuthModal(true)}
                  onSignOut={handleSignOut}
                  onDeleteAccount={handleDeleteAccount}
                  onOpenAdminPanel={() => setShowAdminModal(true)}
                  onOpenInfoPage={(p) => setActiveInfoPage(p)}
                  onResetProgress={handleResetProgress}
                />
              )}
            </Suspense>
          </MySpacePage>
        )}
      </main>

      {/* Mobile Bottom Dock — 4 Clean Primary Destinations */}
      <nav
        aria-label="Navigation mobile"
        className="print:hidden lg:hidden fixed bottom-0 inset-x-0 z-30 pb-safe bg-white/95 dark:bg-[#0B0D24]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#23275C]"
      >
        <div className="px-2 pt-1.5 grid grid-cols-4 gap-1.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToMain(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap min-w-0 ${
                  isActive
                    ? 'bg-amber-400 text-slate-950 border-2 border-slate-950 shadow-[0_2px_0_#09091a]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {item.icon}
                <span className="truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator
        pendingSyncCount={state.pendingCloudSync.pendingMissions.length}
      />

      {/* Modals */}
      {showGlobalSearch && (
        <Suspense fallback={null}>
          <GlobalSearchModal
            state={state}
            acceptedFriends={acceptedCloudFriends}
            onClose={() => setShowGlobalSearch(false)}
            onNavigateTab={navigateLegacyTab}
            onOpenGalaxyChapter={handleOpenChapter}
            onOpenGalaxySubject={(subjId) => handleOpenGalaxy(subjId, false)}
            onOpenGalaxyShop={() => handleOpenGalaxy(undefined, true)}
            onLaunchSubjectQuiz={(subjId, chTitle) => {
              void handleStartSubjectMission(subjId, undefined, chTitle);
            }}
            onOpenFlashcardsForGroup={(group) => {
              setFlashcardSubjectFilter(group.subjectId ?? 'all');
              setFlashcardChapterFilter(group.name);
              setActiveTab('revise');
              setReviseSubView('flashcards');
            }}
            onLaunchWrongQuestionsQuiz={handleLaunchWrongQuestionsQuiz}
          />
        </Suspense>
      )}

      {showWelcomeTutorial && (
        <WelcomeTutorialModal
          studentName={state.profile.name}
          onFinish={handleFinishWelcomeTutorial}
        />
      )}

      {activeQuiz && (
        <QuizSessionModal
          quiz={activeQuiz}
          keyboardPreference={state.keyboardPreference}
          onToggleKeyboardPreference={handleToggleKeyboardPreference}
          onClose={() => setActiveQuiz(null)}
          onReportQuestion={(q) => {
            setReportedQuestionId(q.id);
            setActiveInfoPage('feedback');
          }}
          onRoomProgress={(roomCode, payload) => {
            if (!firebaseUser) return;
            void updateCloudRoomScore(roomCode, firebaseUser.uid, {
              displayName: state.profile.name,
              ...payload,
            }).catch(() => {});
          }}
          onComplete={handleQuizComplete}
        />
      )}

      {showAuthModal && (
        <AuthModal
          state={state}
          firebaseUser={firebaseUser}
          initialError={authRedirectError}
          onClose={() => {
            setShowAuthModal(false);
            setAuthRedirectError(null);
          }}
          onSaveProfile={handleSaveProfile}
          onSignOut={handleSignOut}
          onDeleteAccount={handleDeleteAccount}
        />
      )}

      {showAdminModal && isVerifiedAdmin && firebaseUser && (
        <Suspense fallback={null}>
          <AdminPanelModal
            adminUid={firebaseUser.uid}
            adminEmail={firebaseUser.email || ADMIN_EMAIL}
            onQuestionsChanged={async () => {
              const customQs = await fetchPublishedCustomQuestions();
              setCustomQuestionsCache(customQs);
            }}
            onClose={() => setShowAdminModal(false)}
          />
        </Suspense>
      )}

      {showCustomizeModal && (
        <CustomizeGalaxyModal
          state={state}
          onClose={() => setShowCustomizeModal(false)}
          onUpdateGrade={handleUpdateGrade}
          onToggleSubject={handleToggleSubject}
        />
      )}

      {activeInfoPage && (
        <InfoPagesModal
          page={activeInfoPage}
          state={state}
          cloudReports={firebaseUser ? cloudReports : undefined}
          preFilledQuestionId={reportedQuestionId}
          onChangePage={(p) => setActiveInfoPage(p)}
          onSubmitReport={handleSubmitReport}
          onClose={() => {
            setActiveInfoPage(null);
            setReportedQuestionId(undefined);
          }}
        />
      )}
    </div>
  );
}

export default App;
