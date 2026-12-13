import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Brain,
  CheckCircle2,
  Database,
  Download,
  Filter,
  Loader2,
  Play,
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
import { ALL_GRADES, GRADE_LABELS } from '../utils/storage';
import {
  BankCatalog,
  loadBankCatalog,
  mapBankSlugToSubjectId,
  queryBankQuestions,
  SUBJECT_ID_TO_BANK_SLUG,
} from '../utils/questionBank';
import {
  formatDifficultyLabel,
  recommendDifficultyFromScores,
} from '../utils/smartRevision';
import { PlanetIcon } from './PlanetIcons';
import { GalaxySelect } from './GalaxySelect';
import { ActiveQuizConfig } from './QuizSessionModal';

interface QuizPageProps {
  state: AppState;
  initialSubjectId?: SubjectId;
  onLaunchQuiz: (config: ActiveQuizConfig) => void;
  onLaunchWrongQuestionsQuiz: () => void;
  onSaveOfflinePack?: (pack: OfflinePackRecord) => void;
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
  initialSubjectId,
  onLaunchQuiz,
  onLaunchWrongQuestionsQuiz,
  onSaveOfflinePack,
}) => {
  const [catalog, setCatalog] = useState<BankCatalog | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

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
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [launching, setLaunching] = useState(false);
  const [downloadingPack, setDownloadingPack] = useState(false);
  const [packMsg, setPackMsg] = useState<string | null>(null);

  useEffect(() => {
    loadBankCatalog()
      .then((cat) => setCatalog(cat))
      .catch(() =>
        setLoadError('Impossible de charger le catalogue des questions.')
      );
  }, []);

  const availableSubjectsForGrade = useMemo(() => {
    if (!catalog) return [];
    const list = Object.values(catalog.subjects).filter(
      (s) => Boolean(s.grades[selectedGrade])
    );
    // Core subjects first, then alphabetical
    return list.sort((a, b) => {
      const idxA = CORE_SLUGS.indexOf(a.id);
      const idxB = CORE_SLUGS.indexOf(b.id);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.label.localeCompare(b.label, 'fr');
    });
  }, [catalog, selectedGrade]);

  // Keep selectedSubjectSlug valid when changing grade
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

  const handleStartConfiguredQuiz = async () => {
    setLaunching(true);
    try {
      const questions: QuizQuestion[] = await queryBankQuestions({
        grade: selectedGrade,
        subjectSlug: selectedSubjectSlug,
        chapter: selectedChapter,
        difficulty: selectedDifficulty,
        count: questionCount,
      });

      if (questions.length === 0) {
        setLoadError(
          'Aucune question trouvée pour cette combinaison. Essaie un autre chapitre ou niveau.'
        );
        return;
      }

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
        questionCount,
        chapterId: selectedChapter === 'all' ? 'express' : selectedChapter,
        questions,
        durationSeconds: Math.max(180, questions.length * 45),
      });
    } finally {
      setLaunching(false);
    }
  };

  const handleDownloadOfflinePack = async () => {
    if (!currentGradeMeta || downloadingPack) return;
    setDownloadingPack(true);
    setPackMsg(null);
    try {
      const shardFile = currentGradeMeta.shard;
      const urls = ['/bank/catalog.json', `/bank/shards/${shardFile}`];
      if (typeof caches !== 'undefined') {
        const cache = await caches.open('quizflash-bank-shards');
        await Promise.all(
          urls.map(async (u) => {
            const res = await fetch(u);
            if (res.ok) await cache.put(u, res.clone());
          })
        );
      } else {
        await queryBankQuestions({
          grade: selectedGrade,
          subjectSlug: selectedSubjectSlug,
          count: 10,
        });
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
        `Lot ${currentSubjectMeta?.label ?? selectedSubjectSlug} (${GRADE_LABELS[selectedGrade]}) prêt hors connexion !`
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
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Programmes officiels 2026-2027 · 100 % gratuit
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Lancer un Quiz
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Choisis ton niveau, ta matière, ton chapitre et ta difficulté. Seul le lot utile est chargé.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {catalog && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-xs font-mono-num text-slate-700 dark:text-slate-200 shrink-0">
              <Database className="w-4 h-4 text-emerald-500" />
              <span>
                <strong>{catalog.stats.distinctIds.toLocaleString('fr-FR')}</strong> QCM vérifiés
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onLaunchWrongQuestionsQuiz}
            className="pop-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer whitespace-nowrap"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Réviser mes erreurs
              {unresolvedErrorsCount > 0 ? ` (${unresolvedErrorsCount})` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Quick Action Cards: Error Review & Smart Difficulty */}
      {unresolvedErrorsCount > 0 && (
        <div className="rounded-2xl p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
            <div>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                {unresolvedErrorsCount} erreur{unresolvedErrorsCount > 1 ? 's' : ''} à corriger
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Retravaille uniquement les questions où tu t’es trompé récemment avec leur explication détaillée.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLaunchWrongQuestionsQuiz}
            className="pop-btn px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer whitespace-nowrap"
          >
            Réviser mes erreurs
          </button>
        </div>
      )}

      {loadError && (
        <div className="rounded-xl p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-400 text-sm text-rose-800 dark:text-rose-200">
          {loadError}
        </div>
      )}

      {/* Configurator */}
      <section className="rounded-2xl p-5 sm:p-6 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-6">
        {/* Step 1 & 2: Grade Level + Full Subject GalaxySelect */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <GalaxySelect
            label="1. Niveau scolaire"
            value={selectedGrade}
            onChange={(val) => {
              setSelectedGrade(val as GradeLevel);
              setSelectedChapter('all');
            }}
            searchable={false}
            options={ALL_GRADES.map((g) => ({
              value: g,
              label: `Niveau ${GRADE_LABELS[g]}`,
              subtitle: 'Programme officiel 2026-2027',
              count: catalog?.gradeTotals[g],
              countLabel: 'QCM',
            }))}
          />

          <GalaxySelect
            label={`2. Matière (${availableSubjectsForGrade.length} en ${GRADE_LABELS[selectedGrade]})`}
            value={selectedSubjectSlug}
            onChange={(val) => {
              setSelectedSubjectSlug(val);
              setSelectedChapter('all');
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

        {/* Core quick subject cards */}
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
                }}
                className={`p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                  active
                    ? 'bg-indigo-50 dark:bg-[#1D215B] border-amber-400 ring-2 ring-amber-400/35'
                    : 'bg-slate-50 dark:bg-[#101232] border-slate-200 dark:border-[#292E6B] hover:border-indigo-400'
                }`}
              >
                <PlanetIcon subjectId={mappedId} size={34} />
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

        {/* Step 3: Chapter */}
        <GalaxySelect
          label={`3. Chapitre (${chaptersForSelection.length} chapitres)`}
          value={selectedChapter}
          onChange={setSelectedChapter}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-end">
          <GalaxySelect
            label="4. Difficulté"
            value={selectedDifficulty}
            onChange={(val) => setSelectedDifficulty(val as DifficultyLevel)}
            searchable={false}
            options={[
              { value: 'all', label: 'Mix progressif', subtitle: 'Toutes difficultés mélangées' },
              { value: 'facile', label: 'Facile', subtitle: 'Bases et définitions essentielles' },
              { value: 'moyen', label: 'Moyen', subtitle: 'Entraînement contrôle / brevet / bac' },
              { value: 'difficile', label: 'Difficile', subtitle: 'Approfondissement et pièges' },
            ]}
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              5. Nombre de questions
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[5, 10, 15, 20].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => setQuestionCount(qty)}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold font-mono-num cursor-pointer ${
                    questionCount === qty
                      ? 'bg-amber-400 text-slate-950 border-2 border-slate-950 shadow-[0_2px_0_#09091a]'
                      : 'bg-slate-100 dark:bg-[#181B48] text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-[#2F3478]'
                  }`}
                >
                  {qty} Q
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Adaptive Difficulty Banner + Offline Pack */}
        <div className="rounded-xl p-3.5 bg-[#FFF8E7] dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Brain className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-slate-700 dark:text-slate-200">
              Niveau conseillé pour cette matière :{' '}
              <strong className="text-slate-950 dark:text-amber-300">
                {formatDifficultyLabel(recommendedDiff)}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedDifficulty !== recommendedDiff && (
              <button
                type="button"
                onClick={() => setSelectedDifficulty(recommendedDiff)}
                className="px-3 py-1.5 rounded-lg bg-amber-400/25 hover:bg-amber-400/40 text-amber-900 dark:text-amber-200 border border-amber-400/60 text-xs font-bold cursor-pointer"
              >
                Appliquer ce niveau
              </button>
            )}

            <button
              type="button"
              disabled={!currentGradeMeta || downloadingPack}
              onClick={handleDownloadOfflinePack}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                isPackDownloaded
                  ? 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-400/60'
                  : 'bg-white dark:bg-[#151845] text-slate-800 dark:text-slate-200 border-slate-300 dark:border-[#343982] hover:border-amber-400'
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
          </div>
        </div>

        {packMsg && (
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {packMsg}
          </p>
        )}

        {/* Launch CTA */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-[#292E6B]">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>
              Tirage aléatoire sans doublons · Explications détaillées après chaque réponse
            </span>
          </div>

          <button
            type="button"
            disabled={launching || !catalog}
            onClick={handleStartConfiguredQuiz}
            className="pop-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
          >
            {launching ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>
              {launching ? 'Chargement du lot...' : `Démarrer le quiz (${questionCount} Q)`}
            </span>
          </button>
        </div>
      </section>

      {/* Quick thematic presets */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => {
            setSelectedDifficulty('facile');
            setQuestionCount(5);
          }}
          className="text-left rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 cursor-pointer space-y-1"
        >
          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Échauffement
          </p>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            5 questions faciles
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedDifficulty('moyen');
            setQuestionCount(10);
          }}
          className="text-left rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 cursor-pointer space-y-1"
        >
          <p className="text-xs font-bold text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5">
            <Shuffle className="w-3.5 h-3.5" />
            Entraînement brevet / bac
          </p>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            10 questions niveau moyen
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedDifficulty('difficile');
            setQuestionCount(20);
          }}
          className="text-left rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] hover:border-amber-400 cursor-pointer space-y-1"
        >
          <p className="text-xs font-bold text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Mode Expert
          </p>
          <p className="text-sm font-extrabold text-slate-900 dark:text-white">
            20 questions difficiles
          </p>
        </button>
      </section>
    </div>
  );
};
