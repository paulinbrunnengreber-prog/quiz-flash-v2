import React, { useState } from 'react';
import {
  ArrowRight,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Lightbulb,
  MessageSquare,
  Play,
  Rocket,
  Settings2,
  ShieldCheck,
  Star,
  Target,
  Users,
} from 'lucide-react';
import { AppState, DifficultyLevel, LunarChapter, SubjectId } from '../types';
import { getChapterById, getSubjectById, PLANET_SUBJECTS } from '../data/curriculum';
import { GRADE_LABELS, getSubjectStats } from '../utils/storage';
import { buildSmartRevisionSummary } from '../utils/smartRevision';
import { BrandLogoIcon, PlanetIcon } from './PlanetIcons';
import { InfoPageKind } from './InfoPagesModal';
import heroRocketImg from '../assets/images/hero_rocket_planet_1797104637308.jpg';

interface HomePageProps {
  state: AppState;
  onStartExpressMission: () => void;
  onStartSubjectMission: (subjectId: SubjectId, difficulty?: DifficultyLevel) => void;
  onLaunchWrongQuestionsQuiz: () => void;
  onOpenQuizTab: () => void;
  onOpenGalaxy: (subjectId?: SubjectId, openShop?: boolean) => void;
  onOpenChapter: (chapter: LunarChapter) => void;
  onOpenFlashcards: () => void;
  onOpenCoursesTab: (tab?: 'courses' | 'errors' | 'stats') => void;
  onOpenPlanning: () => void;
  onOpenFriends: () => void;
  onOpenCustomizeGalaxy: () => void;
  onOpenInfoPage: (page: InfoPageKind) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  state,
  onStartExpressMission,
  onStartSubjectMission,
  onLaunchWrongQuestionsQuiz,
  onOpenQuizTab,
  onOpenGalaxy,
  onOpenChapter,
  onOpenFlashcards,
  onOpenCoursesTab,
  onOpenPlanning,
  onOpenFriends,
  onOpenCustomizeGalaxy,
  onOpenInfoPage,
}) => {
  const [imgError, setImgError] = useState(false);
  const [showOverviewBanner, setShowOverviewBanner] = useState(false);

  const visiblePlanets = PLANET_SUBJECTS.filter((p) =>
    state.profile.enabledSubjects.includes(p.id)
  );

  const latestMission = state.missionHistory[0];
  const heroSubject = latestMission
    ? getSubjectById(latestMission.subjectId)
    : PLANET_SUBJECTS[0];
  const heroLastScore = latestMission ? latestMission.scorePercent : 0;

  const smartSummary = buildSmartRevisionSummary(state);

  const recentChapters = state.recentChapterIds
    .map((id) => getChapterById(id))
    .filter((c): c is LunarChapter => Boolean(c));

  const totalFlashcardsToReview =
    state.reviewFlashcardIds.length +
    state.customFlashcards.length +
    state.importedCourses.reduce((acc, c) => acc + c.generatedCards.length, 0);

  return (
    <div className="space-y-6 pb-8">
      {/* Level kicker + Hero Title + Action Row */}
      <section className="space-y-3.5">
        <button
          type="button"
          onClick={onOpenCustomizeGalaxy}
          className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-200 hover:text-amber-500 dark:hover:text-amber-300 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-[#1E2154] border border-indigo-200 dark:border-[#393E8A] text-[11px] font-bold uppercase tracking-wide font-mono-num">
            {GRADE_LABELS[state.profile.grade]}
          </span>
          <span className="text-slate-600 dark:text-slate-300">Mode explorateur · 100 % gratuit</span>
        </button>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
          Prêt pour une nouvelle découverte ?
        </h1>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onStartExpressMission}
            className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer whitespace-nowrap"
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>Mission express 5 min</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomizeGalaxy}
            className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#15173D] hover:bg-slate-50 dark:hover:bg-[#1D2052] text-slate-800 dark:text-slate-100 font-semibold text-sm border border-slate-300 dark:border-[#2E3375] cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-4 h-4 shrink-0 text-indigo-500 dark:text-indigo-300" />
            <span>Modifier ma galaxie</span>
          </button>

          <button
            type="button"
            onClick={() => setShowOverviewBanner((prev) => !prev)}
            className="px-3 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Aperçu accueil
          </button>
        </div>

        {showOverviewBanner && (
          <div className="rounded-xl p-4 bg-white dark:bg-[#131538] border border-slate-200 dark:border-[#2C316E] flex flex-wrap items-center justify-between gap-4 text-sm">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Missions terminées</p>
                <p className="text-lg font-bold font-mono-num text-slate-900 dark:text-white">
                  {state.missionHistory.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Expérience totale</p>
                <p className="text-lg font-bold font-mono-num text-amber-600 dark:text-amber-400">
                  {state.profile.xp} XP
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Série en cours</p>
                <p className="text-lg font-bold font-mono-num text-emerald-600 dark:text-emerald-400">
                  {state.profile.streakDays} jours
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenQuizTab}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              Accéder aux 200 077 QCM →
            </button>
          </div>
        )}
      </section>

      {/* Hero Mission Card — REPRENDRE TA MISSION */}
      <section className="rounded-2xl p-5 sm:p-6 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] shadow-sm dark:shadow-[0_12px_36px_rgba(6,8,28,0.6)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 flex-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Reprendre ta mission</span>
            </div>

            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-snug">
                Reprendre en {heroSubject.name}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Dernier score : <span className="font-mono-num font-bold">{heroLastScore}%</span> — relance une mission express
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onStartSubjectMission(heroSubject.id)}
                className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer whitespace-nowrap"
              >
                <Rocket className="w-4 h-4 shrink-0" />
                <span>Reprendre la mission</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenGalaxy(heroSubject.id)}
                className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EFE2BC] hover:bg-[#F5EBD0] text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4 shrink-0" />
                <span>Ouvrir la Galaxie</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center md:justify-end shrink-0">
            <div className="w-40 h-40 sm:w-44 sm:h-44 rounded-2xl bg-[#EFE2BC] border-2 border-slate-950 shadow-[0_4px_0_#09091a] overflow-hidden flex items-center justify-center">
              {!imgError ? (
                <img
                  src={heroRocketImg}
                  alt="Illustration fusée cosmique QuizFlash"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-4 text-center text-slate-900">
                  <Rocket className="w-12 h-12 text-violet-600 mb-2" />
                  <span className="text-xs font-bold">Mission Galaxie</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section: Tes planètes */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              Tes planètes
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Clique sur une matière pour plonger dans ses chapitres lunaires.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenGalaxy()}
            className="pop-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#15173D] hover:bg-slate-50 dark:hover:bg-[#1D2052] text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold border border-slate-300 dark:border-[#32377A] cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Tout explorer</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visiblePlanets.map((subject) => {
            const stats = getSubjectStats(state, subject.id);
            const hasMissions = stats.missionsCount > 0;
            const summaryLine = hasMissions
              ? `${stats.missionsCount} mission${stats.missionsCount > 1 ? 's' : ''} · ${stats.averagePercent}% moy.`
              : subject.subtitle;

            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => onOpenGalaxy(subject.id)}
                className="pop-card group w-full text-left rounded-2xl p-4 bg-white dark:bg-[#121436] hover:bg-slate-50 dark:hover:bg-[#181B48] border border-slate-200 dark:border-[#292E6B] hover:border-indigo-400 dark:hover:border-indigo-400/70 flex items-center gap-4 cursor-pointer"
              >
                <div className="shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <PlanetIcon subjectId={subject.id} size={46} />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {subject.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate font-mono-num">
                    {summaryLine}
                  </p>
                  <div className="flex items-center gap-1 pt-0.5" aria-label={`${stats.stars} étoiles sur 3`}>
                    {[1, 2, 3].map((starIdx) => (
                      <Star
                        key={starIdx}
                        className={`w-3.5 h-3.5 ${
                          starIdx <= stats.stars
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-indigo-500 dark:group-hover:text-amber-300 transition-colors shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Section: Chapitres consultés récemment */}
      <section className="rounded-2xl p-5 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Chapitres consultés récemment
          </h2>
          <button
            type="button"
            onClick={() => onOpenCoursesTab('courses')}
            className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-300 hover:text-amber-500 dark:hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Mes cours
          </button>
        </div>

        {recentChapters.length === 0 && state.importedCourses.length === 0 ? (
          <button
            type="button"
            onClick={() => onOpenGalaxy()}
            className="w-full text-left rounded-xl p-4 border border-dashed border-slate-300 dark:border-[#343980] bg-slate-50/70 dark:bg-[#0E102C]/70 hover:border-indigo-400 transition-colors cursor-pointer"
          >
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Explore une planète dans la Galaxie ou importe un cours pour retrouver tes chapitres récents ici.
            </p>
          </button>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {recentChapters.slice(0, 4).map((chapter) => {
              const subj = getSubjectById(chapter.subjectId);
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => onOpenChapter(chapter)}
                  className="text-left rounded-xl p-3.5 bg-slate-50 dark:bg-[#181B48] border border-slate-200 dark:border-[#2E3375] hover:border-indigo-400 flex items-center gap-3 cursor-pointer"
                >
                  <PlanetIcon subjectId={subj.id} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                      {subj.name}
                    </p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {chapter.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Section: Révision intelligente & notions à retravailler */}
      <section className="rounded-2xl p-5 bg-white dark:bg-[#121436] border-2 border-slate-950/15 dark:border-[#2E347A] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 border-2 border-slate-950 flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Révision intelligente
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Analyse automatique de tes quiz, erreurs et difficulté adaptée
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenFlashcards}
            className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-300 hover:text-amber-500 dark:hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap font-mono-num"
          >
            Flashcards ({totalFlashcardsToReview})
          </button>
        </div>

        {/* Primary Smart Recommendation */}
        <div className="rounded-2xl p-4 bg-[#FFF8E7] dark:bg-[#0E102C] border-2 border-slate-950 dark:border-amber-400/70 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Target className="w-3.5 h-3.5" />
                Recommandé pour toi · {smartSummary.recommendedDifficultyLabel}
              </span>
              <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                {smartSummary.primaryAction.title}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {smartSummary.primaryAction.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (smartSummary.primaryAction.kind === 'errors') {
                  onLaunchWrongQuestionsQuiz();
                } else {
                  onStartSubjectMission(
                    smartSummary.primaryAction.subjectId,
                    smartSummary.primaryAction.recommendedDifficulty
                  );
                }
              }}
              className="pop-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {smartSummary.primaryAction.kind === 'errors'
                  ? 'Réviser mes erreurs'
                  : 'Lancer la révision ciblée'}
              </span>
            </button>
          </div>

          <div className="rounded-xl p-3 bg-white/85 dark:bg-[#151845] border border-slate-950/15 dark:border-[#2C3174] flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-extrabold text-slate-950 dark:text-amber-200">
                Notion à consolider :{' '}
              </span>
              {smartSummary.primaryAction.conceptExplanation}
            </div>
          </div>
        </div>

        {/* Strengths vs Weaknesses Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl p-3.5 bg-emerald-50/80 dark:bg-emerald-950/25 border border-emerald-300/70 dark:border-emerald-700/50 space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Tes points forts
            </p>
            {smartSummary.strengths.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {smartSummary.strengths.map((s) => (
                  <button
                    key={s.subjectId}
                    type="button"
                    onClick={() => onStartSubjectMission(s.subjectId, s.recommendedDifficulty)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#0E102C] border border-emerald-400/50 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                  >
                    <span>{s.subjectLabel}</span>
                    <span className="font-mono-num text-emerald-600 dark:text-emerald-300">
                      {s.avgScore}%
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Termine 1 ou 2 quiz à plus de 75 % pour révéler tes points forts.
              </p>
            )}
          </div>

          <div className="rounded-xl p-3.5 bg-amber-50/80 dark:bg-[#191B45] border border-amber-300/70 dark:border-[#343982] space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              Chapitres à retravailler
            </p>
            {smartSummary.weakestChapters.length > 0 ? (
              <div className="space-y-1.5">
                {smartSummary.weakestChapters.slice(0, 2).map((ch) => (
                  <button
                    key={`${ch.subjectId}-${ch.chapterTitle}`}
                    type="button"
                    onClick={() => onStartSubjectMission(ch.subjectId, ch.recommendedDifficulty)}
                    className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#0E102C] border border-slate-200 dark:border-[#2C3174] hover:border-amber-400 text-xs cursor-pointer"
                  >
                    <span className="font-bold text-slate-900 dark:text-white truncate">
                      {ch.subjectLabel} · {ch.chapterTitle}
                    </span>
                    <span className="font-mono-num font-bold text-rose-600 dark:text-rose-300 shrink-0">
                      {ch.unresolvedErrors > 0
                        ? `${ch.unresolvedErrors} err.`
                        : `${ch.avgScore}%`}
                    </span>
                  </button>
                ))}
              </div>
            ) : smartSummary.weaknesses.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {smartSummary.weaknesses.map((w) => (
                  <button
                    key={w.subjectId}
                    type="button"
                    onClick={() => onStartSubjectMission(w.subjectId, w.recommendedDifficulty)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#0E102C] border border-rose-400/50 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
                  >
                    <span>{w.subjectLabel}</span>
                    <span className="font-mono-num text-rose-600 dark:text-rose-300">
                      {w.avgScore ?? 0}%
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Aucun chapitre fragile détecté pour le moment. Continue comme ça !
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenPlanning}
            className="pop-btn inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-[#191C4A] hover:bg-slate-200 dark:hover:bg-[#222660] text-slate-800 dark:text-slate-100 text-sm font-semibold border border-slate-300 dark:border-[#32377A] cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-indigo-500 dark:text-indigo-300 shrink-0" />
            <span>Planning</span>
          </button>

          <button
            type="button"
            onClick={onOpenFriends}
            className="pop-btn inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-[#191C4A] hover:bg-slate-200 dark:hover:bg-[#222660] text-slate-800 dark:text-slate-100 text-sm font-semibold border border-slate-300 dark:border-[#32377A] cursor-pointer"
          >
            <Users className="w-4 h-4 text-amber-500 dark:text-amber-300 shrink-0" />
            <span>Défis amis</span>
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-4 pb-2 text-center space-y-2 border-t border-slate-200 dark:border-[#1E2252]">
        <div className="inline-flex items-center gap-2 justify-center">
          <BrandLogoIcon size={24} />
          <span className="font-display font-bold text-slate-900 dark:text-white text-sm">
            QuizFlash
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Un univers à apprendre.
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => onOpenInfoPage('feedback')}
            className="inline-flex items-center gap-1 hover:text-amber-500 dark:hover:text-amber-300 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
            <span>Avis et bugs</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenInfoPage('privacy')}
            className="inline-flex items-center gap-1 hover:text-indigo-500 dark:hover:text-indigo-300 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>Données protégées</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenInfoPage('faq')}
            className="hover:text-amber-500 dark:hover:text-amber-300 cursor-pointer"
          >
            À propos & FAQ
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenInfoPage('legal')}
            className="hover:text-amber-500 dark:hover:text-amber-300 cursor-pointer"
          >
            Mentions & CGU
          </button>
        </div>
      </footer>
    </div>
  );
};
