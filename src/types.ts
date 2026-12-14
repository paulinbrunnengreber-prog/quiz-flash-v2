export type GradeLevel =
  | '6e'
  | '5e'
  | '4e'
  | '3e'
  | '2de'
  | '1re'
  | 'terminale';

export type SubjectId =
  | 'maths'
  | 'francais'
  | 'histoire-geo'
  | 'svt'
  | 'anglais'
  | 'physique-chimie';

export type DifficultyLevel = 'facile' | 'moyen' | 'difficile' | 'all';

export type MainTab = 'home' | 'revise' | 'galaxy' | 'space';
export type ReviseSubView = 'hub' | 'quiz' | 'flashcards' | 'courses';
export type SpaceSubView =
  | 'hub'
  | 'planning'
  | 'friends'
  | 'profile'
  | 'settings'
  | 'history';

export type KeyboardPreference = 'quizflash' | 'native';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hint?: string;
  chapter?: string;
  difficulty?: string;
  grade?: string;
  subjectSlug?: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  subjectId: SubjectId;
  chapterId: string;
  chapterTitle: string;
  notionTitle?: string;
  grade?: GradeLevel;
}

export interface LunarChapter {
  id: string;
  subjectId: SubjectId;
  title: string;
  subtitle: string;
  orbitTag: string;
  durationMin: number;
  keyPoints: string[];
  formulaOrRule?: string;
  questions: QuizQuestion[];
  flashcards: Omit<FlashcardItem, 'subjectId' | 'chapterId' | 'chapterTitle'>[];
}

export interface PlanetSubject {
  id: SubjectId;
  bankSlug: string;
  name: string;
  subtitle: string;
  accentColor: string;
  glowColor: string;
  ringColor: string;
  chapters: LunarChapter[];
}

export interface MissionHistoryEntry {
  id: string;
  subjectId: SubjectId;
  subjectLabel?: string;
  subjectSlug?: string;
  grade?: GradeLevel;
  difficulty?: DifficultyLevel;
  questionCount?: number;
  chapterId: string | 'express';
  chapterTitle: string;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  completedAt: string;
}

export interface WrongQuestionRecord {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  userSelectedIndex: number;
  explanation: string;
  subjectLabel: string;
  subjectId: SubjectId;
  chapterTitle: string;
  recordedAt: string;
  resolved: boolean;
}

export interface ImportedCourse {
  id: string;
  title: string;
  folder: string;
  subjectId: SubjectId;
  content: string;
  imagePreview?: string;
  createdAt: string;
  generatedCards: { front: string; back: string }[];
}

export interface PlannerTask {
  id: string;
  day: string;
  dateIso?: string;
  subjectId: SubjectId;
  title: string;
  durationMin: number;
  done: boolean;
  sourceExamId?: string;
  activityKind?: 'course' | 'flashcards' | 'quiz' | 'custom';
  chapterTitle?: string;
}

export interface PlannerExam {
  id: string;
  subjectId: SubjectId;
  chapterTitle: string;
  examDateIso: string; // YYYY-MM-DD
  availableDays: string[];
  minutesPerSession: number;
  reminderEnabled?: boolean;
  createdAt: string;
}

export type MultiplayerModeId =
  | 'eclair'
  | 'boss'
  | 'piege'
  | 'pote'
  | 'duel'
  | 'coop'
  | 'tournoi';

export interface FriendChallenge {
  id: string;
  code: string;
  mode: MultiplayerModeId;
  challengerName: string;
  subjectId: SubjectId;
  subjectSlug?: string;
  chapterTitle: string;
  targetScore: number;
  status: 'pending' | 'won' | 'retry';
  myScore?: number;
}

export interface FriendRecord {
  id: string;
  name: string;
  friendCode: string;
  grade: GradeLevel;
  xp: number;
  blocked?: boolean;
  addedAt: string;
}

export interface PrivateGroup {
  id: string;
  name: string;
  inviteCode: string;
  memberNames: string[];
  createdAt: string;
}

export interface FeedbackReport {
  id: string;
  type: 'bug' | 'question' | 'feature' | 'review';
  rating?: number;
  questionId?: string;
  title: string;
  message: string;
  status: 'enregistre' | 'en_cours' | 'resolu';
  createdAt: string;
}

export interface ProfilePrivacySettings {
  showBio: boolean;
  showGrade: boolean;
  showFavoriteSubjects: boolean;
  showStats: boolean;
  showBadges: boolean;
  showUnlockedPlanets: boolean;
  showTitleAndEmoji: boolean;
}

export interface GalaxyPersonalGoal {
  id: string;
  title: string;
  targetCount: number;
  currentCount: number;
  kind: 'quizzes' | 'flashcards' | 'chapters';
  completed: boolean;
}

export interface GalaxyStatePrefs {
  customPlanetNames: Partial<Record<SubjectId, string>>;
  planetFlags: Partial<Record<SubjectId, string>>;
  lightweightGraphics: boolean;
  discoveredNodeIds: string[];
  earnedTrophyIds: string[];
  completedMissionIds: string[];
  personalGoals: GalaxyPersonalGoal[];
}

export interface ProfileCustomization {
  avatarMode: 'preset' | 'photo';
  avatarPresetId: string;
  avatarPhotoDataUrl?: string;
  avatarFrameId: string;
  bannerMode: 'preset' | 'photo';
  bannerPresetId: string;
  bannerPhotoDataUrl?: string;
  profileBorderId: string;
  profileBgId: string;
  bio: string;
  favoriteEmoji: string;
  customTitle: string;
  favoriteSubjects: SubjectId[];
  equippedBadgeIds: string[];
  visualEffectsEnabled: boolean;
  privacy: ProfilePrivacySettings;
  galaxyPrefs?: GalaxyStatePrefs;
}

export interface UserProfile {
  name: string;
  email?: string;
  grade: GradeLevel;
  isSignedIn: boolean;
  isMinorProtected: boolean;
  parentalConsentConfirmed: boolean;
  xp: number;
  streakDays: number;
  friendCode: string;
  enabledSubjects: SubjectId[];
  customization?: ProfileCustomization;
}

export type FlashcardGroupColorId =
  | 'amber'
  | 'cream'
  | 'sky'
  | 'emerald'
  | 'violet'
  | 'rose'
  | 'orange'
  | 'indigo';

export type FlashcardGroupIconId =
  | 'sparkles'
  | 'book'
  | 'calculator'
  | 'globe'
  | 'flask'
  | 'languages'
  | 'rocket'
  | 'star'
  | 'brain'
  | 'music';

export interface FlashcardGroup {
  id: string;
  name: string;
  colorId: FlashcardGroupColorId;
  iconId: FlashcardGroupIconId;
  subjectId?: SubjectId;
  sharedFromUid?: string;
  sharedFromName?: string;
  sharedDeckKey?: string;
  createdAt: string;
}

export interface CustomFlashcard {
  id: string;
  front: string;
  back: string;
  subjectId: SubjectId;
  grade: GradeLevel;
  chapterTitle: string;
  groupId?: string;
  createdAt: string;
  sourceCourseId?: string;
}

export interface FlashcardSessionState {
  grade: GradeLevel | 'all';
  subjectId: SubjectId | 'all';
  chapter: string;
  onlyUnmastered: boolean;
  shuffled: boolean;
  deckOrderIds: string[];
  currentIndex: number;
  updatedAt: string;
}

export type FlashcardSrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardSrsRecord {
  cardId: string;
  repetitions: number;
  intervalDays: number;
  ease: number;
  lapses: number;
  dueAt: string;
  lastReviewedAt: string;
  lastOutcome: FlashcardSrsRating | 'mastered' | 'review';
}

export interface FlashcardSessionEntry {
  id: string;
  title: string;
  subjectId?: SubjectId;
  groupId?: string;
  cardsReviewed: number;
  masteredCount: number;
  reviewCount: number;
  pointsEarned: number;
  completedAt: string;
}

export interface GalaxyShopState {
  virtualPoints: number;
  unlockedItemIds: string[];
  equippedRocketId: string;
  equippedSatelliteId: string;
  equippedDecorIds: string[];
  equippedGalaxyBgId: string;
  equippedPlanetSkins: Partial<Record<SubjectId, string>>;
}

export type NotificationCategory =
  | 'friendRequests'
  | 'challenges'
  | 'sharedGroups'
  | 'plannerReminders'
  | 'reportUpdates';

export interface NotificationPreferences {
  allMuted: boolean;
  categories: Record<NotificationCategory, boolean>;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  keyboardPreference?: KeyboardPreference;
  plannerReminderEnabled?: boolean;
}

export interface SharedFlashcardCardPayload {
  front: string;
  back: string;
  subjectId: SubjectId;
}

export interface SharedFlashcardGroupRecord {
  id: string;
  senderUid: string;
  senderName: string;
  recipientUid: string;
  recipientName: string;
  groupName: string;
  colorId: FlashcardGroupColorId;
  iconId: FlashcardGroupIconId;
  subjectId: SubjectId;
  cards: SharedFlashcardCardPayload[];
  status: 'pending' | 'accepted' | 'refused';
  copiedGroupId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfflinePackRecord {
  id: string;
  grade: GradeLevel;
  subjectSlug: string;
  subjectName: string;
  questionCount: number;
  downloadedAt: string;
}

export interface PendingCloudSyncState {
  dirty: boolean;
  pendingMissions: MissionHistoryEntry[];
  lastQueuedAt?: string;
}

export interface AppState {
  profile: UserProfile;
  theme: 'dark' | 'light';
  missionHistory: MissionHistoryEntry[];
  wrongQuestions: WrongQuestionRecord[];
  recentChapterIds: string[];
  masteredFlashcardIds: string[];
  reviewFlashcardIds: string[];
  srsCards: Record<string, FlashcardSrsRecord>;
  flashcardHistory: FlashcardSessionEntry[];
  adaptiveDifficultyBySubject: Partial<Record<string, DifficultyLevel>>;
  flashcardGroups: FlashcardGroup[];
  customFlashcards: CustomFlashcard[];
  flashcardSession?: FlashcardSessionState;
  importedCourses: ImportedCourse[];
  plannerTasks: PlannerTask[];
  plannerExams: PlannerExam[];
  plannerReminderEnabled: boolean;
  challenges: FriendChallenge[];
  friends: FriendRecord[];
  privateGroups: PrivateGroup[];
  feedbackReports: FeedbackReport[];
  shop: GalaxyShopState;
  galaxyPrefs: GalaxyStatePrefs;
  keyboardPreference: KeyboardPreference;
  notificationPrefs: NotificationPreferences;
  readNotificationIds: string[];
  hasSeenWelcomeTutorial: boolean;
  offlinePacks: OfflinePackRecord[];
  pendingCloudSync: PendingCloudSyncState;
}
