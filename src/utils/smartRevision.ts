import { PLANET_SUBJECTS } from '../data/curriculum';
import {
  AppState,
  DifficultyLevel,
  MissionHistoryEntry,
  SubjectId,
  WrongQuestionRecord,
} from '../types';

export interface ChapterMasteryInsight {
  subjectId: SubjectId;
  subjectLabel: string;
  chapterTitle: string;
  attempts: number;
  avgScore: number;
  unresolvedErrors: number;
  status: 'strength' | 'progressing' | 'weak';
  recommendedDifficulty: DifficultyLevel;
  conceptTip: string;
  formulaOrRule?: string;
}

export interface SubjectDiagnostic {
  subjectId: SubjectId;
  subjectLabel: string;
  avgScore: number | null;
  attempts: number;
  unresolvedErrors: number;
  recommendedDifficulty: DifficultyLevel;
  status: 'strength' | 'neutral' | 'weak';
}

export interface SmartRevisionSummary {
  strengths: SubjectDiagnostic[];
  weaknesses: SubjectDiagnostic[];
  weakestChapters: ChapterMasteryInsight[];
  unresolvedErrorsCount: number;
  recommendedDifficultyLabel: string;
  primaryAction: {
    kind: 'errors' | 'weak_chapter' | 'explore';
    title: string;
    subtitle: string;
    conceptExplanation: string;
    subjectId: SubjectId;
    chapterTitle?: string;
    recommendedDifficulty: DifficultyLevel;
  };
}

function getCurriculumTip(subjectId: SubjectId, chapterTitle: string): {
  tip: string;
  formula?: string;
} {
  const normalized = chapterTitle.toLowerCase();
  const subject = PLANET_SUBJECTS.find((s) => s.id === subjectId);
  if (subject) {
    const matchedChapter = subject.chapters.find(
      (c) =>
        c.title.toLowerCase() === normalized ||
        normalized.includes(c.title.toLowerCase().split(' ')[0] || '')
    );
    if (matchedChapter) {
      return {
        tip: matchedChapter.keyPoints[0] || matchedChapter.subtitle,
        formula: matchedChapter.formulaOrRule,
      };
    }
    if (subject.chapters[0]) {
      return {
        tip: subject.chapters[0].keyPoints[0] || subject.subtitle,
        formula: subject.chapters[0].formulaOrRule,
      };
    }
  }
  return {
    tip: 'Relis l’explication de chaque erreur pour consolider la règle avant de passer au niveau supérieur.',
  };
}

export function recommendDifficultyFromScores(
  avgScore: number | null,
  unresolvedErrors: number,
  override?: DifficultyLevel
): DifficultyLevel {
  if (override && override !== 'all') return override;
  if (avgScore === null) return 'facile';
  if (unresolvedErrors >= 3 || avgScore < 55) return 'facile';
  if (avgScore < 82) return 'moyen';
  return 'difficile';
}

export function formatDifficultyLabel(diff: DifficultyLevel): string {
  switch (diff) {
    case 'facile':
      return 'Facile (consolidation)';
    case 'moyen':
      return 'Moyen (progression)';
    case 'difficile':
      return 'Difficile (perfectionnement)';
    default:
      return 'Adaptatif';
  }
}

export function computeAdaptiveDifficultyUpdate(
  prevDifficulty: DifficultyLevel | undefined,
  scorePercent: number
): DifficultyLevel {
  const current = prevDifficulty && prevDifficulty !== 'all' ? prevDifficulty : 'moyen';
  if (scorePercent >= 85) {
    return current === 'facile' ? 'moyen' : 'difficile';
  }
  if (scorePercent < 50) {
    return current === 'difficile' ? 'moyen' : 'facile';
  }
  return current;
}

export function buildSmartRevisionSummary(state: AppState): SmartRevisionSummary {
  const unresolved = state.wrongQuestions.filter((w) => !w.resolved);

  const bySubject = new Map<
    SubjectId,
    { scores: number[]; label: string; errors: WrongQuestionRecord[] }
  >();

  for (const subj of PLANET_SUBJECTS) {
    bySubject.set(subj.id, { scores: [], label: subj.name, errors: [] });
  }

  for (const m of state.missionHistory) {
    const bucket = bySubject.get(m.subjectId);
    if (bucket) {
      bucket.scores.push(m.scorePercent);
      if (m.subjectLabel) bucket.label = m.subjectLabel;
    }
  }

  for (const err of unresolved) {
    const bucket = bySubject.get(err.subjectId);
    if (bucket) {
      bucket.errors.push(err);
    }
  }

  const diagnostics: SubjectDiagnostic[] = [];
  bySubject.forEach((data, subjectId) => {
    const attempts = data.scores.length;
    const avgScore =
      attempts > 0
        ? Math.round(data.scores.reduce((a, b) => a + b, 0) / attempts)
        : null;
    const unresolvedErrors = data.errors.length;
    const recommendedDifficulty = recommendDifficultyFromScores(
      avgScore,
      unresolvedErrors,
      state.adaptiveDifficultyBySubject?.[subjectId]
    );
    const status: SubjectDiagnostic['status'] =
      unresolvedErrors >= 2 || (avgScore !== null && avgScore < 60)
        ? 'weak'
        : avgScore !== null && avgScore >= 75 && unresolvedErrors === 0
          ? 'strength'
          : 'neutral';

    diagnostics.push({
      subjectId,
      subjectLabel: data.label,
      avgScore,
      attempts,
      unresolvedErrors,
      recommendedDifficulty,
      status,
    });
  });

  const strengths = diagnostics
    .filter((d) => d.status === 'strength')
    .sort((a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0));

  const weaknesses = diagnostics
    .filter((d) => d.status === 'weak')
    .sort((a, b) => {
      if (b.unresolvedErrors !== a.unresolvedErrors) {
        return b.unresolvedErrors - a.unresolvedErrors;
      }
      return (a.avgScore ?? 100) - (b.avgScore ?? 100);
    });

  // Chapter-level mastery
  const chapterMap = new Map<
    string,
    {
      subjectId: SubjectId;
      subjectLabel: string;
      chapterTitle: string;
      missions: MissionHistoryEntry[];
      errors: WrongQuestionRecord[];
    }
  >();

  for (const m of state.missionHistory) {
    const title = m.chapterTitle || 'Tous les chapitres';
    if (title === 'Tous les chapitres' || title === 'Mes erreurs à corriger') continue;
    const key = `${m.subjectId}::${title.toLowerCase()}`;
    const existing = chapterMap.get(key) ?? {
      subjectId: m.subjectId,
      subjectLabel: m.subjectLabel || m.subjectId,
      chapterTitle: title,
      missions: [],
      errors: [],
    };
    existing.missions.push(m);
    chapterMap.set(key, existing);
  }

  for (const err of unresolved) {
    const title = err.chapterTitle || 'Notions générales';
    const key = `${err.subjectId}::${title.toLowerCase()}`;
    const existing = chapterMap.get(key) ?? {
      subjectId: err.subjectId,
      subjectLabel: err.subjectLabel || err.subjectId,
      chapterTitle: title,
      missions: [],
      errors: [],
    };
    existing.errors.push(err);
    chapterMap.set(key, existing);
  }

  const chapterInsights: ChapterMasteryInsight[] = [];
  chapterMap.forEach((entry) => {
    const attempts = entry.missions.length;
    const avgScore =
      attempts > 0
        ? Math.round(
            entry.missions.reduce((s, m) => s + m.scorePercent, 0) / attempts
          )
        : 0;
    const unresolvedErrors = entry.errors.length;
    const isWeak = unresolvedErrors > 0 || (attempts > 0 && avgScore < 65);
    const status: ChapterMasteryInsight['status'] = isWeak
      ? 'weak'
      : avgScore >= 80
        ? 'strength'
        : 'progressing';

    const fromError = entry.errors[0]?.explanation;
    const curriculum = getCurriculumTip(entry.subjectId, entry.chapterTitle);

    chapterInsights.push({
      subjectId: entry.subjectId,
      subjectLabel: entry.subjectLabel,
      chapterTitle: entry.chapterTitle,
      attempts,
      avgScore,
      unresolvedErrors,
      status,
      recommendedDifficulty: recommendDifficultyFromScores(
        attempts > 0 ? avgScore : null,
        unresolvedErrors
      ),
      conceptTip: fromError || curriculum.tip,
      formulaOrRule: curriculum.formula,
    });
  });

  const weakestChapters = chapterInsights
    .filter((c) => c.status === 'weak')
    .sort((a, b) => {
      if (b.unresolvedErrors !== a.unresolvedErrors) {
        return b.unresolvedErrors - a.unresolvedErrors;
      }
      return a.avgScore - b.avgScore;
    })
    .slice(0, 4);

  let primaryAction: SmartRevisionSummary['primaryAction'];

  if (unresolved.length > 0) {
    const topErr = unresolved[0];
    const diff = recommendDifficultyFromScores(
      diagnostics.find((d) => d.subjectId === topErr.subjectId)?.avgScore ?? null,
      unresolved.length,
      state.adaptiveDifficultyBySubject?.[topErr.subjectId]
    );
    primaryAction = {
      kind: 'errors',
      title: `Réviser ${unresolved.length} erreur${unresolved.length > 1 ? 's' : ''} ciblée${unresolved.length > 1 ? 's' : ''}`,
      subtitle: `${topErr.subjectLabel} · ${topErr.chapterTitle}`,
      conceptExplanation:
        topErr.explanation ||
        getCurriculumTip(topErr.subjectId, topErr.chapterTitle).tip,
      subjectId: topErr.subjectId,
      chapterTitle: topErr.chapterTitle,
      recommendedDifficulty: diff,
    };
  } else if (weakestChapters.length > 0) {
    const target = weakestChapters[0];
    primaryAction = {
      kind: 'weak_chapter',
      title: `Consolider : ${target.chapterTitle}`,
      subtitle: `${target.subjectLabel} · Moyenne ${target.avgScore}%`,
      conceptExplanation: target.conceptTip,
      subjectId: target.subjectId,
      chapterTitle: target.chapterTitle,
      recommendedDifficulty: target.recommendedDifficulty,
    };
  } else if (weaknesses.length > 0) {
    const weakSubj = weaknesses[0];
    const tip = getCurriculumTip(weakSubj.subjectId, '');
    primaryAction = {
      kind: 'weak_chapter',
      title: `Renforcer en ${weakSubj.subjectLabel}`,
      subtitle: `Moyenne actuelle : ${weakSubj.avgScore ?? 0}% · Niveau ${formatDifficultyLabel(weakSubj.recommendedDifficulty)}`,
      conceptExplanation: tip.tip,
      subjectId: weakSubj.subjectId,
      recommendedDifficulty: weakSubj.recommendedDifficulty,
    };
  } else {
    const preferredSubject = state.profile.enabledSubjects[0] || 'maths';
    const subjObj = PLANET_SUBJECTS.find((s) => s.id === preferredSubject) ?? PLANET_SUBJECTS[0];
    const diff = recommendDifficultyFromScores(
      diagnostics.find((d) => d.subjectId === subjObj.id)?.avgScore ?? null,
      0,
      state.adaptiveDifficultyBySubject?.[subjObj.id]
    );
    primaryAction = {
      kind: 'explore',
      title: `Continuer sur ${subjObj.name}`,
      subtitle: `Progression fluide · Niveau conseillé : ${formatDifficultyLabel(diff)}`,
      conceptExplanation:
        subjObj.chapters[0]?.keyPoints[0] ||
        'Fais un quiz de 5 questions pour ajuster automatiquement ton niveau de difficulté.',
      subjectId: subjObj.id,
      chapterTitle: subjObj.chapters[0]?.title,
      recommendedDifficulty: diff,
    };
  }

  return {
    strengths,
    weaknesses,
    weakestChapters,
    unresolvedErrorsCount: unresolved.length,
    recommendedDifficultyLabel: formatDifficultyLabel(
      primaryAction.recommendedDifficulty
    ),
    primaryAction,
  };
}
