import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  HelpCircle,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {
  DifficultyLevel,
  GradeLevel,
  KeyboardPreference,
  QuizQuestion,
  SubjectId,
  WrongQuestionRecord,
} from '../types';
import { getSubjectById } from '../data/curriculum';
import { PlanetIcon } from './PlanetIcons';
import { CustomKeyboard, CustomKeyboardMode } from './CustomKeyboard';
import {
  CloudRoomScore,
  subscribeRoomScores,
} from '../services/firebaseService';

export interface ActiveQuizConfig {
  title: string;
  subjectId: SubjectId;
  subjectSlug?: string;
  grade?: GradeLevel;
  difficulty?: DifficultyLevel;
  questionCount?: number;
  chapterId: string | 'express';
  questions: QuizQuestion[];
  durationSeconds: number;
  challengeId?: string;
  roomCode?: string;
  targetScore?: number;
  modeLabel?: string;
}

interface QuizSessionModalProps {
  quiz: ActiveQuizConfig;
  keyboardPreference?: KeyboardPreference;
  onToggleKeyboardPreference?: (next: KeyboardPreference) => void;
  onClose: () => void;
  onReportQuestion: (question: QuizQuestion) => void;
  onRoomProgress?: (
    roomCode: string,
    payload: {
      scorePercent: number;
      correctCount: number;
      totalCount: number;
      paused: boolean;
      finished: boolean;
    }
  ) => void;
  onComplete: (result: {
    subjectId: SubjectId;
    subjectSlug?: string;
    grade?: GradeLevel;
    difficulty?: DifficultyLevel;
    questionCount?: number;
    chapterId: string | 'express';
    chapterTitle: string;
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    challengeId?: string;
    roomCode?: string;
    wrongRecords: WrongQuestionRecord[];
    correctQuestionIds?: string[];
  }) => void;
}

function normalizeAnswerText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, ' ');
}

export const QuizSessionModal: React.FC<QuizSessionModalProps> = ({
  quiz,
  keyboardPreference = 'quizflash',
  onToggleKeyboardPreference,
  onClose,
  onReportQuestion,
  onRoomProgress,
  onComplete,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [answers, setAnswers] = useState<
    { question: QuizQuestion; selectedIndex: number; isCorrect: boolean }[]
  >([]);
  const [secondsLeft, setSecondsLeft] = useState(quiz.durationSeconds);
  const [finished, setFinished] = useState(false);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [liveScores, setLiveScores] = useState<CloudRoomScore[]>([]);

  // Optional written-answer mode with QuizFlash CustomKeyboard
  const [writtenMode, setWrittenMode] = useState(false);
  const [writtenInput, setWrittenInput] = useState('');
  const [writtenCheckedCorrect, setWrittenCheckedCorrect] = useState<boolean | null>(
    null
  );
  const [keyboardMode, setKeyboardMode] = useState<CustomKeyboardMode>(() =>
    quiz.subjectId === 'maths' || quiz.subjectId === 'physique-chimie'
      ? 'maths'
      : 'langues'
  );

  const subject = getSubjectById(quiz.subjectId);
  const currentQuestion = quiz.questions[currentIndex];

  useEffect(() => {
    if (!quiz.roomCode) return;
    const unsub = subscribeRoomScores(quiz.roomCode, setLiveScores);
    return unsub;
  }, [quiz.roomCode]);

  useEffect(() => {
    if (finished || isPaused) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finished, isPaused]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const syncRoom = (
    nextAnswers: typeof answers,
    pausedState: boolean,
    isDone: boolean
  ) => {
    if (!quiz.roomCode || !onRoomProgress) return;
    const correctCount = nextAnswers.filter((a) => a.isCorrect).length;
    const totalCount = quiz.questions.length;
    const scorePercent = Math.round((correctCount / totalCount) * 100);
    onRoomProgress(quiz.roomCode, {
      scorePercent,
      correctCount,
      totalCount,
      paused: pausedState,
      finished: isDone,
    });
  };

  const handleTogglePause = () => {
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    syncRoom(answers, nextPaused, false);
  };

  const handleSelectOption = (optionIndex: number) => {
    if (selectedOption !== null || isPaused) return;
    setSelectedOption(optionIndex);
    const isCorrect = optionIndex === currentQuestion.correctIndex;
    const nextAnswers = [
      ...answers,
      { question: currentQuestion, selectedIndex: optionIndex, isCorrect },
    ];
    setAnswers(nextAnswers);
    syncRoom(nextAnswers, false, false);
  };

  const handleValidateWrittenAnswer = () => {
    if (selectedOption !== null || isPaused || !writtenInput.trim()) return;
    const expectedRaw =
      currentQuestion.options[currentQuestion.correctIndex] ?? '';
    const normUser = normalizeAnswerText(writtenInput);
    const normExpected = normalizeAnswerText(expectedRaw);
    const isCorrect =
      normUser === normExpected ||
      (normExpected.length >= 4 &&
        normUser.length >= 3 &&
        normExpected.includes(normUser));

    setWrittenCheckedCorrect(isCorrect);
    const matchedWrongIdx = currentQuestion.options.findIndex(
      (_, idx) => idx !== currentQuestion.correctIndex
    );
    const recordedIndex = isCorrect
      ? currentQuestion.correctIndex
      : matchedWrongIdx >= 0
        ? matchedWrongIdx
        : 0;

    setSelectedOption(recordedIndex);
    const nextAnswers = [
      ...answers,
      { question: currentQuestion, selectedIndex: recordedIndex, isCorrect },
    ];
    setAnswers(nextAnswers);
    syncRoom(nextAnswers, false, false);
  };

  const handleNext = () => {
    if (currentIndex + 1 < quiz.questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setShowHint(false);
      setWrittenInput('');
      setWrittenCheckedCorrect(null);
    } else {
      const correctCount = answers.filter((a) => a.isCorrect).length;
      const totalCount = quiz.questions.length;
      const scorePercent = Math.round((correctCount / totalCount) * 100);
      const wrongRecords: WrongQuestionRecord[] = answers
        .filter((a) => !a.isCorrect)
        .map((a) => ({
          id: a.question.id,
          question: a.question.question,
          options: a.question.options,
          correctIndex: a.question.correctIndex,
          userSelectedIndex: a.selectedIndex,
          explanation: a.question.explanation,
          subjectLabel: subject.name,
          subjectId: quiz.subjectId,
          chapterTitle: a.question.chapter ?? quiz.title,
          recordedAt: new Date().toISOString(),
          resolved: false,
        }));

      setFinished(true);
      syncRoom(answers, false, true);
      onComplete({
        subjectId: quiz.subjectId,
        subjectSlug: quiz.subjectSlug,
        grade: quiz.grade,
        difficulty: quiz.difficulty,
        questionCount: quiz.questionCount ?? totalCount,
        chapterId: quiz.chapterId,
        chapterTitle: quiz.title,
        scorePercent,
        correctCount,
        totalCount,
        challengeId: quiz.challengeId,
        roomCode: quiz.roomCode,
        wrongRecords,
        correctQuestionIds: answers
          .filter((a) => a.isCorrect)
          .map((a) => a.question.id),
      });
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setShowHint(false);
    setIsPaused(false);
    setAnswers([]);
    setSecondsLeft(quiz.durationSeconds);
    setFinished(false);
    setWrittenInput('');
    setWrittenCheckedCorrect(null);
    syncRoom([], false, false);
  };

  const correctTotal = answers.filter((a) => a.isCorrect).length;
  const wrongAnswers = answers.filter((a) => !a.isCorrect);
  const finalPercent = Math.round((correctTotal / quiz.questions.length) * 100);
  const xpEarned = Math.max(20, correctTotal * 25);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={quiz.title}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#121436] border-2 border-slate-900 dark:border-[#3D4396] shadow-2xl overflow-hidden flex flex-col max-h-[94dvh]">
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-[#282D6B] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <PlanetIcon subjectId={quiz.subjectId} size={34} />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300 truncate">
                {quiz.modeLabel ? `${quiz.modeLabel} · ` : ''}
                {subject.name}
              </p>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {quiz.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!finished && (
              <button
                type="button"
                onClick={handleTogglePause}
                title="Mettre en pause sans perdre de points"
                className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1A1E4D] hover:bg-slate-200 dark:hover:bg-[#232864] text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="hidden sm:inline">Reprendre</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-amber-500" />
                    <span className="hidden sm:inline">Pause</span>
                  </>
                )}
              </button>
            )}

            <span className="inline-flex items-center gap-1 text-xs font-bold font-mono-num text-slate-700 dark:text-slate-200 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-[#1A1E4D]">
              <Clock className="w-3.5 h-3.5 text-amber-500" />
              {formatTime(secondsLeft)}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le quiz"
              className="touch-target rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E2258] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {finished ? (
            <div className="space-y-6 py-2">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400 border-2 border-slate-950 shadow-[0_4px_0_#09091a] flex items-center justify-center">
                  <Trophy className="w-8 h-8 text-slate-950" />
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-amber-300">
                    Mission accomplie
                  </p>
                  <h3 className="text-3xl font-extrabold font-mono-num text-slate-900 dark:text-white">
                    {finalPercent}% de réussite
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {correctTotal} bonne{correctTotal > 1 ? 's' : ''} réponse
                    {correctTotal > 1 ? 's' : ''} sur {quiz.questions.length} · +
                    {xpEarned} XP gagnés
                  </p>
                </div>

                {quiz.targetScore !== undefined && (
                  <div
                    className={`rounded-xl p-3.5 border text-sm font-semibold ${
                      finalPercent >= quiz.targetScore
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                        : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    {finalPercent >= quiz.targetScore
                      ? `Défi remporté ! Tu as battu l’objectif de ${quiz.targetScore}%.`
                      : `Objectif du défi : ${quiz.targetScore}%. Relance la mission pour prendre ta revanche !`}
                  </div>
                )}

                {quiz.roomCode && liveScores.length > 0 && (
                  <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] text-left space-y-1.5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                      Classement du salon {quiz.roomCode}
                    </p>
                    {liveScores.map((sc, idx) => (
                      <div
                        key={sc.uid}
                        className="flex items-center justify-between text-xs font-mono-num"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          #{idx + 1} {sc.displayName} {sc.paused ? '(En pause)' : ''}
                        </span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {sc.scorePercent}% ({sc.correctCount}/{sc.totalCount})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {wrongAnswers.length > 0 && (
                <div className="space-y-2.5 text-left">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-300">
                    Correction de tes erreurs ({wrongAnswers.length})
                  </p>
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {wrongAnswers.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] space-y-1.5 text-xs"
                      >
                        <p className="font-bold text-slate-900 dark:text-white">
                          {item.question.question}
                        </p>
                        <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                          Bonne réponse :{' '}
                          {item.question.options[item.question.correctIndex]}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          {item.question.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="pop-btn min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EFE2BC] hover:bg-[#F5EBD0] text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Relancer</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="pop-btn min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Terminer</span>
                </button>
              </div>
            </div>
          ) : isPaused ? (
            <div className="text-center py-10 space-y-4">
              <Pause className="w-12 h-12 text-amber-400 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Quiz en pause
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Le chronomètre est arrêté. Tu ne perds aucun point pendant la pause.
                </p>
              </div>
              <button
                type="button"
                onClick={handleTogglePause}
                className="pop-btn min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Reprendre la partie</span>
              </button>
            </div>
          ) : (
            <>
              {quiz.roomCode && liveScores.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num bg-slate-100 dark:bg-[#0E102C] px-3 py-2 rounded-xl border border-slate-200 dark:border-[#292E6B]">
                  <span className="font-bold text-amber-600 dark:text-amber-300">
                    Direct ({quiz.roomCode}) :
                  </span>
                  {liveScores.map((sc) => (
                    <span
                      key={sc.uid}
                      className="px-2 py-0.5 rounded bg-white dark:bg-[#191C4A]"
                    >
                      {sc.displayName}: {sc.scorePercent}%{sc.paused ? ' ⏸' : ''}
                    </span>
                  ))}
                </div>
              )}

              {/* Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 font-mono-num">
                  <span>
                    Question {currentIndex + 1} / {quiz.questions.length}
                    {currentQuestion.difficulty
                      ? ` · ${currentQuestion.difficulty}`
                      : ''}
                  </span>
                  <span>{correctTotal} validée(s)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-[#1D2156] overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{
                      width: `${
                        ((currentIndex + (selectedOption !== null ? 1 : 0)) /
                          quiz.questions.length) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>

              {/* Question text + optional Written Mode toggle */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {currentQuestion.chapter ? (
                    <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                      {currentQuestion.chapter}
                    </p>
                  ) : (
                    <span />
                  )}
                  {selectedOption === null && (
                    <button
                      type="button"
                      onClick={() => setWrittenMode((w) => !w)}
                      className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#1A1E4D] text-[11px] font-bold text-slate-700 dark:text-amber-300 border border-slate-300 dark:border-[#343982] cursor-pointer"
                    >
                      <Keyboard className="w-3.5 h-3.5" />
                      <span>
                        {writtenMode ? 'Choisir en QCM' : 'Réponse écrite'}
                      </span>
                    </button>
                  )}
                </div>

                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                  {currentQuestion.question}
                </h3>

                {currentQuestion.hint && selectedOption === null && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowHint((p) => !p)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>
                        {showHint ? 'Masquer l’indice' : 'Besoin d’un indice ?'}
                      </span>
                    </button>
                    {showHint && (
                      <p className="mt-2 text-xs rounded-lg p-3 bg-indigo-50 dark:bg-[#191D4F] text-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-[#343982]">
                        {currentQuestion.hint}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Either Written Mode with CustomKeyboard OR QCM Options */}
              {writtenMode && selectedOption === null ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    inputMode={keyboardPreference === 'quizflash' ? 'none' : 'text'}
                    value={writtenInput}
                    onChange={(e) => setWrittenInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleValidateWrittenAnswer();
                      }
                    }}
                    placeholder="Tape ta réponse exacte..."
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border-2 border-slate-950/25 dark:border-[#3D449E] text-base font-bold text-slate-950 dark:text-white"
                  />

                  <CustomKeyboard
                    mode={keyboardMode}
                    onChangeMode={setKeyboardMode}
                    value={writtenInput}
                    onChange={setWrittenInput}
                    onSubmit={handleValidateWrittenAnswer}
                    preference={keyboardPreference}
                    onTogglePreference={(next) => onToggleKeyboardPreference?.(next)}
                    submitLabel="Valider la réponse"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((option, idx) => {
                    const isAnswered = selectedOption !== null;
                    const isSelected = selectedOption === idx;
                    const isRightAnswer = idx === currentQuestion.correctIndex;

                    let styleClass =
                      'bg-slate-50 dark:bg-[#181B48] border-slate-200 dark:border-[#2F3478] text-slate-900 dark:text-white hover:border-indigo-400';

                    if (isAnswered) {
                      if (isRightAnswer) {
                        styleClass =
                          'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-100';
                      } else if (isSelected) {
                        styleClass =
                          'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-100';
                      } else {
                        styleClass =
                          'bg-slate-50/60 dark:bg-[#121436] border-slate-200 dark:border-[#24285B] text-slate-400 dark:text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full min-h-[48px] text-left rounded-xl p-3.5 sm:p-4 border-2 font-semibold text-sm flex items-center justify-between gap-3 transition-colors ${
                          isAnswered ? 'cursor-default' : 'cursor-pointer'
                        } ${styleClass}`}
                      >
                        <span className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-white/80 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#3B408F] flex items-center justify-center text-xs font-mono-num font-bold shrink-0">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span>{option}</span>
                        </span>

                        {isAnswered && isRightAnswer && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        )}
                        {isAnswered && isSelected && !isRightAnswer && (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Explanation, Report & Next Button */}
              {selectedOption !== null && (
                <div className="space-y-3 pt-1">
                  <div
                    className={`rounded-xl p-4 border text-sm leading-relaxed ${
                      (writtenCheckedCorrect ??
                      selectedOption === currentQuestion.correctIndex)
                        ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100'
                        : 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-100'
                    }`}
                  >
                    <p className="font-extrabold mb-1">
                      {(writtenCheckedCorrect ??
                      selectedOption === currentQuestion.correctIndex)
                        ? 'Exact ! Bonne réponse'
                        : `Réponse attendue : ${
                            currentQuestion.options[currentQuestion.correctIndex]
                          }`}
                    </p>
                    <p>{currentQuestion.explanation}</p>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (!reportedIds.includes(currentQuestion.id)) {
                          setReportedIds((prev) => [...prev, currentQuestion.id]);
                          onReportQuestion(currentQuestion);
                        }
                      }}
                      className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-amber-500 dark:text-slate-400 dark:hover:text-amber-300 cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>
                        {reportedIds.includes(currentQuestion.id)
                          ? 'Signalée'
                          : 'Signaler'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleNext}
                      className="pop-btn min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
                    >
                      <span>
                        {currentIndex + 1 < quiz.questions.length
                          ? 'Question suivante'
                          : 'Voir mon score final'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
