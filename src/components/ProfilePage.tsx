import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  BellOff,
  BookOpen,
  CheckCircle2,
  Cloud,
  CloudOff,
  Compass,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  History,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  MoonStar,
  Play,
  RefreshCw,
  RotateCcw,
  Settings2,
  Shield,
  ShieldAlert,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  Unlock,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '../firebase';
import {
  AppState,
  GradeLevel,
  KeyboardPreference,
  MissionHistoryEntry,
  NotificationCategory,
  NotificationPreferences,
  ProfileCustomization,
  ProfilePrivacySettings,
  SubjectId,
} from '../types';
import { PLANET_SUBJECTS } from '../data/curriculum';
import {
  getStudentProgress,
  isRequirementUnlocked,
  normalizeCustomization,
  PROGRESSION_BADGES,
} from '../data/cosmetics';
import { ALL_GRADES, GRADE_LABELS, getSubjectStats } from '../utils/storage';
import { buildSmartRevisionSummary } from '../utils/smartRevision';
import { CloudFriendRequest } from '../services/firebaseService';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { PlanetIcon } from './PlanetIcons';
import { GalaxySelect } from './GalaxySelect';
import { InfoPageKind } from './InfoPagesModal';
import { ProfileCardView } from './AvatarCanvas';
import { ProfileCustomizerModal } from './ProfileCustomizerModal';
import { GuestNoticeCard } from './GuestNoticeCard';

interface ProfilePageProps {
  state: AppState;
  isGuest?: boolean;
  firebaseUser?: FirebaseUser | null;
  cloudRequests?: CloudFriendRequest[];
  isVerifiedAdmin?: boolean;
  isCloudSignedIn?: boolean;
  isSyncingCloud?: boolean;
  keyboardPreference?: KeyboardPreference;
  onToggleKeyboardPreference?: (next: KeyboardPreference) => void;
  lightweightGalaxy?: boolean;
  onToggleLightweightGalaxy?: (next: boolean) => void;
  onUpdateGrade: (grade: GradeLevel) => void;
  onToggleSubject: (subjectId: SubjectId) => void;
  onToggleTheme?: () => void;
  onSaveProfileCustomization: (payload: {
    name: string;
    grade: GradeLevel;
    customization: ProfileCustomization;
  }) => void;
  onUpdateNotificationPrefs?: (prefs: NotificationPreferences) => void;
  onUnblockCloudFriend?: (requestId: string) => Promise<void>;
  onUnblockLocalFriend?: (friendId: string) => void;
  onRelaunchMission?: (mission: MissionHistoryEntry) => void;
  onLaunchWrongQuestionsQuiz?: () => void;
  onSyncNow?: () => Promise<void>;
  onRemoveOfflinePack?: (packId: string) => void;
  onOpenWelcomeTutorial?: () => void;
  onOpenSignIn: () => void;
  onSignOut?: () => void;
  onDeleteAccount?: () => Promise<void>;
  onOpenAdminPanel?: () => void;
  onOpenInfoPage: (page: InfoPageKind) => void;
  onResetProgress: () => void;
}

const PRIVACY_OPTIONS: { key: keyof ProfilePrivacySettings; label: string }[] = [
  { key: 'showTitleAndEmoji', label: 'Titre personnalisé & emoji préféré' },
  { key: 'showBio', label: 'Biographie' },
  { key: 'showGrade', label: 'Niveau scolaire (classe)' },
  { key: 'showFavoriteSubjects', label: 'Matières préférées' },
  { key: 'showStats', label: 'XP, quiz réalisés & flashcards maîtrisées' },
  { key: 'showBadges', label: 'Badges et trophées' },
  { key: 'showUnlockedPlanets', label: 'Planètes débloquées' },
];

const NOTIFICATION_CATEGORY_LABELS: {
  id: NotificationCategory;
  label: string;
}[] = [
  { id: 'friendRequests', label: 'Demandes d’amis' },
  { id: 'challenges', label: 'Défis multijoueurs' },
  { id: 'sharedGroups', label: 'Groupes de Flashcards reçus' },
  { id: 'plannerReminders', label: 'Rappels du planning' },
  { id: 'reportUpdates', label: 'Mises à jour des signalements' },
];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  state,
  isGuest = false,
  firebaseUser,
  cloudRequests = [],
  isVerifiedAdmin,
  isCloudSignedIn,
  isSyncingCloud,
  keyboardPreference = 'quizflash',
  onToggleKeyboardPreference,
  lightweightGalaxy = false,
  onToggleLightweightGalaxy,
  onUpdateGrade,
  onToggleSubject,
  onToggleTheme,
  onSaveProfileCustomization,
  onUpdateNotificationPrefs,
  onUnblockCloudFriend,
  onUnblockLocalFriend,
  onRelaunchMission,
  onLaunchWrongQuestionsQuiz,
  onSyncNow,
  onRemoveOfflinePack,
  onOpenWelcomeTutorial,
  onOpenSignIn,
  onSignOut,
  onDeleteAccount,
  onOpenAdminPanel,
  onOpenInfoPage,
  onResetProgress,
}) => {
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'quiz' | 'flashcards'>('all');
  const isOnline = useOnlineStatus();

  // Inline password change state (with eye toggles)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMessage, setPwdMessage] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Account actions state
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [accountActionLoading, setAccountActionLoading] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [unblockingId, setUnblockingId] = useState<string | null>(null);

  const avgScore =
    state.missionHistory.length > 0
      ? Math.round(
          state.missionHistory.reduce((acc, m) => acc + m.scorePercent, 0) /
            state.missionHistory.length
        )
      : 0;

  const bestScore = useMemo(() => {
    if (state.missionHistory.length === 0) return 0;
    return Math.max(...state.missionHistory.map((m) => m.scorePercent));
  }, [state.missionHistory]);

  const totalCorrectAnswers = useMemo(
    () => state.missionHistory.reduce((acc, m) => acc + m.correctCount, 0),
    [state.missionHistory]
  );

  const bestSubject = useMemo(() => {
    let bestName: string | null = null;
    let bestPct = -1;
    for (const subj of PLANET_SUBJECTS) {
      const st = getSubjectStats(state, subj.id);
      if (st.averagePercent !== null && st.averagePercent > bestPct) {
        bestPct = st.averagePercent;
        bestName = subj.name;
      }
    }
    return bestName ? `${bestName} (${bestPct}%)` : 'À découvrir';
  }, [state]);

  const progress = getStudentProgress(state);
  const customization = normalizeCustomization(state.profile.customization);
  const smartSummary = useMemo(() => buildSmartRevisionSummary(state), [state]);
  const unresolvedErrors = useMemo(
    () => state.wrongQuestions.filter((w) => !w.resolved),
    [state.wrongQuestions]
  );

  const unlockedBadgesCount = useMemo(
    () =>
      PROGRESSION_BADGES.filter((b) =>
        isRequirementUnlocked(b.unlock, progress)
      ).length,
    [progress]
  );

  const blockedCloudRequests = useMemo(() => {
    if (!firebaseUser) return [];
    return cloudRequests.filter((r) => r.status === 'blocked');
  }, [cloudRequests, firebaseUser]);

  const blockedLocalFriends = useMemo(
    () => state.friends.filter((f) => f.blocked),
    [state.friends]
  );

  const hasPasswordProvider = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'password')
  );

  const formatShortDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  const handleTogglePrivacyField = (key: keyof ProfilePrivacySettings) => {
    if (isGuest) {
      onOpenSignIn();
      return;
    }
    const nextCustomization: ProfileCustomization = {
      ...customization,
      privacy: {
        ...customization.privacy,
        [key]: !customization.privacy[key],
      },
    };
    onSaveProfileCustomization({
      name: state.profile.name,
      grade: state.profile.grade,
      customization: nextCustomization,
    });
  };

  const handleToggleNotificationCategory = (cat: NotificationCategory) => {
    if (!onUpdateNotificationPrefs) return;
    const prefs = state.notificationPrefs;
    onUpdateNotificationPrefs({
      ...prefs,
      categories: {
        ...prefs.categories,
        [cat]: !prefs.categories[cat],
      },
    });
  };

  const handlePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setPwdMessage(null);

    if (newPassword.length < 6) {
      setPwdMessage({
        kind: 'err',
        text: 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwdMessage({
        kind: 'err',
        text: 'La confirmation du mot de passe ne correspond pas.',
      });
      return;
    }

    setPwdLoading(true);
    try {
      if (currentPassword.trim() && firebaseUser.email) {
        const cred = EmailAuthProvider.credential(
          firebaseUser.email,
          currentPassword
        );
        await reauthenticateWithCredential(firebaseUser, cred);
      }
      await updatePassword(firebaseUser, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setNeedsReauth(false);
      setShowCurrentPwd(false);
      setShowNewPwd(false);
      setShowConfirmPwd(false);
      setPwdMessage({
        kind: 'ok',
        text: 'Mot de passe modifié avec succès !',
      });
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/requires-recent-login') {
        setNeedsReauth(true);
        setPwdMessage({
          kind: 'err',
          text: 'Pour ta sécurité, saisis d’abord ton mot de passe actuel ci-dessus puis valide.',
        });
      } else if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setPwdMessage({
          kind: 'err',
          text: 'Le mot de passe actuel saisi est incorrect.',
        });
      } else {
        setPwdMessage({
          kind: 'err',
          text: 'Impossible de modifier le mot de passe pour le moment.',
        });
      }
    } finally {
      setPwdLoading(false);
    }
  };

  const handleInlineSignOut = async () => {
    setAccountActionLoading(true);
    setAccountError(null);
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
      onSignOut?.();
    } catch {
      setAccountError('Erreur lors de la déconnexion.');
    } finally {
      setAccountActionLoading(false);
    }
  };

  const handleInlineDeleteAccount = async () => {
    setAccountActionLoading(true);
    setAccountError(null);
    try {
      if (firebaseUser && onDeleteAccount) {
        await onDeleteAccount();
      } else {
        onResetProgress();
      }
      setConfirmDeleteAccount(false);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      setAccountError(
        code === 'auth/requires-recent-login'
          ? 'Reconnecte-toi récemment depuis le bouton Connexion avant de supprimer ton compte.'
          : 'Impossible de supprimer le compte pour le moment.'
      );
    } finally {
      setAccountActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Top Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Mon espace Galaxy Pop · 100 % gratuit
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            Mon Profil
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => (isGuest ? onOpenSignIn() : setShowCustomizer(true))}
            className="pop-btn min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
          >
            {isGuest ? <Lock className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
            <span>{isGuest ? 'Profil (compte requis)' : 'Modifier mon profil'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSignIn}
            className="pop-btn min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-sm font-bold border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            <span>
              {state.profile.isSignedIn ? state.profile.name : 'Connexion'}
            </span>
          </button>

          {isVerifiedAdmin && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="pop-btn min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#EFE2BC] hover:bg-[#F5EBD0] text-slate-950 text-sm font-bold border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <Shield className="w-4 h-4" />
              <span>Admin</span>
            </button>
          )}
        </div>
      </div>

      {isGuest && (
        <GuestNoticeCard
          title="Mode invité : aperçu du profil"
          description="Connecte-toi gratuitement pour personnaliser ton avatar, modifier ton pseudo, enregistrer ta classe et synchroniser tes statistiques sur tous tes appareils."
          onConnect={onOpenSignIn}
        />
      )}

      {/* 1. Showcase Card: Avatar/Photo, Banner, Pseudo, Bio, Grade, Galactic Level, XP, Badges, Planets */}
      <ProfileCardView
        data={{
          displayName: state.profile.name,
          grade: state.profile.grade,
          customization,
          progress,
          avgScore,
          streakDays: state.profile.streakDays,
        }}
        actionSlot={
          !isGuest ? (
            <button
              type="button"
              onClick={() => setShowCustomizer(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF5]/95 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Modifier mon profil</span>
            </button>
          ) : undefined
        }
      />

      {/* 2. Mes statistiques réelles & Réussites personnelles */}
      <section className="rounded-3xl p-5 sm:p-6 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#343982] shadow-[0_4px_0_#09091a] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-500" />
            <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
              Mes statistiques & réussites personnelles
            </h2>
          </div>
          <span className="text-xs font-extrabold font-mono-num text-indigo-700 dark:text-amber-300">
            Niveau galactique {progress.galacticLevel} · {progress.xp % 250}/250 XP avant niveau{' '}
            {progress.galacticLevel + 1}
          </span>
        </div>

        <div className="h-3 rounded-full bg-slate-200 dark:bg-[#1B1F52] border border-slate-950/20 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${progress.levelProgressPercent}%` }}
          />
        </div>

        {/* Colorful Galaxy Pop Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-amber-400/20 dark:bg-amber-400/10 border-2 border-slate-950 dark:border-amber-400/60 space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-amber-200">
              Quiz terminés
            </p>
            <p className="text-2xl font-extrabold font-mono-num text-slate-950 dark:text-white">
              {state.missionHistory.length}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono-num">
              {totalCorrectAnswers} bonnes réponses
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-400/20 dark:bg-emerald-400/10 border-2 border-slate-950 dark:border-emerald-400/60 space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-emerald-200">
              Moyenne des résultats
            </p>
            <p className="text-2xl font-extrabold font-mono-num text-emerald-700 dark:text-emerald-300">
              {state.missionHistory.length > 0 ? `${avgScore}%` : '—'}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono-num">
              Meilleur score : {state.missionHistory.length > 0 ? `${bestScore}%` : '—'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-sky-400/20 dark:bg-sky-400/10 border-2 border-slate-950 dark:border-sky-400/60 space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-sky-200">
              Flashcards maîtrisées
            </p>
            <p className="text-2xl font-extrabold font-mono-num text-sky-700 dark:text-sky-300">
              {progress.flashcards}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 font-mono-num">
              {state.flashcardHistory.length} séance{state.flashcardHistory.length > 1 ? 's' : ''}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-violet-400/20 dark:bg-violet-400/10 border-2 border-slate-950 dark:border-violet-400/60 space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:text-violet-200">
              Trophées & Matière forte
            </p>
            <p className="text-2xl font-extrabold font-mono-num text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
              <Trophy className="w-5 h-5 text-amber-500" />
              <span>
                {unlockedBadgesCount}/{PROGRESSION_BADGES.length}
              </span>
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
              {bestSubject}
            </p>
          </div>
        </div>

        {/* Réussites personnelles */}
        <div className="p-4 rounded-2xl bg-[#EFE2BC]/60 dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Flame className="w-4 h-4 text-orange-500 shrink-0" />
            <div>
              <p className="font-extrabold text-slate-950 dark:text-white">
                Régularité sans pression
              </p>
              <p className="text-slate-600 dark:text-slate-300 font-mono-num">
                {state.profile.streakDays} jour{state.profile.streakDays > 1 ? 's' : ''} d’activité · 0 pénalité
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Compass className="w-4 h-4 text-indigo-500 shrink-0" />
            <div>
              <p className="font-extrabold text-slate-950 dark:text-white">
                Planètes explorées
              </p>
              <p className="text-slate-600 dark:text-slate-300 font-mono-num">
                {progress.unlockedPlanets.length} / {PLANET_SUBJECTS.length} débloquées
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <div>
              <p className="font-extrabold text-slate-950 dark:text-white">
                Points boutique gagnés
              </p>
              <p className="text-slate-600 dark:text-slate-300 font-mono-num">
                {state.shop.virtualPoints} pts · {state.shop.unlockedItemIds.length} objets
              </p>
            </div>
          </div>
        </div>

        {/* Progression par matière */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {PLANET_SUBJECTS.map((subj) => {
            const st = getSubjectStats(state, subj.id);
            const pct = st.averagePercent ?? 0;
            return (
              <div
                key={subj.id}
                className="p-3.5 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <PlanetIcon subjectId={subj.id} size={24} />
                    <span className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                      {subj.name}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold font-mono-num text-slate-600 dark:text-amber-300 shrink-0">
                    {st.missionsCount} quiz · {st.averagePercent !== null ? `${pct}%` : '—'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-[#1B1F52] overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Badges & Trophées */}
      <section className="rounded-3xl p-5 sm:p-6 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#343982] shadow-[0_4px_0_#09091a] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            <span>Badges & trophées à débloquer</span>
          </h2>
          <span className="text-xs font-extrabold font-mono-num text-slate-600 dark:text-amber-300">
            {unlockedBadgesCount}/{PROGRESSION_BADGES.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PROGRESSION_BADGES.map((badge) => {
            const unlocked = isRequirementUnlocked(badge.unlock, progress);
            return (
              <div
                key={badge.id}
                className={`p-3 rounded-2xl border-2 space-y-1 ${
                  unlocked
                    ? 'bg-white dark:bg-[#0D0F2B] border-slate-950 dark:border-amber-400'
                    : 'bg-slate-100/80 dark:bg-[#0A0C22] border-slate-300 dark:border-[#24285E] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xl">{badge.emoji}</span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg ${
                      unlocked
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-slate-200 dark:bg-[#191D4D] text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {unlocked ? 'Obtenu' : badge.unlock.label}
                  </span>
                </div>
                <p className="text-xs font-extrabold text-slate-950 dark:text-white">
                  {badge.name}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                  {badge.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Historique des révisions (Quiz + Flashcards + Erreurs + Relance 1-clic) */}
      <section className="rounded-3xl p-5 sm:p-6 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#343982] shadow-[0_4px_0_#09091a] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-amber-500" />
            <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
              Historique des révisions
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tout' },
                { id: 'quiz', label: `Quiz (${state.missionHistory.length})` },
                {
                  id: 'flashcards',
                  label: `Flashcards (${state.flashcardHistory.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHistoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  historyFilter === tab.id
                    ? 'bg-amber-400 text-slate-950 border-slate-950'
                    : 'bg-white dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-300 border-slate-950/20 dark:border-[#2C3174]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Unresolved errors shortcut */}
        {unresolvedErrors.length > 0 && onLaunchWrongQuestionsQuiz && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-extrabold text-rose-900 dark:text-rose-200">
                  {unresolvedErrors.length} mauvaise{unresolvedErrors.length > 1 ? 's' : ''} réponse
                  {unresolvedErrors.length > 1 ? 's' : ''} à revoir
                </p>
                <p className="text-rose-700 dark:text-rose-300">
                  Notions prioritaires :{' '}
                  {smartSummary.weakestChapters
                    .slice(0, 2)
                    .map((c) => c.chapterTitle)
                    .join(', ') || unresolvedErrors[0].chapterTitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLaunchWrongQuestionsQuiz}
              className="pop-btn inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border-2 border-slate-950 cursor-pointer shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950" />
              <span>Réviser mes erreurs</span>
            </button>
          </div>
        )}

        {/* Quizzes List */}
        {(historyFilter === 'all' || historyFilter === 'quiz') && (
          <div className="space-y-2">
            {state.missionHistory.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-400 py-2">
                Aucun quiz terminé pour le moment. Lance un quiz pour suivre ta progression ici !
              </p>
            ) : (
              state.missionHistory.slice(0, 12).map((mission) => (
                <div
                  key={mission.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PlanetIcon subjectId={mission.subjectId} size={32} />
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                        {mission.subjectLabel || mission.subjectId} — {mission.chapterTitle}
                      </p>
                      <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                        Score :{' '}
                        <strong
                          className={
                            mission.scorePercent >= 75
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : mission.scorePercent >= 50
                                ? 'text-amber-600 dark:text-amber-300'
                                : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {mission.scorePercent}%
                        </strong>{' '}
                        ({mission.correctCount}/{mission.totalCount}) ·{' '}
                        {formatShortDate(mission.completedAt)}
                      </p>
                    </div>
                  </div>

                  {onRelaunchMission && (
                    <button
                      type="button"
                      onClick={() => onRelaunchMission(mission)}
                      className="pop-btn inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFE2BC] hover:bg-amber-300 dark:bg-[#191D4D] dark:hover:bg-amber-400 dark:hover:text-slate-950 text-slate-950 dark:text-amber-300 text-xs font-extrabold border border-slate-950/30 cursor-pointer shrink-0"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Relancer ce quiz</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Flashcard Sessions List */}
        {(historyFilter === 'all' || historyFilter === 'flashcards') &&
          state.flashcardHistory.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-950/10 dark:border-[#292E6B]">
              <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-amber-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>Sessions Flashcards récentes</span>
              </p>
              {state.flashcardHistory.slice(0, 8).map((sess) => (
                <div
                  key={sess.id}
                  className="p-3 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-950 dark:text-white truncate">
                      {sess.title}
                    </p>
                    <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                      {sess.masteredCount}/{sess.cardsReviewed} maîtrisées ·{' '}
                      {formatShortDate(sess.completedAt)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-400/25 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold font-mono-num shrink-0">
                    +{sess.pointsEarned} pts
                  </span>
                </div>
              ))}
            </div>
          )}
      </section>

      {/* 5. Multi-device Sync & Offline Packs */}
      <section className="rounded-3xl p-5 sm:p-6 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#343982] shadow-[0_4px_0_#09091a] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isOnline && isCloudSignedIn ? (
              <Cloud className="w-5 h-5 text-emerald-500" />
            ) : !isOnline ? (
              <WifiOff className="w-5 h-5 text-amber-500" />
            ) : (
              <CloudOff className="w-5 h-5 text-slate-400" />
            )}
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
                Synchronisation & mode hors connexion
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {!isOnline
                  ? 'Mode hors ligne actif : tes progrès sont gardés localement et seront synchronisés au retour du réseau.'
                  : isCloudSignedIn
                    ? state.pendingCloudSync.dirty
                      ? 'Modifications en attente de synchronisation.'
                      : 'Compte synchronisé sur tous tes appareils.'
                    : 'Connecte-toi pour retrouver tes groupes, cours, planning et achats sur plusieurs appareils.'}
              </p>
            </div>
          </div>

          {isCloudSignedIn && onSyncNow && (
            <button
              type="button"
              disabled={!isOnline || isSyncingCloud}
              onClick={() => void onSyncNow()}
              className="pop-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0D0F2B] disabled:opacity-50 text-slate-950 dark:text-white text-xs font-extrabold border-2 border-slate-950 dark:border-[#3D449E] cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
              <span>{isSyncingCloud ? 'Synchro...' : 'Synchroniser'}</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
              <span>Packs de quiz hors ligne ({state.offlinePacks.length})</span>
            </p>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Télécharge depuis l’onglet Quiz
            </span>
          </div>

          {state.offlinePacks.length === 0 ? (
            <p className="text-xs text-slate-600 dark:text-slate-400 p-3 rounded-xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174]">
              Aucun pack téléchargé pour l’instant. Va dans l’onglet <strong>Quiz</strong> pour enregistrer une matière sans connexion.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {state.offlinePacks.map((pack) => (
                <div
                  key={pack.id}
                  className="p-3 rounded-xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-950 dark:text-white truncate">
                      {pack.subjectName} · {GRADE_LABELS[pack.grade]}
                    </p>
                    <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                      {pack.questionCount} questions en cache
                    </p>
                  </div>
                  {onRemoveOfflinePack && (
                    <button
                      type="button"
                      onClick={() => onRemoveOfflinePack(pack.id)}
                      aria-label={`Supprimer pack ${pack.subjectName}`}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. PARAMÈTRES INTÉGRÉS DIRECTEMENT DANS LE PROFIL */}
      <section className="rounded-3xl p-5 sm:p-6 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#343982] shadow-[0_4px_0_#09091a] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-amber-500" />
            <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
              Paramètres du profil & sécurité
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Enregistrés automatiquement
          </span>
        </div>

        {/* 6A. Apparence (Clair/Sombre) & Classe */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-amber-300">
              Apparence du site
            </p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                  Mode clair et sombre
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Thème actif : {state.theme === 'dark' ? 'Nuit galactique' : 'Crème solaire'}
                </p>
              </div>
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="pop-btn inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer shrink-0"
                >
                  {state.theme === 'dark' ? (
                    <>
                      <Sun className="w-4 h-4" />
                      <span>Mode clair</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4" />
                      <span>Mode sombre</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] space-y-3">
            <GalaxySelect
              label="Classe et niveau scolaire (6e à Terminale)"
              value={state.profile.grade}
              onChange={(val) =>
                isGuest ? onOpenSignIn() : onUpdateGrade(val as GradeLevel)
              }
              searchable={false}
              options={ALL_GRADES.map((grade) => ({
                value: grade,
                label: `Niveau ${GRADE_LABELS[grade]}`,
                subtitle: 'Programmes officiels 2026-2027',
              }))}
            />

            {onToggleKeyboardPreference && (
              <div className="pt-2 border-t border-slate-200 dark:border-[#2C3174] flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Clavier d’exercice (Maths / Langues)
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {keyboardPreference === 'quizflash'
                      ? 'Clavier QuizFlash activé'
                      : 'Clavier téléphone natif activé'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onToggleKeyboardPreference(
                      keyboardPreference === 'quizflash' ? 'native' : 'quizflash'
                    )
                  }
                  className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-[#191D4D] text-xs font-extrabold cursor-pointer"
                >
                  {keyboardPreference === 'quizflash' ? 'QuizFlash' : 'Téléphone'}
                </button>
              </div>
            )}

            {onToggleLightweightGalaxy && (
              <div className="pt-2 border-t border-slate-200 dark:border-[#2C3174] flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Mode graphique léger (Galaxie)
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Réduit les animations pour économiser la batterie
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleLightweightGalaxy(!lightweightGalaxy)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold cursor-pointer ${
                    lightweightGalaxy
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-100 dark:bg-[#191D4D] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {lightweightGalaxy ? 'Activé' : 'Désactivé'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 6B. Confidentialité du profil (privé par défaut) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-500 shrink-0" />
              <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                Confidentialité du profil (privé par défaut)
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Partage facultatif uniquement avec tes amis acceptés
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {PRIVACY_OPTIONS.map((item) => {
              const enabled = customization.privacy[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleTogglePrivacyField(item.key)}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#13153A] border border-slate-200 dark:border-[#2C3174] flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {item.label}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border shrink-0 ${
                      enabled
                        ? 'bg-emerald-400 text-slate-950 border-slate-950'
                        : 'bg-slate-200 dark:bg-[#1E2258] text-slate-600 dark:text-slate-300 border-transparent'
                    }`}
                  >
                    {enabled ? 'Amis' : 'Privé'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 6C. Gestion des notifications */}
        {onUpdateNotificationPrefs && (
          <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {state.notificationPrefs.allMuted ? (
                  <BellOff className="w-4 h-4 text-rose-500 shrink-0" />
                ) : (
                  <Bell className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                  Gestion des notifications
                </h3>
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateNotificationPrefs({
                    ...state.notificationPrefs,
                    allMuted: !state.notificationPrefs.allMuted,
                  })
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  state.notificationPrefs.allMuted
                    ? 'bg-rose-500 text-white border-slate-950'
                    : 'bg-amber-400 text-slate-950 border-slate-950'
                }`}
              >
                {state.notificationPrefs.allMuted
                  ? 'Mode silencieux activé'
                  : 'Notifications actives'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {NOTIFICATION_CATEGORY_LABELS.map((cat) => {
                const enabled = state.notificationPrefs.categories[cat.id];
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleToggleNotificationCategory(cat.id)}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#13153A] border border-slate-200 dark:border-[#2C3174] flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {cat.label}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 ${
                        enabled
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-200 dark:bg-[#1E2258] text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {enabled ? 'Oui' : 'Non'}
                    </span>
                  </button>
                );
              })}

              {/* Quiet hours toggle */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#13153A] border border-slate-200 dark:border-[#2C3174] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <MoonStar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                    Heures calmes ({state.notificationPrefs.quietStart}–
                    {state.notificationPrefs.quietEnd})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNotificationPrefs({
                      ...state.notificationPrefs,
                      quietHoursEnabled: !state.notificationPrefs.quietHoursEnabled,
                    })
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 cursor-pointer ${
                    state.notificationPrefs.quietHoursEnabled
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-200 dark:bg-[#1E2258] text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {state.notificationPrefs.quietHoursEnabled ? 'Actif' : 'Off'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 6D. Gestion des amis bloqués */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
              <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                Gestion des amis bloqués
              </h3>
            </div>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
              {blockedCloudRequests.length + blockedLocalFriends.length} bloqué(s)
            </span>
          </div>

          {blockedCloudRequests.length === 0 && blockedLocalFriends.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aucun ami bloqué pour le moment. Tu peux bloquer un élève depuis l’onglet Amis si besoin.
            </p>
          ) : (
            <div className="space-y-2">
              {blockedCloudRequests.map((req) => {
                const otherName =
                  req.fromUid === firebaseUser?.uid ? req.toName : req.fromName;
                return (
                  <div
                    key={req.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#13153A] border border-slate-200 dark:border-[#2C3174] flex items-center justify-between gap-2"
                  >
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {otherName}
                    </span>
                    {onUnblockCloudFriend && (
                      <button
                        type="button"
                        disabled={unblockingId === req.id}
                        onClick={async () => {
                          setUnblockingId(req.id);
                          try {
                            await onUnblockCloudFriend(req.id);
                          } finally {
                            setUnblockingId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold border border-slate-950 cursor-pointer shrink-0"
                      >
                        <Unlock className="w-3 h-3" />
                        <span>Débloquer</span>
                      </button>
                    )}
                  </div>
                );
              })}

              {blockedLocalFriends.map((fr) => (
                <div
                  key={fr.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#13153A] border border-slate-200 dark:border-[#2C3174] flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {fr.name} ({fr.friendCode})
                  </span>
                  {onUnblockLocalFriend && (
                    <button
                      type="button"
                      onClick={() => onUnblockLocalFriend(fr.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold border border-slate-950 cursor-pointer shrink-0"
                    >
                      <Unlock className="w-3 h-3" />
                      <span>Débloquer</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 6E. Modification du mot de passe, Déconnexion & Suppression du compte */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-indigo-500 shrink-0" />
            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
              Sécurité, mot de passe & gestion du compte
            </h3>
          </div>

          {!firebaseUser ? (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-[#13153A] border border-amber-300 dark:border-[#2C3174] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Tu utilises QuizFlash en mode local. Connecte-toi pour protéger ton compte par mot de passe ou Google.
              </p>
              <button
                type="button"
                onClick={onOpenSignIn}
                className="pop-btn px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 cursor-pointer shrink-0"
              >
                Se connecter / Créer un compte
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {hasPasswordProvider ? (
                <form
                  onSubmit={handlePasswordChangeSubmit}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-[#13153A] border border-slate-200 dark:border-[#2C3174] space-y-3"
                >
                  <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                    Modifier mon mot de passe ({firebaseUser.email})
                  </p>

                  {pwdMessage && (
                    <div
                      className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                        pwdMessage.kind === 'ok'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-300'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{pwdMessage.text}</span>
                    </div>
                  )}

                  {needsReauth && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Mot de passe actuel
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPwd ? 'text' : 'password'}
                          required={needsReauth}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Ton mot de passe actuel"
                          className="w-full px-3.5 pr-11 py-2 rounded-xl bg-white dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPwd((v) => !v)}
                          aria-label={
                            showCurrentPwd
                              ? 'Masquer le mot de passe actuel'
                              : 'Afficher le mot de passe actuel'
                          }
                          className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-amber-300 cursor-pointer"
                        >
                          {showCurrentPwd ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Nouveau mot de passe
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPwd ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="6 caractères minimum"
                          className="w-full px-3.5 pr-11 py-2 rounded-xl bg-white dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPwd((v) => !v)}
                          aria-label={
                            showNewPwd
                              ? 'Masquer le nouveau mot de passe'
                              : 'Afficher le nouveau mot de passe'
                          }
                          className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-amber-300 cursor-pointer"
                        >
                          {showNewPwd ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Confirmer le mot de passe
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPwd ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          placeholder="Retape ton nouveau mot de passe"
                          className="w-full px-3.5 pr-11 py-2 rounded-xl bg-white dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPwd((v) => !v)}
                          aria-label={
                            showConfirmPwd
                              ? 'Masquer la confirmation'
                              : 'Afficher la confirmation'
                          }
                          className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-amber-300 cursor-pointer"
                        >
                          {showConfirmPwd ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={pwdLoading}
                    className="pop-btn px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-extrabold border-2 border-slate-950 cursor-pointer"
                  >
                    {pwdLoading ? 'Mise à jour...' : 'Enregistrer le nouveau mot de passe'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300 p-3 rounded-xl bg-slate-50 dark:bg-[#13153A] border border-slate-200 dark:border-[#2C3174]">
                  Connecté avec Google ({firebaseUser.email}) : ton mot de passe est protégé directement par ton compte Google.
                </p>
              )}

              {accountError && (
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  {accountError}
                </p>
              )}

              {/* Sign out & Delete Account */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-[#2C3174]">
                <button
                  type="button"
                  disabled={accountActionLoading}
                  onClick={() => void handleInlineSignOut()}
                  className="pop-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#191D4D] hover:bg-slate-200 dark:hover:bg-[#232864] text-slate-900 dark:text-white text-xs font-extrabold border-2 border-slate-950/20 dark:border-[#3A4096] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Se déconnecter</span>
                </button>

                {!confirmDeleteAccount ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAccount(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-300 dark:border-rose-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer mon compte</span>
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={accountActionLoading}
                      onClick={() => void handleInlineDeleteAccount()}
                      className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
                    >
                      {accountActionLoading ? 'Suppression...' : 'Confirmer la suppression définitive'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAccount(false)}
                      className="px-3 py-2 text-xs font-bold text-slate-500 cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 6F. Planètes visibles dans ma galaxie */}
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
              Planètes visibles dans ma galaxie
            </h3>
            <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
              {state.profile.enabledSubjects.length} / {PLANET_SUBJECTS.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PLANET_SUBJECTS.map((planet) => {
              const enabled = state.profile.enabledSubjects.includes(planet.id);
              return (
                <button
                  key={planet.id}
                  type="button"
                  onClick={() => onToggleSubject(planet.id)}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                    enabled
                      ? 'bg-indigo-50/70 dark:bg-[#181C4C] border-indigo-400 dark:border-indigo-400/70'
                      : 'bg-slate-50 dark:bg-[#101232] border-slate-200 dark:border-[#25295E] opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <PlanetIcon subjectId={planet.id} size={28} />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {planet.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {enabled ? 'Active dans la galaxie' : 'Masquée'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                      enabled
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-slate-200 dark:bg-[#1E2258] text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {enabled ? 'Active' : 'Off'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Important Links, RGPD & Feedback */}
      <section className="rounded-2xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-3">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-500" />
          <span>Informations, tutoriel & assistance</span>
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {onOpenWelcomeTutorial && (
            <button
              type="button"
              onClick={onOpenWelcomeTutorial}
              className="p-3 rounded-xl bg-amber-50 dark:bg-[#191D4D] border border-amber-400 text-left text-xs font-extrabold text-slate-950 dark:text-amber-300 flex items-center gap-2 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Revoir le tutoriel</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenInfoPage('feedback')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 text-left text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Avis et bugs ({state.feedbackReports.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInfoPage('faq')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 text-left text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-indigo-500 shrink-0" />
            <span>À propos & FAQ</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInfoPage('privacy')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 text-left text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Confidentialité & RGPD</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenInfoPage('legal')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 text-left text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            Mentions légales & CGU
          </button>

          <button
            type="button"
            onClick={() => onOpenInfoPage('contact')}
            className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 text-left text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            Contact
          </button>
        </div>
      </section>

      {/* Reset Local Data */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onResetProgress}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-rose-500 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Supprimer mes données locales et réinitialiser</span>
        </button>
      </div>

      {/* Live Preview Customization Studio */}
      {showCustomizer && !isGuest && (
        <ProfileCustomizerModal
          state={state}
          onSave={(payload) => {
            onSaveProfileCustomization(payload);
            setShowCustomizer(false);
          }}
          onClose={() => setShowCustomizer(false)}
        />
      )}
    </div>
  );
};
