import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  ChevronRight,
  History,
  Keyboard,
  Lock,
  Moon,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Sun,
  User,
  Users,
  Zap,
} from 'lucide-react';
import {
  AppState,
  GradeLevel,
  KeyboardPreference,
  MissionHistoryEntry,
  SpaceSubView,
} from '../types';
import { ALL_GRADES, GRADE_LABELS } from '../utils/storage';
import { InfoPageKind } from './InfoPagesModal';
import { GuestNoticeCard } from './GuestNoticeCard';
import { PlanetIcon } from './PlanetIcons';

interface MySpacePageProps {
  state: AppState;
  isGuest: boolean;
  subView: SpaceSubView;
  onSelectSubView: (view: SpaceSubView) => void;
  onOpenConnectPrompt: () => void;
  onToggleTheme: () => void;
  onUpdateGrade: (grade: GradeLevel) => void;
  onToggleKeyboardPreference: (next: KeyboardPreference) => void;
  onToggleLightweightGalaxy: (next: boolean) => void;
  onOpenTutorial: () => void;
  onOpenInfoPage: (page: InfoPageKind) => void;
  onRelaunchMission: (mission: MissionHistoryEntry) => void;
  onLaunchWrongQuestionsQuiz: () => void;
  onResetProgress: () => void;
  onSignOut?: () => void;
  children?: React.ReactNode;
}

export const MySpacePage: React.FC<MySpacePageProps> = ({
  state,
  isGuest,
  subView,
  onSelectSubView,
  onOpenConnectPrompt,
  onToggleTheme,
  onUpdateGrade,
  onToggleKeyboardPreference,
  onToggleLightweightGalaxy,
  onOpenTutorial,
  onOpenInfoPage,
  onRelaunchMission,
  onLaunchWrongQuestionsQuiz,
  onResetProgress,
  onSignOut,
  children,
}) => {
  const [historyTab, setHistoryTab] = useState<'all' | 'quiz' | 'flashcards'>(
    'all'
  );

  if (subView === 'settings') {
    const lightweight = Boolean(state.galaxyPrefs?.lightweightGraphics);
    return (
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-5">
        <button
          type="button"
          onClick={() => onSelectSubView('hub')}
          className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-amber-500" />
          <span>Mon espace · Paramètres</span>
        </button>

        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
          Paramètres
        </h1>

        {isGuest && (
          <GuestNoticeCard
            title="Préférences locales"
            description="Tu peux changer le thème, le clavier d'exercice et le mode léger dès maintenant. Connecte-toi pour enregistrer ta classe et tes paramètres dans le cloud."
            onConnect={onOpenConnectPrompt}
          />
        )}

        <div className="space-y-3">
          {/* Theme */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {state.theme === 'dark' ? (
                <Moon className="w-5 h-5 text-amber-400" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                  Thème d’affichage
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {state.theme === 'dark' ? 'Mode sombre' : 'Mode clair'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="pop-btn min-h-[44px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 cursor-pointer"
            >
              Basculer
            </button>
          </div>

          {/* Keyboard */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Keyboard className="w-5 h-5 text-violet-500" />
              <div>
                <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                  Clavier de révision (Maths / Langues)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {state.keyboardPreference === 'quizflash'
                    ? 'Clavier QuizFlash actif'
                    : 'Clavier téléphone natif actif'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onToggleKeyboardPreference(
                  state.keyboardPreference === 'quizflash'
                    ? 'native'
                    : 'quizflash'
                )
              }
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#1B1F4E] text-xs font-extrabold cursor-pointer"
            >
              {state.keyboardPreference === 'quizflash'
                ? 'QuizFlash'
                : 'Téléphone'}
            </button>
          </div>

          {/* Lightweight Galaxy */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-emerald-500" />
              <div>
                <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                  Mode graphique léger (Galaxie)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Réduit les animations spatiales sur téléphone
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggleLightweightGalaxy(!lightweight)}
              className={`min-h-[44px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                lightweight
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-slate-100 dark:bg-[#1B1F4E]'
              }`}
            >
              {lightweight ? 'Activé' : 'Désactivé'}
            </button>
          </div>

          {/* Grade selector */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-2">
            <p className="text-sm font-extrabold text-slate-950 dark:text-white">
              Niveau scolaire ({GRADE_LABELS[state.profile.grade]})
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {ALL_GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() =>
                    isGuest ? onOpenConnectPrompt() : onUpdateGrade(g)
                  }
                  className={`min-h-[40px] rounded-xl text-xs font-extrabold border cursor-pointer ${
                    state.profile.grade === g
                      ? 'bg-amber-400 text-slate-950 border-slate-950'
                      : 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2C3174]'
                  }`}
                >
                  {GRADE_LABELS[g]}
                </button>
              ))}
            </div>
          </div>

          {/* Account & Tutorial & Legal */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenTutorial}
              className="min-h-[44px] px-3.5 rounded-xl bg-amber-50 dark:bg-[#191D4D] border border-amber-400 text-xs font-extrabold text-left cursor-pointer"
            >
              Revoir le tutoriel d’accueil
            </button>
            <button
              type="button"
              onClick={() => onOpenInfoPage('privacy')}
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-200 dark:border-[#2C3174] text-xs font-bold text-left inline-flex items-center gap-2 cursor-pointer"
            >
              <Shield className="w-4 h-4 text-emerald-500" />
              <span>Confidentialité & RGPD</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenInfoPage('faq')}
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-200 dark:border-[#2C3174] text-xs font-bold text-left cursor-pointer"
            >
              FAQ & Aide
            </button>
            <button
              type="button"
              onClick={() => onOpenInfoPage('feedback')}
              className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-200 dark:border-[#2C3174] text-xs font-bold text-left cursor-pointer"
            >
              Signaler un bug / Donner un avis
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {isGuest ? (
              <button
                type="button"
                onClick={onOpenConnectPrompt}
                className="pop-btn min-h-[44px] px-5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 cursor-pointer"
              >
                Se connecter / Créer un compte
              </button>
            ) : (
              onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-[#191D4D] text-xs font-extrabold cursor-pointer"
                >
                  Se déconnecter
                </button>
              )
            )}

            <button
              type="button"
              onClick={onResetProgress}
              className="min-h-[44px] px-3 rounded-xl text-xs font-bold text-rose-600 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser le cache local</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'history') {
    const unresolvedErrors = state.wrongQuestions.filter((w) => !w.resolved);
    return (
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-5">
        <button
          type="button"
          onClick={() => onSelectSubView('hub')}
          className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-amber-500" />
          <span>Mon espace · Historique</span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
            Historique des révisions
          </h1>
          <div className="flex gap-1.5">
            {(
              [
                { id: 'all', label: 'Tout' },
                { id: 'quiz', label: `Quiz (${state.missionHistory.length})` },
                {
                  id: 'flashcards',
                  label: `Flashcards (${state.flashcardHistory.length})`,
                },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setHistoryTab(t.id)}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  historyTab === t.id
                    ? 'bg-amber-400 text-slate-950 border-slate-950'
                    : 'bg-white dark:bg-[#13153A] border-slate-200 dark:border-[#343982]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {unresolvedErrors.length > 0 && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-bold text-rose-800 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{unresolvedErrors.length} erreur(s) à corriger</span>
            </div>
            <button
              type="button"
              onClick={onLaunchWrongQuestionsQuiz}
              className="pop-btn min-h-[40px] px-3.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 cursor-pointer shrink-0"
            >
              Réviser mes erreurs
            </button>
          </div>
        )}

        {(historyTab === 'all' || historyTab === 'quiz') && (
          <div className="space-y-2.5">
            {state.missionHistory.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Aucun quiz terminé pour le moment.
              </p>
            ) : (
              state.missionHistory.slice(0, 20).map((m) => (
                <div
                  key={m.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PlanetIcon subjectId={m.subjectId} size={30} />
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                        {m.chapterTitle}
                      </p>
                      <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                        {m.scorePercent}% ({m.correctCount}/{m.totalCount})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRelaunchMission(m)}
                    className="min-h-[40px] px-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border border-slate-950 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Relancer</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {(historyTab === 'all' || historyTab === 'flashcards') &&
          state.flashcardHistory.length > 0 && (
            <div className="space-y-2">
              {state.flashcardHistory.slice(0, 15).map((sess) => (
                <div
                  key={sess.id}
                  className="p-3.5 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold truncate">
                      {sess.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sess.masteredCount}/{sess.cardsReviewed} maîtrisées
                    </p>
                  </div>
                  <span className="text-xs font-extrabold font-mono-num text-amber-600 dark:text-amber-300">
                    +{sess.pointsEarned} pts
                  </span>
                </div>
              ))}
            </div>
          )}
      </div>
    );
  }

  if (subView !== 'hub') {
    const label =
      subView === 'planning'
        ? 'Planning'
        : subView === 'friends'
        ? 'Amis'
        : 'Profil';
    return (
      <div className="space-y-3">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-3">
          <button
            type="button"
            onClick={() => onSelectSubView('hub')}
            className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-500" />
            <span>Mon espace · {label}</span>
          </button>
        </div>
        {children}
      </div>
    );
  }

  const spaceCards: {
    id: Exclude<SpaceSubView, 'hub'>;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'planning',
      title: 'Planning',
      subtitle: 'Séances du jour, semaine et préparation automatique de contrôles',
      badge: isGuest
        ? 'Compte requis'
        : `${state.plannerTasks.filter((t) => !t.done).length} à faire`,
      icon: isGuest ? (
        <Lock className="w-5 h-5 text-slate-950" />
      ) : (
        <Calendar className="w-5 h-5 text-slate-950" />
      ),
      accent: 'bg-amber-400',
    },
    {
      id: 'friends',
      title: 'Amis',
      subtitle: 'Défis privés, salons en direct et groupes de révision',
      badge: isGuest ? 'Compte requis' : `${state.friends.length} ami(s)`,
      icon: isGuest ? (
        <Lock className="w-5 h-5 text-white" />
      ) : (
        <Users className="w-5 h-5 text-white" />
      ),
      accent: 'bg-violet-600',
    },
    {
      id: 'profile',
      title: 'Profil',
      subtitle: 'Avatar, bannière, badges, statistiques et compte',
      badge: isGuest ? 'Aperçu' : `Niv. ${Math.floor(state.profile.xp / 250) + 1}`,
      icon: <User className="w-5 h-5 text-slate-950" />,
      accent: 'bg-emerald-400',
    },
    {
      id: 'settings',
      title: 'Paramètres',
      subtitle: 'Thème clair/sombre, clavier d’exercice, mode léger et confidentialité',
      badge: state.theme === 'dark' ? 'Sombre' : 'Clair',
      icon: <Settings className="w-5 h-5 text-white" />,
      accent: 'bg-indigo-600',
    },
    {
      id: 'history',
      title: 'Historique',
      subtitle: 'Tes quiz terminés, flashcards révisées et carnet d’erreurs',
      badge: `${state.missionHistory.length + state.flashcardHistory.length} entrées`,
      icon: <History className="w-5 h-5 text-slate-950" />,
      accent: 'bg-sky-300',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-5">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-amber-300">
          Organisation & Compte
        </p>
        <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white">
          Mon espace
        </h1>
      </div>

      <div className="space-y-3">
        {spaceCards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectSubView(card.id)}
            className="w-full min-h-[78px] p-4 rounded-3xl bg-white dark:bg-[#13153A] border-2 border-slate-950/15 dark:border-[#343982] hover:border-amber-400 text-left flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span
                className={`w-12 h-12 rounded-2xl border-2 border-slate-950 flex items-center justify-center shrink-0 ${card.accent}`}
              >
                {card.icon}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-extrabold text-slate-950 dark:text-white">
                    {card.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-[#1E2257] text-[11px] font-extrabold text-slate-700 dark:text-amber-300">
                    {card.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                  {card.subtitle}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
};
