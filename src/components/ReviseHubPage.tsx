import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  Brain,
  ChevronRight,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import { AppState, ReviseSubView } from '../types';
import { GRADE_LABELS } from '../utils/storage';
import { countDueCards } from '../utils/spacedRepetition';

interface ReviseHubPageProps {
  state: AppState;
  isGuest: boolean;
  subView: ReviseSubView;
  onSelectSubView: (view: ReviseSubView) => void;
  children?: React.ReactNode;
}

export const ReviseHubPage: React.FC<ReviseHubPageProps> = ({
  state,
  isGuest,
  subView,
  onSelectSubView,
  children,
}) => {
  if (subView !== 'hub') {
    const label =
      subView === 'quiz'
        ? 'Quiz'
        : subView === 'flashcards'
        ? 'Flashcards'
        : 'Mes cours';
    return (
      <div className="space-y-3">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-3">
          <button
            type="button"
            onClick={() => onSelectSubView('hub')}
            className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-500" />
            <span>Réviser · {label}</span>
          </button>
        </div>
        {children}
      </div>
    );
  }

  const dueCount = countDueCards(
    state.customFlashcards.map((c) => c.id),
    state.srsCards,
    state.reviewFlashcardIds
  ).dueToday;

  const cards: {
    id: Exclude<ReviseSubView, 'hub'>;
    title: string;
    subtitle: string;
    badge: string;
    icon: React.ReactNode;
    accent: string;
    locked?: boolean;
  }[] = [
    {
      id: 'quiz',
      title: 'Quiz',
      subtitle: `Banque officielle ${GRADE_LABELS[state.profile.grade]} et modes d’entraînement`,
      badge: isGuest ? '5 QCM démo' : '200 000+ QCM',
      icon: <Brain className="w-6 h-6 text-slate-950" />,
      accent: 'bg-amber-400',
    },
    {
      id: 'flashcards',
      title: 'Flashcards',
      subtitle: 'Notions du programme, répétition espacée et réponse écrite',
      badge: isGuest
        ? '4 cartes démo'
        : dueCount > 0
        ? `${dueCount} à revoir`
        : 'À jour',
      icon: <Layers className="w-6 h-6 text-white" />,
      accent: 'bg-violet-600',
    },
    {
      id: 'courses',
      title: 'Mes cours',
      subtitle: 'Importe tes cours PDF, Word ou photos et révise tes erreurs',
      badge: isGuest
        ? 'Compte requis'
        : `${state.importedCourses.length} cours`,
      icon: isGuest ? (
        <Lock className="w-6 h-6 text-slate-950" />
      ) : (
        <BookOpen className="w-6 h-6 text-slate-950" />
      ),
      accent: 'bg-emerald-400',
      locked: isGuest,
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-5">
      <div className="space-y-1">
        <p className="text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-amber-300 inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Espace Révision · {GRADE_LABELS[state.profile.grade]}</span>
        </p>
        <h1 className="text-2xl font-extrabold text-slate-950 dark:text-white">
          Que veux-tu réviser ?
        </h1>
      </div>

      <div className="space-y-3">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onSelectSubView(card.id)}
            className="w-full min-h-[84px] p-4 sm:p-5 rounded-3xl bg-white dark:bg-[#13153A] border-2 border-slate-950/15 dark:border-[#343982] hover:border-amber-400 text-left flex items-center justify-between gap-4 cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <span
                className={`w-13 h-13 rounded-2xl border-2 border-slate-950 flex items-center justify-center shrink-0 ${card.accent}`}
              >
                {card.icon}
              </span>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white">
                    {card.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-[#1E2257] text-[11px] font-extrabold text-slate-700 dark:text-amber-300">
                    {card.badge}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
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
