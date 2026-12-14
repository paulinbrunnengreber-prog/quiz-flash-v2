import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  Play,
  RefreshCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  AppState,
  DifficultyLevel,
  GradeLevel,
  OfflinePackRecord,
  QuizQuestion,
  SubjectId,
} from '../types';
import {
  ALL_GRADES,
  GRADE_LABELS,
  GUEST_MAX_DEMO_QUESTIONS,
} from '../utils/storage';
import {
  BankCatalog,
  loadBankCatalog,
  loadBankShard,
  mapBankSlugToSubjectId,
  queryBankQuestions,
  recordUsedQuizQuestions,
  resetBankCacheForRetry,
  resolveBankUrl,
  SUBJECT_ID_TO_BANK_SLUG,
} from '../utils/questionBank';
import {
  formatDifficultyLabel,
  recommendDifficultyFromScores,
} from '../utils/smartRevision';
import { PlanetIcon } from './PlanetIcons';
import { GalaxySelect } from './GalaxySelect';
import { GuestNoticeCard } from './GuestNoticeCard';
import { ActiveQuizConfig } from './QuizSessionModal';

interface QuizPageProps {
  state: AppState;
  isGuest?: boolean;
  initialSubjectId?: SubjectId;
  onLaunchQuiz: (config: ActiveQuizConfig) => void;
  onLaunchWrongQuestionsQuiz: () => void;
  onSaveOfflinePack?: (pack: OfflinePackRecord) => void;
  onOpenConnectPrompt?: () => void;
}

const CORE_SLUGS = [
  'mathematiques',
  'francais',
  'histoire-geographie',
  'svt',
  'anglais',
  'physique-chimie',
  'enseignement-scientifique',
  'technologie',
  'ses',
  'nsi',
  'philosophie',
  'espagnol',
];

export const QuizPage: React.FC<QuizPageProps> = ({
  state,
  isGuest = false,
  initialSubjectId,
  onLaunchQuiz,
  onLaunchWrongQuestionsQuiz,
  onSaveOfflinePack,
  onOpenConnectPrompt,
}) => {
  const [catalog, setCatalog] = useState<BankCatalog | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterWarning, setFilterWarning] = useState<string | null>(null);

  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(
    state.profile.grade
  );
  const [selectedSubjectSlug, setSelectedSubjectSlug] = useState<string>(
    initialSubjectId
      ? SUBJECT_ID_TO_BANK_SLUG[initialSubjectId]
      : 'mathematiques'
  );
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyLevel>('all');
  const [questionCount, setQuestionCount] = useState<number>(
    isGuest ? GUEST_MAX_DEMO_QUESTIONS : 10
  );
  const [launching, setLaunching] = useState(false);
  const [downloadingPack, setDownloadingPack] = useState(false);
  const [packMsg, setPackMsg] = useState<string | null>(null);

  const fetchCatalog = useCallback(async (force = false) => {
    setLoadingCatalog(true);
    setLoadError(null);
    if (force) {
      resetBankCacheForRetry();
    }
    try {
      const cat = await loadBankCatalog(force);
      setCatalog(cat);
    } catch (err) {
      setCatalog(null);
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Impossible de charger le catalogue des questions.'
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void fetchCatalog(false);
  }, [fetchCatalog]);

  useEffect(() => {
    if (isGuest && questionCount > GUEST_MAX_DEMO_QUESTIONS) {
      setQuestionCount(GUEST_MAX_DEMO_QUESTIONS);
    }
  }, [isGuest, questionCount]);

  const availableSubjectsForGrade = useMemo(() => {
    if (!catalog) return [];
    const list = Object.values(catalog.subjects).filter((s) =>
      Boolean(s.grades[selectedGrade])
    );
    return list.sort((a, b) => {
      const idxA = CORE_SLUGS.indexOf(a.id);
      const idxB = CORE_SLUGS.indexOf(b.id);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.label.localeCompare(b.label, 'fr');
    });
  }, [catalog, selectedGrade]);

  useEffect(() => {
    if (availableSubjectsForGrade.length === 0) return;
    const stillValid = availableSubjectsForGrade.some(
      (s) => s.id === selectedSubjectSlug
    );
    if (!stillValid) {
      setSelectedSubjectSlug(availableSubjectsForGrade[0].id);
      setSelectedChapter('all');
    }
  }, [availableSubjectsForGrade, selectedSubjectSlug]);

  const currentSubjectMeta = catalog?.subjects[selectedSubjectSlug];
  const currentGradeMeta = currentSubjectMeta?.grades[selectedGrade];
  const chaptersForSelection = currentGradeMeta?.chapters ?? [];

  const availableCountForCurrentSelection = useMemo(() => {
    if (!currentGradeMeta) return 0;
    if (selectedChapter === 'all') return currentGradeMeta.count;
    const ch = chaptersForSelection.find((c) => c.name === selectedChapter);
    return ch?.count ?? currentGradeMeta.count;
  }, [currentGradeMeta, selectedChapter, chaptersForSelection]);

  const effectiveQuestionCount = isGuest
    ? Math.min(GUEST_MAX_DEMO_QUESTIONS, questionCount)
    : questionCount;

  const handleStartConfiguredQuiz = async () => {
    if (!catalog) {
      await fetchCatalog(true);
      return;
    }
    setLaunching(true);
    setFilterWarning(null);
    try {
      const questions: QuizQuestion[] = await queryBankQuestions({
        grade: selectedGrade,
        subjectSlug: selectedSubjectSlug,
        chapter: selectedChapter,
        difficulty: selectedDifficulty,
        count: effectiveQuestionCount,
      });

      if (questions.length === 0) {
        setFilterWarning(
          'Aucune question disponible pour ce chapitre précis. Sélectionne « Tous les chapitres » ou une autre matière.'
        );
        return;
      }

      recordUsedQuizQuestions(questions.map((q) => q.id));

      const mappedSubjectId = mapBankSlugToSubjectId(selectedSubjectSlug);
      const subjectName = currentSubjectMeta?.label ?? selectedSubjectSlug;

      onLaunchQuiz({
        title:
          selectedChapter === 'all'
            ? `${subjectName} (${GRADE_LABELS[selectedGrade]})`
            : selectedChapter,
        subjectId: mappedSubjectId,
        subjectSlug: selectedSubjectSlug,
        grade: selectedGrade,
        difficulty: selectedDifficulty,
        questionCount: questions.length,
        chapterId: selectedChapter === 'all' ? 'express' : selectedChapter,
        questions,
        durationSeconds: Math.max(150, questions.length * 45),
      });
    } catch (err) {
      setFilterWarning(
        err instanceof Error
          ? err.message
          : 'Erreur lors du chargement des questions. Réessaie.'
      );
    } finally {
      setLaunching(false);
    }
  };

  const handleDownloadOfflinePack = async () => {
    if (!currentGradeMeta || downloadingPack) return;
    setDownloadingPack(true);
    setPackMsg(null);
    try {
      const catalogUrl = resolveBankUrl('catalog.json');
      const shardUrl = resolveBankUrl(currentGradeMeta.shard);

      if (typeof caches !== 'undefined') {
        const cache = await caches.open('quizflash-bank-shards-v2');
        await Promise.all(
          [catalogUrl, shardUrl].map(async (u) => {
            const res = await fetch(u);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            await cache.put(u, res.clone());
          })
        );
      } else {
        await loadBankShard(currentGradeMeta.shard);
      }

      const packId = `${selectedGrade}__${selectedSubjectSlug}`;
      onSaveOfflinePack?.({
        id: packId,
        grade: selectedGrade,
        subjectSlug: selectedSubjectSlug,
        subjectName: currentSubjectMeta?.label ?? selectedSubjectSlug,
        questionCount: currentGradeMeta.count,
        downloadedAt: new Date().toISOString(),
      });
      setPackMsg(
        `Lot ${currentSubjectMeta?.label ?? selectedSubjectSlug} (${GRADE_LABELS[selectedGrade]}) prêt hors ligne !`
      );
    } catch {
      setPackMsg('Impossible de télécharger ce lot hors ligne pour le moment.');
    } finally {
      setDownloadingPack(false);
    }
  };

  const unresolvedErrorsCount = state.wrongQuestions.filter(
    (w) => !w.resolved
  ).length;
  const mappedActiveSubjectId = mapBankSlugToSubjectId(selectedSubjectSlug);
  const subjectMissions = state.missionHistory.filter(
    (m) => m.subjectId === mappedActiveSubjectId
  );
  const subjectAvg =
    subjectMissions.length > 0
      ? Math.round(
          subjectMissions.reduce((a, b) => a + b.scorePercent, 0) /
            subjectMissions.length
        )
      : null;
  const recommendedDiff = recommendDifficultyFromScores(
    subjectAvg,
    state.wrongQuestions.filter(
      (w) => !w.resolved && w.subjectId === mappedActiveSubjectId
    ).length,
    state.adaptiveDifficultyBySubject?.[mappedActiveSubjectId]
  );
  const isPackDownloaded = state.offlinePacks.some(
    (p) => p.id === `${selectedGrade}__${selectedSubjectSlug}`
  );

  return (
    <div className="space-y-5 pb-8">
      {/* Focused Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Programmes officiels · 6e à Terminale
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            Quiz d’entraînement
          </h1>
        </div>

        {catalog && (
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs font-mono-num text-slate-700 dark:text-slate-200 self-start sm:self-auto">
            <Database className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>
              <strong>{catalog.stats.distinctIds.toLocaleString('fr-FR')}</strong> QCM ·{' '}
              {Object.keys(catalog.subjects).length} matières
            </span>
          </div>
        )}
      </div>

      {/* Guest Info Banner (non-blocking) */}
      {isGuest && (
        <GuestNoticeCard
          compact
          title="Quiz découverte limité à 5 questions"
          description="Connecte-toi gratuitement pour débloquer les séries de 10 à 20 questions, sauvegarder tes scores et suivre ta progression."
          onConnect={() => onOpenConnectPrompt?.()}
        />
      )}

      {/* Critical Bank Loading / Error Recovery State */}
      {loadingCatalog && !catalog && (
        <div className="rounded-2xl p-6 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-amber-500 animate-spin shrink-0" />
          <div>
            <p className="text-sm font-extrabold text-slate-950 dark:text-white">
              Chargement du catalogue des questions...
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Préparation des matières et chapitres pour {GRADE_LABELS[selectedGrade]}.
            </p>
          </div>
        </div>
      )}

      {loadError && !catalog && (
        <div
          data-testid="bank-load-error"
          className="rounded-2xl p-5 bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-400 space-y-3"
        >
          <div className="flex items-start gap-2.5 text-rose-900 dark:text-rose-100">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-extrabold">
                Impossible de charger le catalogue des questions
              </p>
              <p className="text-xs text-rose-800 dark:text-rose-200">
                {loadError}. Vérifie ta connexion puis appuie sur Réessayer.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void fetchCatalog(true)}
            className="pop-btn min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs border-2 border-slate-950 shadow-[0_3px_0_#09091a] inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Réessayer</span>
          </button>
        </div>
      )}

      {/* Unresolved Errors Quick Action */}
      {unresolvedErrorsCount > 0 && !isGuest && (
        <div className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {unresolvedErrorsCount} erreur{unresolvedErrorsCount > 1 ? 's' : ''} à retravailler
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Rejoue tes questions ratées avec leurs explications.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLaunchWrongQuestionsQuiz}
            className="pop-btn min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer whitespace-nowrap"
          >
            Réviser mes erreurs
          </button>
        </div>
      )}

      {/* Main Configurator (only functional when catalog loaded) */}
      {catalog && (
        <section className="rounded-2xl p-4 sm:p-6 bg-white dark:bg-[#13153A] border-2 border-slate-950/15 dark:border-[#343982] space-y-5">
          {filterWarning && (
            <div className="rounded-xl p-3 bg-amber-50 dark:bg-amber-950/35 border border-amber-400 text-xs font-bold text-amber-900 dark:text-amber-200">
              {filterWarning}
            </div>
          )}

          {/* Step 1 & 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <GalaxySelect
              label="1. Niveau scolaire"
              value={selectedGrade}
              onChange={(val) => {
                setSelectedGrade(val as GradeLevel);
                setSelectedChapter('all');
                setFilterWarning(null);
              }}
              searchable={false}
              options={ALL_GRADES.map((g) => ({
                value: g,
                label: `Niveau ${GRADE_LABELS[g]}`,
                subtitle: 'Programme 2026-2027',
                count: catalog.gradeTotals[g],
                countLabel: 'QCM',
              }))}
            />

            <GalaxySelect
              label={`2. Matière (${availableSubjectsForGrade.length} en ${GRADE_LABELS[selectedGrade]})`}
              value={selectedSubjectSlug}
              onChange={(val) => {
                setSelectedSubjectSlug(val);
                setSelectedChapter('all');
                setFilterWarning(null);
              }}
              searchPlaceholder="Rechercher une matière..."
              options={availableSubjectsForGrade.map((subj) => ({
                value: subj.id,
                label: subj.label,
                subjectSlug: subj.id,
                count: subj.grades[selectedGrade]?.count ?? 0,
                countLabel: 'QCM',
              }))}
            />
          </div>

          {/* Step 3: Chapter */}
          <GalaxySelect
            label={`3. Chapitre (${chaptersForSelection.length} disponible${chaptersForSelection.length > 1 ? 's' : ''})`}
            value={selectedChapter}
            onChange={(val) => {
              setSelectedChapter(val);
              setFilterWarning(null);
            }}
            searchPlaceholder="Rechercher un chapitre..."
            options={[
              {
                value: 'all',
                label: 'Tous les chapitres mélangés',
                subtitle: currentSubjectMeta?.label ?? selectedSubjectSlug,
                group: 'Mode complet',
                count: currentGradeMeta?.count ?? 0,
                countLabel: 'QCM',
              },
              ...chaptersForSelection.map((ch) => ({
                value: ch.name,
                label: ch.name,
                group: 'Chapitres du programme',
                subjectSlug: selectedSubjectSlug,
                count: ch.count,
                countLabel: 'QCM',
              })),
            ]}
          />

          {/* Step 4 & 5: Difficulty & Question Count */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <GalaxySelect
              label="4. Difficulté"
              value={selectedDifficulty}
              onChange={(val) => setSelectedDifficulty(val as DifficultyLevel)}
              searchable={false}
              options={[
                { value: 'all', label: 'Mix progressif', subtitle: 'Toutes difficultés' },
                { value: 'facile', label: 'Facile', subtitle: 'Bases essentielles' },
                { value: 'moyen', label: 'Moyen', subtitle: 'Niveau contrôle / examen' },
                { value: 'difficile', label: 'Difficile', subtitle: 'Approfondissement' },
              ]}
            />

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                5. Nombre de questions
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[5, 10, 15, 20].map((qty) => {
                  const lockedByGuest = isGuest && qty > GUEST_MAX_DEMO_QUESTIONS;
                  const active = effectiveQuestionCount === qty;
                  return (
                    <button
                      key={qty}
                      type="button"
                      disabled={lockedByGuest}
                      onClick={() => setQuestionCount(qty)}
                      className={`min-h-[44px] px-2 rounded-xl text-xs font-bold font-mono-num ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer'
                          : lockedByGuest
                            ? 'bg-slate-100 dark:bg-[#101232] text-slate-400 border border-slate-200 dark:border-[#24285B] opacity-55 cursor-not-allowed'
                            : 'bg-slate-100 dark:bg-[#181B48] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#2F3478] cursor-pointer'
                      }`}
                    >
                      {qty} Q{lockedByGuest ? ' 🔒' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {availableCountForCurrentSelection > 0 &&
            availableCountForCurrentSelection < effectiveQuestionCount && (
              <p className="text-xs font-semibold text-indigo-700 dark:text-amber-300">
                Ce chapitre contient {availableCountForCurrentSelection} question
                {availableCountForCurrentSelection > 1 ? 's' : ''} unique
                {availableCountForCurrentSelection > 1 ? 's' : ''} sans répétition.
              </p>
            )}

          {/* Primary CTA */}
          <button
            type="button"
            disabled={launching || availableSubjectsForGrade.length === 0}
            onClick={() => void handleStartConfiguredQuiz()}
            className="pop-btn w-full min-h-[50px] px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-base border-2 border-slate-950 shadow-[0_4px_0_#09091a] inline-flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {launching ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Play className="w-5 h-5 fill-current" />
            )}
            <span>
              {launching
                ? 'Chargement des questions...'
                : `Démarrer le quiz (${Math.min(
                    effectiveQuestionCount,
                    Math.max(1, availableCountForCurrentSelection)
                  )} Q)`}
            </span>
          </button>

          {/* Compact Helper Strip: Recommended Difficulty + Offline */}
          <div className="rounded-xl p-3.5 bg-[#FFF8E7] dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs">
              <Brain className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-200">
                Conseillé :{' '}
                <strong className="text-slate-950 dark:text-amber-300">
                  {formatDifficultyLabel(recommendedDiff)}
                </strong>
              </span>
              {selectedDifficulty !== recommendedDiff && (
                <button
                  type="button"
                  onClick={() => setSelectedDifficulty(recommendedDiff)}
                  className="underline font-bold text-indigo-700 dark:text-amber-300 cursor-pointer ml-1"
                >
                  Appliquer
                </button>
              )}
            </div>

            {!isGuest && (
              <button
                type="button"
                disabled={!currentGradeMeta || downloadingPack}
                onClick={() => void handleDownloadOfflinePack()}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  isPackDownloaded
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-400/60'
                    : 'bg-white dark:bg-[#151845] text-slate-800 dark:text-slate-200 border-slate-300 dark:border-[#343982]'
                }`}
              >
                {downloadingPack ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {isPackDownloaded ? 'Dispo hors ligne ✓' : 'Télécharger hors ligne'}
                </span>
              </button>
            )}
          </div>

          {packMsg && (
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {packMsg}
            </p>
          )}
        </section>
      )}

      {/* Quick Subject Shortcuts */}
      {availableSubjectsForGrade.length > 0 && (
        <section className="space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Accès rapide ({GRADE_LABELS[selectedGrade]})
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {availableSubjectsForGrade.slice(0, 6).map((subj) => {
              const active = selectedSubjectSlug === subj.id;
              const mappedId = mapBankSlugToSubjectId(subj.id);
              const gradeCount = subj.grades[selectedGrade]?.count ?? 0;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => {
                    setSelectedSubjectSlug(subj.id);
                    setSelectedChapter('all');
                    setFilterWarning(null);
                  }}
                  className={`min-h-[56px] p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-indigo-50 dark:bg-[#1D215B] border-amber-400 ring-2 ring-amber-400/35'
                      : 'bg-white dark:bg-[#121436] border-slate-200 dark:border-[#292E6B] hover:border-indigo-400'
                  }`}
                >
                  <PlanetIcon subjectId={mappedId} size={30} />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {subj.label}
                    </p>
                    <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                      {gradeCount.toLocaleString('fr-FR')} QCM
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact Preset Strip */}
      {catalog && !isGuest && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSelectedDifficulty('facile');
              setQuestionCount(5);
            }}
            className="min-h-[48px] text-left rounded-xl px-4 py-3 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 cursor-pointer flex items-center justify-between gap-2"
          >
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> Échauffement rapide
            </span>
            <span className="text-xs font-mono-num font-bold text-slate-700 dark:text-slate-300">
              5 Q faciles
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedDifficulty('moyen');
              setQuestionCount(10);
            }}
            className="min-h-[48px] text-left rounded-xl px-4 py-3 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 cursor-pointer flex items-center justify-between gap-2"
          >
            <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5">
              <Shuffle className="w-4 h-4" /> Mode contrôle
            </span>
            <span className="text-xs font-mono-num font-bold text-slate-700 dark:text-slate-300">
              10 Q niveau moyen
            </span>
          </button>
        </div>
      )}

      {!loadingCatalog && catalog && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>
            Aucune répétition dans la même série · Explications après chaque question.
          </span>
        </p>
      )}
    </div>
  );
};
