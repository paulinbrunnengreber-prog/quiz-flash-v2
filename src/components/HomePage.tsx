import React from 'react';
import {
  ArrowRight,
  Calendar,
  Flame,
  HelpCircle,
  Layers,
  Lock,
  MessageSquare,
  Play,
  Shield,
  Sparkles,
  Stars,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  AppState,
  LunarChapter,
  ReviseSubView,
  SpaceSubView,
  SubjectId,
} from '../types';
import { getChapterById, PLANET_SUBJECTS } from '../data/curriculum';
import { GRADE_LABELS } from '../utils/storage';
import { countDueCards } from '../utils/spacedRepetition';
import { isTaskForThisWeek, isTaskForToday } from '../utils/planningGenerator';
import { PlanetIcon } from './PlanetIcons';
import { InfoPageKind } from './InfoPagesModal';

interface HomePageProps {
  state: AppState;
  isGuest?: boolean;
  onOpenConnectPrompt?: () => void;
  onOpenRevise: (subView?: ReviseSubView) => void;
  onOpenGalaxy: (subjectId?: SubjectId) => void;
  onOpenSpace: (subView?: SpaceSubView) => void;
  onOpenChapter: (chapter: LunarChapter) => void;
  onQuickQuiz: (subjectId?: SubjectId) => void;
  onOpenInfoPage: (page: InfoPageKind) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  state,
  isGuest = false,
  onOpenConnectPrompt,
  onOpenRevise,
  onOpenGalaxy,
  onOpenSpace,
  onOpenChapter,
  onQuickQuiz,
  onOpenInfoPage,
}) => {
  const recentChapters = state.recentChapterIds
    .map((id) => getChapterById(id))
    .filter((c): c is LunarChapter => Boolean(c));

  const fallbackChapters = PLANET_SUBJECTS.slice(0, 3)
    .map((p) => p.chapters[0])
    .filter(Boolean);

  const displayedChapters =
    recentChapters.length > 0
      ? recentChapters.slice(0, 3)
      : fallbackChapters.slice(0, 3);

  const nextTask =
    state.plannerTasks.find((t) => !t.done && isTaskForToday(t)) ??
    state.plannerTasks.find((t) => !t.done && isTaskForThisWeek(t));

  const dueCustomCount = countDueCards(
    state.customFlashcards.map((c) => c.id),
    state.srsCards,
    state.reviewFlashcardIds
  ).dueToday;

  const exploredPlanets = new Set(
    state.missionHistory.map((m) => m.subjectId)
  ).size;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 space-y-5">
      {/* Minimalist Hero */}
      <section className="rounded-3xl p-5 sm:p-7 bg-gradient-to-br from-[#19164D] via-[#13153A] to-[#0B0D24] text-white border-2 border-slate-950 dark:border-[#3A4096] shadow-lg space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-xs font-extrabold text-amber-300">
            Programme {GRADE_LABELS[state.profile.grade]}
          </span>

          {isGuest ? (
            <button
              type="button"
              onClick={onOpenConnectPrompt}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-amber-400/20 border border-amber-400/50 text-xs font-extrabold text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Mode invité · Se connecter</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
              <Flame className="w-4 h-4" />
              <span>{state.profile.streakDays} j de série</span>
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {isGuest
              ? 'Prêt à réviser sur QuizFlash ?'
              : `Bonjour ${state.profile.name} !`}
          </h1>
          <p className="text-sm text-indigo-100 max-w-xl">
            Quiz par niveau de la 6e à la Terminale, flashcards intelligentes et galaxie interactive 100 % gratuits.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => onOpenRevise('hub')}
            className="pop-btn min-h-[48px] px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm sm:text-base border-2 border-slate-950 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            <span>Commencer à réviser</span>
          </button>

          <button
            type="button"
            onClick={() => onQuickQuiz()}
            className="min-h-[48px] px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/20 text-white font-extrabold text-sm border border-white/25 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Zap className="w-4 h-4 text-amber-300" />
            <span>{isGuest ? 'Quiz démo (5 Q)' : 'Quiz express 5 Q'}</span>
          </button>
        </div>
      </section>

      {/* Next Revision Card */}
      <section className="rounded-3xl p-4 sm:p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-amber-400/20 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </span>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-violet-600 dark:text-amber-300">
              Prochaine révision
            </p>
            {nextTask ? (
              <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                {nextTask.title} · {nextTask.durationMin} min
              </p>
            ) : dueCustomCount > 0 && !isGuest ? (
              <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                {dueCustomCount} flashcard(s) à revoir aujourd’hui
              </p>
            ) : (
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Choisis un quiz ou une notion de {GRADE_LABELS[state.profile.grade]} pour démarrer.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            nextTask
              ? onOpenSpace('planning')
              : dueCustomCount > 0 && !isGuest
              ? onOpenRevise('flashcards')
              : onOpenRevise('quiz')
          }
          className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-[#1B1F4E] text-slate-900 dark:text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <span>{nextTask ? 'Voir mon planning' : 'Lancer'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Recent / Starter Chapters */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
            {recentChapters.length > 0
              ? 'Chapitres récents'
              : 'Chapitres à explorer'}
          </h2>
          <button
            type="button"
            onClick={() => onOpenRevise('quiz')}
            className="text-xs font-extrabold text-violet-600 dark:text-amber-300 cursor-pointer"
          >
            Voir le catalogue
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {displayedChapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => onOpenChapter(ch)}
              className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] hover:border-amber-400 text-left space-y-2 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <PlanetIcon subjectId={ch.subjectId} size={24} />
                <span className="text-[11px] font-bold text-indigo-600 dark:text-amber-300">
                  {ch.orbitTag}
                </span>
              </div>
              <p className="text-sm font-extrabold text-slate-950 dark:text-white line-clamp-2">
                {ch.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <Play className="w-3 h-3" />
                <span>{ch.durationMin} min</span>
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Compact Galaxy Preview + School Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onOpenGalaxy()}
          className="p-5 rounded-3xl bg-gradient-to-br from-[#151845] to-[#0D0F2B] text-white border-2 border-slate-950 dark:border-[#3A4096] text-left flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wide text-amber-300 inline-flex items-center gap-1.5">
              <Stars className="w-4 h-4" />
              <span>Ma Galaxie</span>
            </p>
            <p className="text-base font-extrabold">
              {exploredPlanets} / {PLANET_SUBJECTS.length} planètes explorées
            </p>
            <p className="text-xs text-indigo-200">
              Ouvrir le système solaire et tes missions
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-amber-300 shrink-0" />
        </button>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] grid grid-cols-3 gap-2 text-center items-center">
          <div>
            <Trophy className="w-4 h-4 text-amber-500 mx-auto mb-1" />
            <p className="text-lg font-extrabold font-mono-num text-slate-950 dark:text-white">
              {state.missionHistory.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Quiz
            </p>
          </div>
          <div>
            <Layers className="w-4 h-4 text-violet-500 mx-auto mb-1" />
            <p className="text-lg font-extrabold font-mono-num text-slate-950 dark:text-white">
              {state.masteredFlashcardIds.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Cartes
            </p>
          </div>
          <div>
            <Sparkles className="w-4 h-4 text-emerald-500 mx-auto mb-1" />
            <p className="text-lg font-extrabold font-mono-num text-slate-950 dark:text-white">
              {state.profile.xp}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              XP
            </p>
          </div>
        </div>
      </div>

      {/* Simple Info Footer */}
      <footer className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <button
          type="button"
          onClick={() => onOpenInfoPage('feedback')}
          className="min-h-[40px] px-2.5 inline-flex items-center gap-1 hover:text-amber-500 cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Avis & bugs</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenInfoPage('faq')}
          className="min-h-[40px] px-2.5 inline-flex items-center gap-1 hover:text-amber-500 cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>FAQ</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenInfoPage('privacy')}
          className="min-h-[40px] px-2.5 inline-flex items-center gap-1 hover:text-amber-500 cursor-pointer"
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Confidentialité</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenInfoPage('legal')}
          className="min-h-[40px] px-2.5 hover:text-amber-500 cursor-pointer"
        >
          CGU & Contact
        </button>
      </footer>
    </div>
  );
};
