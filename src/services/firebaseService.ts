import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteUser, User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AppState,
  CustomFlashcard,
  DifficultyLevel,
  FeedbackReport,
  FlashcardGroup,
  FlashcardGroupColorId,
  FlashcardGroupIconId,
  FlashcardSessionEntry,
  FlashcardSrsRecord,
  FriendChallenge,
  GalaxyShopState,
  GalaxyStatePrefs,
  GradeLevel,
  ImportedCourse,
  KeyboardPreference,
  MissionHistoryEntry,
  MultiplayerModeId,
  NotificationPreferences,
  OfflinePackRecord,
  PlannerExam,
  PlannerTask,
  ProfileCustomization,
  ProfilePrivacySettings,
  QuizQuestion,
  SharedFlashcardCardPayload,
  SharedFlashcardGroupRecord,
  SubjectId,
  UserProfile,
  WrongQuestionRecord,
} from '../types';
import {
  DEFAULT_PRIVACY_SETTINGS,
  getStudentProgress,
  normalizeCustomization,
} from '../data/cosmetics';
import {
  DEFAULT_GALAXY_PREFS,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_SHOP_STATE,
  normalizeGalaxyPrefs,
  normalizeNotificationPrefs,
  normalizeShopState,
} from '../utils/storage';
import { isSafeImageDataUrl } from '../utils/imageSecurity';

export interface CloudUserBundle {
  profile: UserProfile;
  missions: MissionHistoryEntry[];
}

export interface CloudFriendCodeCard {
  uid: string;
  friendCode: string;
  displayName: string;
  grade: GradeLevel;
  xp: number;
}

export interface CloudFriendRequest {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  status: 'pending' | 'accepted' | 'blocked';
  createdAt: string;
}

export interface CloudRoom {
  code: string;
  hostUid: string;
  hostName: string;
  mode: MultiplayerModeId;
  grade: GradeLevel;
  subjectId: SubjectId;
  chapterTitle: string;
  targetScore: number;
  status: 'open' | 'active' | 'finished';
  participantUids: string[];
  createdAt: string;
}

export interface CloudRoomScore {
  uid: string;
  displayName: string;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  paused: boolean;
  finished: boolean;
  updatedAt: string;
}

export interface CloudGroup {
  inviteCode: string;
  name: string;
  ownerUid: string;
  memberUids: string[];
  memberNames: string[];
  createdAt: string;
}

export interface CloudReportItem extends FeedbackReport {
  authorUid: string;
  authorName: string;
  adminNote?: string;
}

export interface CloudCustomQuestion {
  id: string;
  grade: GradeLevel;
  subject: string;
  chapter: string;
  difficulty: 'facile' | 'moyen' | 'difficile';
  prompt: string;
  choices: [string, string, string, string];
  answer: number;
  explanation: string;
  published: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface SharedFriendProfile {
  uid: string;
  displayName: string;
  grade?: GradeLevel;
  customization: ProfileCustomization;
  unlockedPlanets: SubjectId[];
  xp: number;
  quizzesCount: number;
  masteredFlashcardsCount: number;
  privacy: ProfilePrivacySettings;
  updatedAt: string;
}

const VALID_GRADES: GradeLevel[] = ['6e', '5e', '4e', '3e', '2de', '1re', 'terminale'];

function clampText(value: string, minLen: number, maxLen: number, fallback: string): string {
  const cleaned = value.trim().slice(0, maxLen);
  if (cleaned.length < minLen) return fallback.slice(0, maxLen);
  return cleaned;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return (cleaned || `id-${Date.now()}`).slice(0, 128);
}

function makeUniqueFriendCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `QF-${clean.slice(0, 8) || 'STAR01'}`;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function loadOrCreateCloudProfile(
  user: User,
  localFallback: UserProfile
): Promise<CloudUserBundle> {
  const uid = sanitizeId(user.uid);
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  let cloudProfile: UserProfile;

  if (snap.exists()) {
    const data = snap.data();
    cloudProfile = {
      name: typeof data.displayName === 'string' ? data.displayName : localFallback.name,
      email: user.email ?? undefined,
      grade: VALID_GRADES.includes(data.grade) ? data.grade : localFallback.grade,
      isSignedIn: true,
      isMinorProtected: Boolean(data.isMinorProtected),
      parentalConsentConfirmed: Boolean(data.parentalConsentConfirmed),
      xp: typeof data.xp === 'number' ? data.xp : localFallback.xp,
      streakDays: typeof data.streakDays === 'number' ? data.streakDays : localFallback.streakDays,
      friendCode:
        typeof data.friendCode === 'string' ? data.friendCode : makeUniqueFriendCode(uid),
      enabledSubjects:
        Array.isArray(data.enabledSubjects) && data.enabledSubjects.length > 0
          ? (data.enabledSubjects as SubjectId[])
          : localFallback.enabledSubjects,
    };
  } else {
    const uniqueCode = makeUniqueFriendCode(uid);
    const displayName = clampText(
      user.displayName || (localFallback.name !== 'Explorateur' ? localFallback.name : 'Explorateur'),
      1,
      60,
      'Explorateur'
    );
    const enabledSubjects =
      localFallback.enabledSubjects.length > 0
        ? localFallback.enabledSubjects.slice(0, 10)
        : (['maths', 'francais'] as SubjectId[]);

    try {
      await setDoc(userRef, {
        uid,
        displayName,
        grade: localFallback.grade,
        friendCode: uniqueCode,
        xp: Math.max(0, Math.min(10000000, Math.round(localFallback.xp))),
        streakDays: Math.max(0, Math.min(10000, Math.round(localFallback.streakDays))),
        enabledSubjects,
        isMinorProtected: localFallback.isMinorProtected,
        parentalConsentConfirmed: localFallback.parentalConsentConfirmed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }

    cloudProfile = {
      ...localFallback,
      name: displayName,
      email: user.email ?? undefined,
      isSignedIn: true,
      friendCode: uniqueCode,
      enabledSubjects,
    };
  }

  // Sync public non-PII friendCode card
  const codeId = sanitizeId(cloudProfile.friendCode);
  const codePath = `friendCodes/${codeId}`;
  try {
    await setDoc(doc(db, 'friendCodes', codeId), {
      uid,
      friendCode: codeId,
      displayName: clampText(cloudProfile.name, 1, 60, 'Explorateur'),
      grade: cloudProfile.grade,
      xp: Math.max(0, Math.min(10000000, Math.round(cloudProfile.xp))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, codePath);
  }

  // Load recent mission history (bounded)
  const missionsPath = `users/${uid}/missions`;
  let missions: MissionHistoryEntry[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'missions'),
      orderBy('completedAt', 'desc'),
      limit(30)
    );
    const mSnap = await getDocs(q);
    missions = mSnap.docs.map((d) => {
      const m = d.data();
      return {
        id: d.id,
        subjectId: (m.subjectId as SubjectId) ?? 'maths',
        subjectLabel: typeof m.subjectLabel === 'string' ? m.subjectLabel : undefined,
        chapterId: typeof m.chapterId === 'string' ? m.chapterId : 'express',
        chapterTitle: typeof m.chapterTitle === 'string' ? m.chapterTitle : 'Mission',
        scorePercent: typeof m.scorePercent === 'number' ? m.scorePercent : 0,
        correctCount: typeof m.correctCount === 'number' ? m.correctCount : 0,
        totalCount: typeof m.totalCount === 'number' ? m.totalCount : 1,
        completedAt: toIsoString(m.completedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, missionsPath);
  }

  return { profile: cloudProfile, missions };
}

export async function updateCloudProfile(uid: string, profile: UserProfile): Promise<void> {
  const safeUid = sanitizeId(uid);
  const userPath = `users/${safeUid}`;
  const displayName = clampText(profile.name, 1, 60, 'Explorateur');
  const enabledSubjects =
    profile.enabledSubjects.length > 0 ? profile.enabledSubjects.slice(0, 10) : (['maths'] as SubjectId[]);
  const xp = Math.max(0, Math.min(10000000, Math.round(profile.xp)));
  const streakDays = Math.max(0, Math.min(10000, Math.round(profile.streakDays)));

  try {
    await updateDoc(doc(db, 'users', safeUid), {
      displayName,
      grade: profile.grade,
      xp,
      streakDays,
      enabledSubjects,
      isMinorProtected: profile.isMinorProtected,
      parentalConsentConfirmed: profile.parentalConsentConfirmed,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }

  const codeId = sanitizeId(profile.friendCode);
  const codePath = `friendCodes/${codeId}`;
  try {
    await setDoc(doc(db, 'friendCodes', codeId), {
      uid: safeUid,
      friendCode: codeId,
      displayName,
      grade: profile.grade,
      xp,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, codePath);
  }
}

export async function recordCloudMission(
  uid: string,
  mission: Omit<MissionHistoryEntry, 'completedAt'>
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const missionId = sanitizeId(mission.id);
  const path = `users/${safeUid}/missions/${missionId}`;

  const totalCount = Math.max(1, Math.min(200, Math.round(mission.totalCount)));
  const correctCount = Math.max(0, Math.min(totalCount, Math.round(mission.correctCount)));
  const scorePercent = Math.max(0, Math.min(100, Math.round(mission.scorePercent)));

  try {
    await setDoc(doc(db, 'users', safeUid, 'missions', missionId), {
      uid: safeUid,
      subjectId: clampText(mission.subjectId, 1, 40, 'maths'),
      subjectLabel: clampText(mission.subjectLabel || mission.subjectId, 1, 80, 'Matière'),
      chapterId: clampText(mission.chapterId, 1, 160, 'express'),
      chapterTitle: clampText(mission.chapterTitle, 1, 160, 'Mission'),
      scorePercent,
      correctCount,
      totalCount,
      completedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCloudAccount(friendCode: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;
  const uid = sanitizeId(currentUser.uid);

  // Delete all missions & sync docs first (paginated loop for missions)
  const missionsPath = `users/${uid}/missions`;
  try {
    for (let i = 0; i < 10; i++) {
      const mSnap = await getDocs(query(collection(db, 'users', uid, 'missions'), limit(50)));
      if (mSnap.empty) break;
      await Promise.all(mSnap.docs.map((d) => deleteDoc(d.ref)));
      if (mSnap.docs.length < 50) break;
    }
    const sSnap = await getDocs(query(collection(db, 'users', uid, 'sync'), limit(10)));
    await Promise.all(sSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, missionsPath);
  }

  // Delete friendCode card & friendProfile
  const codeId = sanitizeId(friendCode);
  try {
    await deleteDoc(doc(db, 'friendCodes', codeId));
  } catch {
    // Ignore if already deleted
  }
  try {
    await deleteDoc(doc(db, 'friendProfiles', uid));
  } catch {
    // Ignore if already deleted
  }

  // Delete user doc
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }

  await deleteUser(currentUser);
}

// ==========================================
// MULTI-DEVICE USER DATA SYNC BUNDLE
// ==========================================

export interface CloudSyncBundleData {
  learning?: {
    masteredFlashcardIds: string[];
    reviewFlashcardIds: string[];
    recentChapterIds: string[];
    adaptiveDifficultyBySubject: Partial<Record<string, DifficultyLevel>>;
    wrongQuestions: WrongQuestionRecord[];
    srsCards: Record<string, FlashcardSrsRecord>;
    flashcardHistory: FlashcardSessionEntry[];
  };
  courses?: {
    flashcardGroups: FlashcardGroup[];
    customFlashcards: CustomFlashcard[];
    importedCourses: ImportedCourse[];
  };
  planner?: {
    plannerTasks: PlannerTask[];
    plannerExams: PlannerExam[];
    challenges: FriendChallenge[];
  };
  cosmetics?: {
    shop: GalaxyShopState;
    customization: ProfileCustomization;
    galaxyPrefs: GalaxyStatePrefs;
  };
  preferences?: {
    theme: 'light' | 'dark';
    hasSeenWelcomeTutorial: boolean;
    notificationPrefs: NotificationPreferences;
    keyboardPreference: KeyboardPreference;
    plannerReminderEnabled: boolean;
    readNotificationIds: string[];
    offlinePacks: OfflinePackRecord[];
  };
}

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== Object.prototype && proto !== null) {
      return val;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

export async function pushUserSyncBundle(
  uid: string,
  state: AppState
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const custom = normalizeCustomization(state.profile.customization);
  const safeGalaxyPrefs = normalizeGalaxyPrefs(state.galaxyPrefs);

  const safeCustom: ProfileCustomization = {
    ...custom,
    avatarPhotoDataUrl:
      custom.avatarPhotoDataUrl && custom.avatarPhotoDataUrl.length <= 24000
        ? custom.avatarPhotoDataUrl
        : undefined,
    bannerPhotoDataUrl:
      custom.bannerPhotoDataUrl && custom.bannerPhotoDataUrl.length <= 48000
        ? custom.bannerPhotoDataUrl
        : undefined,
    galaxyPrefs: {
      ...safeGalaxyPrefs,
      discoveredNodeIds: safeGalaxyPrefs.discoveredNodeIds.slice(0, 120),
      earnedTrophyIds: safeGalaxyPrefs.earnedTrophyIds.slice(0, 60),
      completedMissionIds: safeGalaxyPrefs.completedMissionIds.slice(0, 60),
      personalGoals: safeGalaxyPrefs.personalGoals.slice(0, 20),
    },
  };

  const safeCourses = state.importedCourses.slice(0, 40).map((c) => ({
    ...c,
    content: c.content.slice(0, 6000),
    imagePreview:
      c.imagePreview && c.imagePreview.length <= 20000 ? c.imagePreview : undefined,
    generatedCards: c.generatedCards.slice(0, 20),
  }));

  const srsEntries = Object.entries(state.srsCards).slice(0, 400);
  const safeSrs = Object.fromEntries(srsEntries);

  const safeAdaptiveDifficulty = Object.fromEntries(
    Object.entries(state.adaptiveDifficultyBySubject ?? {}).slice(0, 12)
  );

  const normalizedShop = normalizeShopState(state.shop);
  const safeShop: GalaxyShopState = {
    ...normalizedShop,
    virtualPoints: Math.max(0, Math.min(10000000, normalizedShop.virtualPoints)),
    unlockedItemIds: normalizedShop.unlockedItemIds.slice(0, 120),
    equippedDecorIds: normalizedShop.equippedDecorIds.slice(0, 20),
  };

  // Encode plannerExams cleanly inside plannerTasks payload to remain 100% compatible with Firestore rules
  const encodedExamEntries = (state.plannerExams ?? []).slice(0, 20).map((ex) => ({
    id: `exam-meta-${ex.id}`,
    day: ex.examDateIso,
    subjectId: ex.subjectId,
    title: ex.chapterTitle,
    durationMin: ex.minutesPerSession,
    done: false,
    __qfExamRecord: ex,
  }));
  const combinedPlannerList = [
    ...state.plannerTasks.slice(0, 80),
    ...encodedExamEntries,
  ].slice(0, 100);

  const safeNotifPrefs = {
    ...normalizeNotificationPrefs(state.notificationPrefs),
    keyboardPreference: state.keyboardPreference ?? 'quizflash',
    plannerReminderEnabled: state.plannerReminderEnabled !== false,
  };

  try {
    await Promise.all([
      setDoc(
        doc(db, 'users', safeUid, 'sync', 'learning'),
        {
          ...stripUndefinedDeep({
            uid: safeUid,
            masteredFlashcardIds: state.masteredFlashcardIds.slice(0, 500),
            reviewFlashcardIds: state.reviewFlashcardIds.slice(0, 500),
            recentChapterIds: state.recentChapterIds.slice(0, 20),
            adaptiveDifficultyBySubject: safeAdaptiveDifficulty,
            wrongQuestions: state.wrongQuestions.slice(0, 60),
            srsCards: safeSrs,
            flashcardHistory: state.flashcardHistory.slice(0, 50),
          }),
          updatedAt: serverTimestamp(),
        }
      ),
      setDoc(
        doc(db, 'users', safeUid, 'sync', 'courses'),
        {
          ...stripUndefinedDeep({
            uid: safeUid,
            flashcardGroups: state.flashcardGroups.slice(0, 80),
            customFlashcards: state.customFlashcards.slice(0, 300),
            importedCourses: safeCourses,
          }),
          updatedAt: serverTimestamp(),
        }
      ),
      setDoc(
        doc(db, 'users', safeUid, 'sync', 'planner'),
        {
          ...stripUndefinedDeep({
            uid: safeUid,
            plannerTasks: combinedPlannerList,
            challenges: state.challenges.slice(0, 50),
          }),
          updatedAt: serverTimestamp(),
        }
      ),
      setDoc(
        doc(db, 'users', safeUid, 'sync', 'cosmetics'),
        {
          ...stripUndefinedDeep({
            uid: safeUid,
            shop: safeShop,
            customization: safeCustom,
          }),
          updatedAt: serverTimestamp(),
        }
      ),
      setDoc(
        doc(db, 'users', safeUid, 'sync', 'preferences'),
        {
          ...stripUndefinedDeep({
            uid: safeUid,
            theme: state.theme,
            hasSeenWelcomeTutorial: Boolean(state.hasSeenWelcomeTutorial),
            notificationPrefs: safeNotifPrefs,
            readNotificationIds: state.readNotificationIds.slice(0, 200),
            offlinePacks: state.offlinePacks.slice(0, 30),
          }),
          updatedAt: serverTimestamp(),
        }
      ),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${safeUid}/sync`);
  }
}

export async function pullUserSyncBundle(
  uid: string
): Promise<CloudSyncBundleData> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/sync`;
  try {
    const snap = await getDocs(query(collection(db, 'users', safeUid, 'sync'), limit(10)));
    const bundle: CloudSyncBundleData = {};

    snap.docs.forEach((d) => {
      const data = d.data();
      if (d.id === 'learning') {
        bundle.learning = {
          masteredFlashcardIds: Array.isArray(data.masteredFlashcardIds)
            ? data.masteredFlashcardIds
            : [],
          reviewFlashcardIds: Array.isArray(data.reviewFlashcardIds)
            ? data.reviewFlashcardIds
            : [],
          recentChapterIds: Array.isArray(data.recentChapterIds)
            ? data.recentChapterIds
            : [],
          adaptiveDifficultyBySubject:
            data.adaptiveDifficultyBySubject &&
            typeof data.adaptiveDifficultyBySubject === 'object'
              ? data.adaptiveDifficultyBySubject
              : {},
          wrongQuestions: Array.isArray(data.wrongQuestions)
            ? data.wrongQuestions
            : [],
          srsCards:
            data.srsCards && typeof data.srsCards === 'object'
              ? data.srsCards
              : {},
          flashcardHistory: Array.isArray(data.flashcardHistory)
            ? data.flashcardHistory
            : [],
        };
      } else if (d.id === 'courses') {
        bundle.courses = {
          flashcardGroups: Array.isArray(data.flashcardGroups)
            ? data.flashcardGroups
            : [],
          customFlashcards: Array.isArray(data.customFlashcards)
            ? data.customFlashcards
            : [],
          importedCourses: Array.isArray(data.importedCourses)
            ? data.importedCourses
            : [],
        };
      } else if (d.id === 'planner') {
        const rawList = Array.isArray(data.plannerTasks) ? data.plannerTasks : [];
        const plannerTasks: PlannerTask[] = [];
        const plannerExams: PlannerExam[] = [];

        for (const item of rawList) {
          if (item && typeof item === 'object' && '__qfExamRecord' in item) {
            const ex = (item as { __qfExamRecord?: PlannerExam }).__qfExamRecord;
            if (ex && ex.id && ex.examDateIso) {
              plannerExams.push(ex);
            }
          } else if (item && typeof item === 'object') {
            plannerTasks.push(item as PlannerTask);
          }
        }

        bundle.planner = {
          plannerTasks,
          plannerExams,
          challenges: Array.isArray(data.challenges) ? data.challenges : [],
        };
      } else if (d.id === 'cosmetics') {
        const customization = normalizeCustomization(data.customization);
        const rawGalaxy =
          data.customization && typeof data.customization === 'object'
            ? (data.customization as { galaxyPrefs?: Partial<GalaxyStatePrefs> }).galaxyPrefs
            : undefined;
        bundle.cosmetics = {
          shop: normalizeShopState(data.shop ?? DEFAULT_SHOP_STATE),
          customization,
          galaxyPrefs: normalizeGalaxyPrefs(rawGalaxy ?? DEFAULT_GALAXY_PREFS),
        };
      } else if (d.id === 'preferences') {
        const normalizedNotif = normalizeNotificationPrefs(
          data.notificationPrefs ?? DEFAULT_NOTIFICATION_PREFS
        );
        bundle.preferences = {
          theme: data.theme === 'light' ? 'light' : 'dark',
          hasSeenWelcomeTutorial: Boolean(data.hasSeenWelcomeTutorial),
          notificationPrefs: normalizedNotif,
          keyboardPreference: normalizedNotif.keyboardPreference ?? 'quizflash',
          plannerReminderEnabled: normalizedNotif.plannerReminderEnabled !== false,
          readNotificationIds: Array.isArray(data.readNotificationIds)
            ? data.readNotificationIds
            : [],
          offlinePacks: Array.isArray(data.offlinePacks)
            ? data.offlinePacks
            : [],
        };
      }
    });

    return bundle;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ==========================================
// SHARED FLASHCARD GROUPS (ACCEPTED FRIENDS ONLY)
// ==========================================

export async function shareFlashcardGroupToFriend(params: {
  senderUid: string;
  senderName: string;
  recipientUid: string;
  recipientName: string;
  group: FlashcardGroup;
  cards: CustomFlashcard[];
}): Promise<string> {
  const safeSender = sanitizeId(params.senderUid);
  const safeRecipient = sanitizeId(params.recipientUid);
  const shareId = sanitizeId(
    `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  );
  const path = `sharedFlashcardGroups/${shareId}`;

  const payloadCards: SharedFlashcardCardPayload[] = params.cards
    .slice(0, 150)
    .map((c) => ({
      front: clampText(c.front, 1, 400, 'Question'),
      back: clampText(c.back, 1, 500, 'Réponse'),
      subjectId: c.subjectId,
    }));

  if (payloadCards.length === 0) {
    throw new Error('Ajoute au moins une flashcard avant de partager ce groupe.');
  }

  try {
    await setDoc(doc(db, 'sharedFlashcardGroups', shareId), {
      senderUid: safeSender,
      senderName: clampText(params.senderName, 1, 60, 'Ami'),
      recipientUid: safeRecipient,
      recipientName: clampText(params.recipientName, 1, 60, 'Explorateur'),
      groupName: clampText(params.group.name, 1, 80, 'Groupe Flashcards'),
      colorId: clampText(params.group.colorId, 1, 30, 'amber'),
      iconId: clampText(params.group.iconId, 1, 30, 'sparkles'),
      subjectId: clampText(params.group.subjectId ?? 'maths', 1, 40, 'maths'),
      cards: payloadCards,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return shareId;
}

export async function respondToSharedFlashcardGroup(
  shareId: string,
  status: 'accepted' | 'refused',
  copiedGroupId?: string
): Promise<void> {
  const safeId = sanitizeId(shareId);
  const path = `sharedFlashcardGroups/${safeId}`;
  const patch: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (copiedGroupId) {
    patch.copiedGroupId = sanitizeId(copiedGroupId);
  }
  try {
    await updateDoc(doc(db, 'sharedFlashcardGroups', safeId), patch);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeSharedFlashcardGroups(
  uid: string,
  onUpdate: (items: {
    incoming: SharedFlashcardGroupRecord[];
    sent: SharedFlashcardGroupRecord[];
  }) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  let incoming: SharedFlashcardGroupRecord[] = [];
  let sent: SharedFlashcardGroupRecord[] = [];

  const mapDoc = (id: string, data: Record<string, unknown>): SharedFlashcardGroupRecord => ({
    id,
    senderUid: String(data.senderUid ?? ''),
    senderName: String(data.senderName ?? 'Ami'),
    recipientUid: String(data.recipientUid ?? ''),
    recipientName: String(data.recipientName ?? 'Explorateur'),
    groupName: String(data.groupName ?? 'Groupe partagé'),
    colorId: (data.colorId as FlashcardGroupColorId) ?? 'amber',
    iconId: (data.iconId as FlashcardGroupIconId) ?? 'sparkles',
    subjectId: (data.subjectId as SubjectId) ?? 'maths',
    cards: Array.isArray(data.cards)
      ? (data.cards as SharedFlashcardCardPayload[])
      : [],
    status: (data.status as SharedFlashcardGroupRecord['status']) ?? 'pending',
    copiedGroupId:
      typeof data.copiedGroupId === 'string' ? data.copiedGroupId : undefined,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  });

  const emit = () => onUpdate({ incoming, sent });

  const unsubIn = onSnapshot(
    query(
      collection(db, 'sharedFlashcardGroups'),
      where('recipientUid', '==', safeUid),
      limit(30)
    ),
    (snap) => {
      incoming = snap.docs
        .map((d) => mapDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      emit();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'sharedFlashcardGroups')
  );

  const unsubOut = onSnapshot(
    query(
      collection(db, 'sharedFlashcardGroups'),
      where('senderUid', '==', safeUid),
      limit(30)
    ),
    (snap) => {
      sent = snap.docs
        .map((d) => mapDoc(d.id, d.data()))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      emit();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'sharedFlashcardGroups')
  );

  return () => {
    unsubIn();
    unsubOut();
  };
}

export async function syncFriendProfile(
  uid: string,
  state: Pick<AppState, 'profile' | 'missionHistory' | 'masteredFlashcardIds'>
): Promise<void> {
  const safeUid = sanitizeId(uid);
  const path = `friendProfiles/${safeUid}`;
  const custom = normalizeCustomization(state.profile.customization);
  const privacy: ProfilePrivacySettings = {
    ...DEFAULT_PRIVACY_SETTINGS,
    ...custom.privacy,
  };
  const progress = getStudentProgress(state as AppState);

  const hasValidAvatarPhoto =
    custom.avatarMode === 'photo' &&
    Boolean(custom.avatarPhotoDataUrl) &&
    isSafeImageDataUrl(custom.avatarPhotoDataUrl) &&
    custom.avatarPhotoDataUrl!.length <= 24000;

  const hasValidBannerPhoto =
    custom.bannerMode === 'photo' &&
    Boolean(custom.bannerPhotoDataUrl) &&
    isSafeImageDataUrl(custom.bannerPhotoDataUrl) &&
    custom.bannerPhotoDataUrl!.length <= 48000;

  const payload: Record<string, unknown> = {
    uid: safeUid,
    displayName: clampText(state.profile.name, 1, 60, 'Explorateur'),
    avatarMode: hasValidAvatarPhoto ? 'photo' : 'preset',
    avatarPresetId: clampText(custom.avatarPresetId, 1, 60, 'astronaut-solar'),
    avatarFrameId: clampText(custom.avatarFrameId, 1, 60, 'classic-black'),
    bannerMode: hasValidBannerPhoto ? 'photo' : 'preset',
    bannerPresetId: clampText(custom.bannerPresetId, 1, 60, 'space-nebula'),
    profileBorderId: clampText(custom.profileBorderId, 1, 60, 'pop-ink'),
    profileBgId: clampText(custom.profileBgId, 1, 60, 'cream-pop'),
    bio: privacy.showBio ? custom.bio.trim().slice(0, 240) : '',
    favoriteEmoji: privacy.showTitleAndEmoji
      ? custom.favoriteEmoji.slice(0, 16)
      : '',
    customTitle: privacy.showTitleAndEmoji
      ? custom.customTitle.trim().slice(0, 60)
      : '',
    favoriteSubjects: privacy.showFavoriteSubjects
      ? custom.favoriteSubjects.slice(0, 8)
      : [],
    equippedBadgeIds: privacy.showBadges
      ? custom.equippedBadgeIds.slice(0, 12)
      : [],
    unlockedPlanets: privacy.showUnlockedPlanets
      ? progress.unlockedPlanets.slice(0, 8)
      : [],
    xp: privacy.showStats
      ? Math.max(0, Math.min(10000000, Math.round(progress.xp)))
      : 0,
    quizzesCount: privacy.showStats
      ? Math.max(0, Math.min(100000, Math.round(progress.quizzes)))
      : 0,
    masteredFlashcardsCount: privacy.showStats
      ? Math.max(0, Math.min(100000, Math.round(progress.flashcards)))
      : 0,
    visualEffectsEnabled: Boolean(custom.visualEffectsEnabled),
    privacy,
    updatedAt: serverTimestamp(),
  };

  if (privacy.showGrade && VALID_GRADES.includes(state.profile.grade)) {
    payload.grade = state.profile.grade;
  }
  if (hasValidAvatarPhoto) {
    payload.avatarPhotoDataUrl = custom.avatarPhotoDataUrl;
  }
  if (hasValidBannerPhoto) {
    payload.bannerPhotoDataUrl = custom.bannerPhotoDataUrl;
  }

  try {
    await setDoc(doc(db, 'friendProfiles', safeUid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchFriendProfile(
  targetUid: string
): Promise<SharedFriendProfile | null> {
  const safeUid = sanitizeId(targetUid);
  const path = `friendProfiles/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'friendProfiles', safeUid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const rawPrivacy =
      d.privacy && typeof d.privacy === 'object'
        ? (d.privacy as Partial<ProfilePrivacySettings>)
        : {};
    const privacy: ProfilePrivacySettings = {
      ...DEFAULT_PRIVACY_SETTINGS,
      ...rawPrivacy,
    };

    const customization = normalizeCustomization({
      avatarMode: d.avatarMode === 'photo' ? 'photo' : 'preset',
      avatarPresetId:
        typeof d.avatarPresetId === 'string' ? d.avatarPresetId : 'astronaut-solar',
      avatarPhotoDataUrl:
        typeof d.avatarPhotoDataUrl === 'string' &&
        isSafeImageDataUrl(d.avatarPhotoDataUrl)
          ? d.avatarPhotoDataUrl
          : undefined,
      avatarFrameId:
        typeof d.avatarFrameId === 'string' ? d.avatarFrameId : 'classic-black',
      bannerMode: d.bannerMode === 'photo' ? 'photo' : 'preset',
      bannerPresetId:
        typeof d.bannerPresetId === 'string' ? d.bannerPresetId : 'space-nebula',
      bannerPhotoDataUrl:
        typeof d.bannerPhotoDataUrl === 'string' &&
        isSafeImageDataUrl(d.bannerPhotoDataUrl)
          ? d.bannerPhotoDataUrl
          : undefined,
      profileBorderId:
        typeof d.profileBorderId === 'string' ? d.profileBorderId : 'pop-ink',
      profileBgId:
        typeof d.profileBgId === 'string' ? d.profileBgId : 'cream-pop',
      bio: privacy.showBio && typeof d.bio === 'string' ? d.bio : '',
      favoriteEmoji:
        privacy.showTitleAndEmoji && typeof d.favoriteEmoji === 'string'
          ? d.favoriteEmoji
          : '',
      customTitle:
        privacy.showTitleAndEmoji && typeof d.customTitle === 'string'
          ? d.customTitle
          : '',
      favoriteSubjects:
        privacy.showFavoriteSubjects && Array.isArray(d.favoriteSubjects)
          ? (d.favoriteSubjects as SubjectId[])
          : [],
      equippedBadgeIds:
        privacy.showBadges && Array.isArray(d.equippedBadgeIds)
          ? (d.equippedBadgeIds as string[])
          : [],
      visualEffectsEnabled: Boolean(d.visualEffectsEnabled),
      privacy,
    });

    return {
      uid: safeUid,
      displayName:
        typeof d.displayName === 'string' ? d.displayName : 'Explorateur',
      grade:
        privacy.showGrade && VALID_GRADES.includes(d.grade)
          ? (d.grade as GradeLevel)
          : undefined,
      customization,
      unlockedPlanets:
        privacy.showUnlockedPlanets && Array.isArray(d.unlockedPlanets)
          ? (d.unlockedPlanets as SubjectId[])
          : [],
      xp: privacy.showStats && typeof d.xp === 'number' ? d.xp : 0,
      quizzesCount:
        privacy.showStats && typeof d.quizzesCount === 'number'
          ? d.quizzesCount
          : 0,
      masteredFlashcardsCount:
        privacy.showStats && typeof d.masteredFlashcardsCount === 'number'
          ? d.masteredFlashcardsCount
          : 0,
      privacy,
      updatedAt: toIsoString(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

// ==========================================
// FRIENDS & INVITATIONS
// ==========================================

export async function lookupFriendByCode(code: string): Promise<CloudFriendCodeCard | null> {
  const safeCode = sanitizeId(code.toUpperCase());
  const path = `friendCodes/${safeCode}`;
  try {
    const snap = await getDoc(doc(db, 'friendCodes', safeCode));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: d.uid,
      friendCode: d.friendCode,
      displayName: d.displayName,
      grade: d.grade,
      xp: typeof d.xp === 'number' ? d.xp : 0,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function sendCloudFriendRequest(
  fromUid: string,
  fromName: string,
  target: CloudFriendCodeCard
): Promise<void> {
  const safeFrom = sanitizeId(fromUid);
  const safeTo = sanitizeId(target.uid);
  if (safeFrom === safeTo) {
    throw new Error('Tu ne peux pas t’ajouter toi-même comme ami.');
  }
  const reqId = sanitizeId(`${safeFrom}_${safeTo}`);
  const path = `friendRequests/${reqId}`;

  try {
    await setDoc(doc(db, 'friendRequests', reqId), {
      fromUid: safeFrom,
      fromName: clampText(fromName, 1, 60, 'Explorateur'),
      toUid: safeTo,
      toName: clampText(target.displayName, 1, 60, 'Ami'),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function respondCloudFriendRequest(
  requestId: string,
  status: 'accepted' | 'blocked'
): Promise<void> {
  const safeId = sanitizeId(requestId);
  const path = `friendRequests/${safeId}`;
  try {
    await updateDoc(doc(db, 'friendRequests', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function unblockCloudFriendRequest(requestId: string): Promise<void> {
  const safeId = sanitizeId(requestId);
  const path = `friendRequests/${safeId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeFriendRequests(
  uid: string,
  onUpdate: (items: CloudFriendRequest[]) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const incomingMap = new Map<string, CloudFriendRequest>();
  const outgoingMap = new Map<string, CloudFriendRequest>();

  const emit = () => {
    const merged = [...incomingMap.values(), ...outgoingMap.values()].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    onUpdate(merged);
  };

  const unsubIn = onSnapshot(
    query(collection(db, 'friendRequests'), where('toUid', '==', safeUid), limit(30)),
    (snap) => {
      incomingMap.clear();
      snap.docs.forEach((d) => {
        const data = d.data();
        incomingMap.set(d.id, {
          id: d.id,
          fromUid: data.fromUid,
          fromName: data.fromName,
          toUid: data.toUid,
          toName: data.toName,
          status: data.status,
          createdAt: toIsoString(data.createdAt),
        });
      });
      emit();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests')
  );

  const unsubOut = onSnapshot(
    query(collection(db, 'friendRequests'), where('fromUid', '==', safeUid), limit(30)),
    (snap) => {
      outgoingMap.clear();
      snap.docs.forEach((d) => {
        const data = d.data();
        outgoingMap.set(d.id, {
          id: d.id,
          fromUid: data.fromUid,
          fromName: data.fromName,
          toUid: data.toUid,
          toName: data.toName,
          status: data.status,
          createdAt: toIsoString(data.createdAt),
        });
      });
      emit();
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'friendRequests')
  );

  return () => {
    unsubIn();
    unsubOut();
  };
}

// ==========================================
// MULTIPLAYER ROOMS & LIVE SCORES
// ==========================================

export async function createCloudRoom(params: {
  hostUid: string;
  hostName: string;
  mode: MultiplayerModeId;
  grade: GradeLevel;
  subjectId: SubjectId;
  chapterTitle: string;
  targetScore: number;
}): Promise<string> {
  const safeHost = sanitizeId(params.hostUid);
  const code = sanitizeId(
    `QF-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Math.floor(10 + Math.random() * 89)}`
  );
  const roomPath = `rooms/${code}`;
  const hostName = clampText(params.hostName, 1, 60, 'Explorateur');

  try {
    await setDoc(doc(db, 'rooms', code), {
      code,
      hostUid: safeHost,
      hostName,
      mode: params.mode,
      grade: params.grade,
      subjectId: clampText(params.subjectId, 1, 40, 'maths'),
      chapterTitle: clampText(params.chapterTitle, 1, 160, 'Défi multijoueur'),
      targetScore: Math.max(0, Math.min(100, Math.round(params.targetScore))),
      status: 'open',
      participantUids: [safeHost],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, roomPath);
  }

  const scorePath = `rooms/${code}/scores/${safeHost}`;
  try {
    await setDoc(doc(db, 'rooms', code, 'scores', safeHost), {
      uid: safeHost,
      displayName: hostName,
      scorePercent: 0,
      correctCount: 0,
      totalCount: 5,
      paused: false,
      finished: false,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, scorePath);
  }

  return code;
}

export async function joinCloudRoom(
  roomCode: string,
  uid: string,
  displayName: string
): Promise<CloudRoom | null> {
  const code = sanitizeId(roomCode.toUpperCase());
  const safeUid = sanitizeId(uid);
  const roomRef = doc(db, 'rooms', code);

  let snap;
  try {
    snap = await getDoc(roomRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `rooms/${code}`);
  }

  if (!snap.exists()) return null;
  const data = snap.data();
  const participants: string[] = Array.isArray(data.participantUids) ? data.participantUids : [];

  if (!participants.includes(safeUid)) {
    if (data.status === 'finished') {
      throw new Error('Ce salon est déjà terminé.');
    }
    if (participants.length >= 16) {
      throw new Error('Ce salon a atteint la limite de 16 joueurs.');
    }
    try {
      await updateDoc(roomRef, {
        participantUids: [...participants, safeUid],
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `rooms/${code}`);
    }
  }

  const safeName = clampText(displayName, 1, 60, 'Explorateur');
  try {
    await setDoc(doc(db, 'rooms', code, 'scores', safeUid), {
      uid: safeUid,
      displayName: safeName,
      scorePercent: 0,
      correctCount: 0,
      totalCount: 5,
      paused: false,
      finished: false,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `rooms/${code}/scores/${safeUid}`);
  }

  return {
    code: data.code,
    hostUid: data.hostUid,
    hostName: data.hostName,
    mode: data.mode,
    grade: data.grade,
    subjectId: data.subjectId,
    chapterTitle: data.chapterTitle,
    targetScore: data.targetScore,
    status: data.status,
    participantUids: participants.includes(safeUid) ? participants : [...participants, safeUid],
    createdAt: toIsoString(data.createdAt),
  };
}

export async function updateCloudRoomScore(
  roomCode: string,
  uid: string,
  payload: {
    displayName: string;
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    paused: boolean;
    finished: boolean;
  }
): Promise<void> {
  const code = sanitizeId(roomCode);
  const safeUid = sanitizeId(uid);
  const path = `rooms/${code}/scores/${safeUid}`;
  const totalCount = Math.max(1, Math.min(200, Math.round(payload.totalCount)));
  const correctCount = Math.max(0, Math.min(totalCount, Math.round(payload.correctCount)));

  try {
    await setDoc(doc(db, 'rooms', code, 'scores', safeUid), {
      uid: safeUid,
      displayName: clampText(payload.displayName, 1, 60, 'Explorateur'),
      scorePercent: Math.max(0, Math.min(100, Math.round(payload.scorePercent))),
      correctCount,
      totalCount,
      paused: payload.paused,
      finished: payload.finished,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeUserRooms(
  uid: string,
  onUpdate: (rooms: CloudRoom[]) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const q = query(
    collection(db, 'rooms'),
    where('participantUids', 'array-contains', safeUid),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudRoom[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            code: data.code,
            hostUid: data.hostUid,
            hostName: data.hostName,
            mode: data.mode,
            grade: data.grade,
            subjectId: data.subjectId,
            chapterTitle: data.chapterTitle,
            targetScore: data.targetScore,
            status: data.status,
            participantUids: data.participantUids ?? [],
            createdAt: toIsoString(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'rooms')
  );
}

export function subscribeRoomScores(
  roomCode: string,
  onUpdate: (scores: CloudRoomScore[]) => void
): Unsubscribe {
  const code = sanitizeId(roomCode);
  const q = query(collection(db, 'rooms', code, 'scores'), limit(16));
  return onSnapshot(
    q,
    (snap) => {
      const scores: CloudRoomScore[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            uid: data.uid,
            displayName: data.displayName,
            scorePercent: data.scorePercent ?? 0,
            correctCount: data.correctCount ?? 0,
            totalCount: data.totalCount ?? 5,
            paused: Boolean(data.paused),
            finished: Boolean(data.finished),
            updatedAt: toIsoString(data.updatedAt),
          };
        })
        .sort((a, b) => b.scorePercent - a.scorePercent);
      onUpdate(scores);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, `rooms/${code}/scores`)
  );
}

// ==========================================
// PRIVATE GROUPS
// ==========================================

export async function createCloudGroup(
  ownerUid: string,
  ownerName: string,
  name: string
): Promise<string> {
  const safeOwner = sanitizeId(ownerUid);
  const code = sanitizeId(`GRP-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
  const path = `groups/${code}`;

  try {
    await setDoc(doc(db, 'groups', code), {
      inviteCode: code,
      name: clampText(name, 2, 80, 'Groupe QuizFlash'),
      ownerUid: safeOwner,
      memberUids: [safeOwner],
      memberNames: [clampText(ownerName, 1, 60, 'Explorateur')],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return code;
}

export async function joinCloudGroup(
  inviteCode: string,
  uid: string,
  displayName: string
): Promise<CloudGroup | null> {
  const code = sanitizeId(inviteCode.toUpperCase());
  const safeUid = sanitizeId(uid);
  const ref = doc(db, 'groups', code);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `groups/${code}`);
  }

  if (!snap.exists()) return null;
  const data = snap.data();
  const memberUids: string[] = Array.isArray(data.memberUids) ? data.memberUids : [];
  const memberNames: string[] = Array.isArray(data.memberNames) ? data.memberNames : [];

  if (!memberUids.includes(safeUid)) {
    if (memberUids.length >= 30) {
      throw new Error('Ce groupe est complet (30 membres max).');
    }
    const safeName = clampText(displayName, 1, 60, 'Explorateur');
    try {
      await updateDoc(ref, {
        memberUids: [...memberUids, safeUid],
        memberNames: [...memberNames, safeName],
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `groups/${code}`);
    }
  }

  return {
    inviteCode: data.inviteCode,
    name: data.name,
    ownerUid: data.ownerUid,
    memberUids: memberUids.includes(safeUid) ? memberUids : [...memberUids, safeUid],
    memberNames,
    createdAt: toIsoString(data.createdAt),
  };
}

export function subscribeUserGroups(
  uid: string,
  onUpdate: (groups: CloudGroup[]) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const q = query(
    collection(db, 'groups'),
    where('memberUids', 'array-contains', safeUid),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            inviteCode: data.inviteCode,
            name: data.name,
            ownerUid: data.ownerUid,
            memberUids: data.memberUids ?? [],
            memberNames: data.memberNames ?? [],
            createdAt: toIsoString(data.createdAt),
          };
        })
      );
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'groups')
  );
}

// ==========================================
// FEEDBACK & REPORTS
// ==========================================

export async function submitCloudReport(
  uid: string,
  authorName: string,
  report: Omit<FeedbackReport, 'id' | 'status' | 'createdAt'>
): Promise<string> {
  const safeUid = sanitizeId(uid);
  const reportId = sanitizeId(`rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `reports/${reportId}`;

  const payload: Record<string, unknown> = {
    authorUid: safeUid,
    authorName: clampText(authorName, 1, 60, 'Explorateur'),
    type: report.type,
    title: clampText(report.title, 2, 140, 'Signalement'),
    message: clampText(report.message, 3, 1200, 'Détail signalé'),
    status: 'enregistre',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof report.rating === 'number' && report.type === 'review') {
    payload.rating = Math.max(1, Math.min(5, Math.round(report.rating)));
  }
  if (report.questionId) {
    payload.questionId = clampText(report.questionId, 1, 128, 'question');
  }

  try {
    await setDoc(doc(db, 'reports', reportId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return reportId;
}

export function subscribeMyReports(
  uid: string,
  onUpdate: (reports: CloudReportItem[]) => void
): Unsubscribe {
  const safeUid = sanitizeId(uid);
  const q = query(collection(db, 'reports'), where('authorUid', '==', safeUid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudReportItem[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            authorUid: data.authorUid,
            authorName: data.authorName,
            type: data.type,
            rating: typeof data.rating === 'number' ? data.rating : undefined,
            questionId: typeof data.questionId === 'string' ? data.questionId : undefined,
            title: data.title,
            message: data.message,
            status: data.status,
            adminNote: typeof data.adminNote === 'string' ? data.adminNote : undefined,
            createdAt: toIsoString(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'reports')
  );
}

// ==========================================
// CUSTOM QUESTIONS & ADMIN CONSOLE
// ==========================================

export async function fetchPublishedCustomQuestions(): Promise<QuizQuestion[]> {
  const q = query(collection(db, 'customQuestions'), where('published', '==', true), limit(50));
  try {
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        question: data.prompt,
        options: Array.isArray(data.choices) ? data.choices : ['', '', '', ''],
        correctIndex: typeof data.answer === 'number' ? data.answer : 0,
        explanation: data.explanation || '',
        chapter: data.chapter,
        difficulty: data.difficulty,
        grade: data.grade,
        subjectSlug: data.subject,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchAdminDashboardData(): Promise<{
  counts: {
    users: number;
    reports: number;
    customQuestions: number;
  };
  users: { uid: string; displayName: string; grade: GradeLevel; xp: number; friendCode: string }[];
  reports: CloudReportItem[];
  customQuestions: CloudCustomQuestion[];
}> {
  try {
    const [usersCountSnap, reportsCountSnap, customCountSnap, usersSnap, reportsSnap, customSnap] =
      await Promise.all([
        getCountFromServer(collection(db, 'users')),
        getCountFromServer(collection(db, 'reports')),
        getCountFromServer(collection(db, 'customQuestions')),
        getDocs(query(collection(db, 'users'), orderBy('updatedAt', 'desc'), limit(40))),
        getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'customQuestions'), orderBy('updatedAt', 'desc'), limit(50))),
      ]);

    return {
      counts: {
        users: usersCountSnap.data().count,
        reports: reportsCountSnap.data().count,
        customQuestions: customCountSnap.data().count,
      },
      users: usersSnap.docs.map((d) => {
        const u = d.data();
        return {
          uid: d.id,
          displayName: u.displayName ?? 'Explorateur',
          grade: u.grade ?? '6e',
          xp: u.xp ?? 0,
          friendCode: u.friendCode ?? '',
        };
      }),
      reports: reportsSnap.docs.map((d) => {
        const r = d.data();
        return {
          id: d.id,
          authorUid: r.authorUid,
          authorName: r.authorName,
          type: r.type,
          rating: typeof r.rating === 'number' ? r.rating : undefined,
          questionId: typeof r.questionId === 'string' ? r.questionId : undefined,
          title: r.title,
          message: r.message,
          status: r.status,
          adminNote: typeof r.adminNote === 'string' ? r.adminNote : undefined,
          createdAt: toIsoString(r.createdAt),
        };
      }),
      customQuestions: customSnap.docs.map((d) => {
        const q = d.data();
        return {
          id: d.id,
          grade: q.grade,
          subject: q.subject,
          chapter: q.chapter,
          difficulty: q.difficulty,
          prompt: q.prompt,
          choices: q.choices,
          answer: q.answer,
          explanation: q.explanation,
          published: Boolean(q.published),
          updatedBy: q.updatedBy,
          updatedAt: toIsoString(q.updatedAt),
        };
      }),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin-dashboard');
  }
}

export async function updateAdminReportStatus(
  reportId: string,
  status: FeedbackReport['status'],
  adminNote: string
): Promise<void> {
  const safeId = sanitizeId(reportId);
  const path = `reports/${safeId}`;
  try {
    await updateDoc(doc(db, 'reports', safeId), {
      status,
      adminNote: clampText(adminNote, 0, 500, ''),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAdminReport(reportId: string): Promise<void> {
  const safeId = sanitizeId(reportId);
  try {
    await deleteDoc(doc(db, 'reports', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reports/${safeId}`);
  }
}

export async function upsertAdminCustomQuestion(
  adminUid: string,
  questionId: string | null,
  input: {
    grade: GradeLevel;
    subject: string;
    chapter: string;
    difficulty: 'facile' | 'moyen' | 'difficile';
    prompt: string;
    choices: [string, string, string, string];
    answer: number;
    explanation: string;
    published: boolean;
  }
): Promise<string> {
  const safeId = sanitizeId(questionId || `cq-${Date.now()}`);
  const path = `customQuestions/${safeId}`;
  try {
    await setDoc(doc(db, 'customQuestions', safeId), {
      grade: input.grade,
      subject: clampText(input.subject, 1, 80, 'mathematiques'),
      chapter: clampText(input.chapter, 1, 160, 'Général'),
      difficulty: input.difficulty,
      prompt: clampText(input.prompt, 3, 600, 'Question'),
      choices: input.choices.map((c) => clampText(c, 1, 200, 'Option')),
      answer: Math.max(0, Math.min(3, Math.round(input.answer))),
      explanation: clampText(input.explanation, 0, 1000, ''),
      published: Boolean(input.published),
      updatedBy: sanitizeId(adminUid),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
  return safeId;
}

export async function deleteAdminCustomQuestion(questionId: string): Promise<void> {
  const safeId = sanitizeId(questionId);
  try {
    await deleteDoc(doc(db, 'customQuestions', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `customQuestions/${safeId}`);
  }
}

export async function deleteAdminUserRecord(userId: string): Promise<void> {
  const safeId = sanitizeId(userId);
  try {
    await deleteDoc(doc(db, 'users', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${safeId}`);
  }
}
