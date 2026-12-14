import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Layers,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AppState,
  PlannerExam,
  PlannerTask,
  SubjectId,
} from '../types';
import { getSubjectById, PLANET_SUBJECTS } from '../data/curriculum';
import { PlanetIcon } from './PlanetIcons';
import { GuestNoticeCard } from './GuestNoticeCard';
import {
  FRENCH_WEEK_DAYS,
  getFrenchDayName,
  isTaskForThisWeek,
  isTaskForToday,
  toLocalDateIso,
} from '../utils/planningGenerator';

type PlanningTab = 'today' | 'week' | 'exams';

interface PlanningPageProps {
  state: AppState;
  isGuest?: boolean;
  onOpenConnectPrompt?: () => void;
  onAddTask: (task: Omit<PlannerTask, 'id'>) => void;
  onToggleTask: (taskId: string) => void;
  onPostponeTask: (taskId: string) => void;
  onEditTask: (taskId: string, patch: Partial<PlannerTask>) => void;
  onDeleteTask: (taskId: string) => void;
  onAddExam: (exam: Omit<PlannerExam, 'id' | 'createdAt'>) => void;
  onDeleteExam: (examId: string) => void;
  onToggleReminder: (enabled: boolean) => void;
  onLaunchActivity: (
    kind: 'course' | 'flashcards' | 'quiz',
    subjectId: SubjectId,
    chapterTitle?: string
  ) => void;
}

export const PlanningPage: React.FC<PlanningPageProps> = ({
  state,
  isGuest = false,
  onOpenConnectPrompt,
  onAddTask,
  onToggleTask,
  onPostponeTask,
  onEditTask,
  onDeleteTask,
  onAddExam,
  onDeleteExam,
  onToggleReminder,
  onLaunchActivity,
}) => {
  const [activeTab, setActiveTab] = useState<PlanningTab>('today');

  // Manual quick task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState<SubjectId>('maths');
  const [taskDate, setTaskDate] = useState<string>(() => toLocalDateIso(new Date()));
  const [taskMinutes, setTaskMinutes] = useState<number>(20);
  const [taskKind, setTaskKind] = useState<'quiz' | 'flashcards' | 'course'>('quiz');

  // Inline editing state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  // Exam generator form
  const [examTitle, setExamTitle] = useState('');
  const [examSubject, setExamSubject] = useState<SubjectId>('maths');
  const [examChapter, setExamChapter] = useState('');
  const [examDate, setExamDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return toLocalDateIso(d);
  });
  const [examDuration, setExamDuration] = useState<number>(20);
  const [availableDays, setAvailableDays] = useState<string[]>([
    'Lundi',
    'Mercredi',
    'Vendredi',
    'Dimanche',
  ]);
  const [examBanner, setExamBanner] = useState<string | null>(null);

  const todayTasks = useMemo(
    () => state.plannerTasks.filter((t) => isTaskForToday(t)),
    [state.plannerTasks]
  );

  const weekTasks = useMemo(
    () => state.plannerTasks.filter((t) => isTaskForThisWeek(t)),
    [state.plannerTasks]
  );

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    if (!taskTitle.trim()) return;
    onAddTask({
      day: getFrenchDayName(new Date(taskDate)),
      dateIso: taskDate,
      subjectId: taskSubject,
      title: taskTitle.trim(),
      durationMin: taskMinutes,
      done: false,
      activityKind: taskKind,
    });
    setTaskTitle('');
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    const chapter = examChapter.trim() || examTitle.trim();
    if (!chapter || !examDate) return;
    onAddExam({
      subjectId: examSubject,
      chapterTitle: chapter,
      examDateIso: examDate,
      availableDays:
        availableDays.length > 0 ? availableDays : ['Lundi', 'Mercredi', 'Vendredi'],
      minutesPerSession: examDuration,
      reminderEnabled: state.plannerReminderEnabled,
    });
    setExamTitle('');
    setExamChapter('');
    setExamBanner(
      'Contrôle ajouté et séances de révision espacées générées automatiquement !'
    );
    setActiveTab('week');
  };

  const renderTaskCard = (task: PlannerTask) => {
    const subj = getSubjectById(task.subjectId);
    const kind =
      task.activityKind === 'course' ||
      task.activityKind === 'flashcards' ||
      task.activityKind === 'quiz'
        ? task.activityKind
        : 'quiz';
    const isEditing = editingTaskId === task.id;

    return (
      <div
        key={task.id}
        className={`rounded-2xl p-4 border transition-colors flex flex-col gap-3 ${
          task.done
            ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-700/50'
            : 'bg-white dark:bg-[#13153A] border-slate-200 dark:border-[#343982]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <button
              type="button"
              disabled={isGuest}
              onClick={() => onToggleTask(task.id)}
              aria-label={
                task.done ? 'Marquer à faire' : 'Marquer comme fait'
              }
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
            >
              {task.done ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
              ) : (
                <Circle className="w-6 h-6 text-slate-400" />
              )}
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <PlanetIcon subjectId={subj.id} size={16} />
                <span>{subj.name}</span>
                <span>·</span>
                <span>{task.dateIso || task.day}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5 font-mono-num">
                  <Clock className="w-3 h-3" />
                  {task.durationMin} min
                </span>
              </div>

              {isEditing ? (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (editingTitle.trim()) {
                        onEditTask(task.id, { title: editingTitle.trim() });
                      }
                      setEditingTaskId(null);
                    }}
                    className="min-h-[40px] px-3 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border border-slate-950 cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <p
                  className={`text-sm font-extrabold ${
                    task.done
                      ? 'line-through text-slate-500 dark:text-slate-400'
                      : 'text-slate-950 dark:text-white'
                  }`}
                >
                  {task.title}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-[#252A64]">
          <button
            type="button"
            onClick={() =>
              onLaunchActivity(kind, task.subjectId, task.chapterTitle)
            }
            className="pop-btn min-h-[40px] px-3.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {kind === 'course' ? (
              <BookOpen className="w-3.5 h-3.5" />
            ) : kind === 'flashcards' ? (
              <Layers className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>
              {kind === 'course'
                ? 'Ouvrir le cours'
                : kind === 'flashcards'
                ? 'Réviser flashcards'
                : 'Lancer le quiz'}
            </span>
          </button>

          {!isGuest && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onPostponeTask(task.id)}
                className="min-h-[40px] px-2.5 rounded-xl bg-slate-100 dark:bg-[#1B1F4E] text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                +1j
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingTaskId(task.id);
                  setEditingTitle(task.title);
                }}
                aria-label="Modifier cette séance"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-[#1B1F4E] flex items-center justify-center cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteTask(task.id)}
                aria-label="Supprimer cette séance"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-5">
      {/* Header + Reminder Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-500" />
            <span>Planning de révision</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Organise tes révisions et génère automatiquement un plan avant tes contrôles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isGuest) {
              onOpenConnectPrompt?.();
              return;
            }
            onToggleReminder(!state.plannerReminderEnabled);
          }}
          className={`min-h-[44px] px-3.5 rounded-xl text-xs font-extrabold border inline-flex items-center gap-2 cursor-pointer shrink-0 ${
            state.plannerReminderEnabled
              ? 'bg-emerald-400 text-slate-950 border-slate-950'
              : 'bg-white dark:bg-[#13153A] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#343982]'
          }`}
        >
          {state.plannerReminderEnabled ? (
            <Bell className="w-4 h-4" />
          ) : (
            <BellOff className="w-4 h-4" />
          )}
          <span>
            {state.plannerReminderEnabled ? 'Rappels activés' : 'Rappels désactivés'}
          </span>
        </button>
      </div>

      {isGuest && (
        <GuestNoticeCard
          title="Planning personnalisé (compte connecté requis)"
          description="Connecte-toi gratuitement pour planifier tes séances, déclarer tes contrôles et générer un calendrier automatique de révisions espacées."
          onConnect={onOpenConnectPrompt}
        />
      )}

      {examBanner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-400 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
          <span>{examBanner}</span>
          <button
            type="button"
            onClick={() => setExamBanner(null)}
            className="underline cursor-pointer"
          >
            Fermer
          </button>
        </div>
      )}

      {/* 3 Clean Planning Tabs */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'today', label: `Aujourd’hui (${todayTasks.length})` },
            { id: 'week', label: `Cette semaine (${weekTasks.length})` },
            {
              id: 'exams',
              label: `Mes contrôles (${state.plannerExams.length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[44px] px-2.5 py-2 rounded-2xl text-xs sm:text-sm font-extrabold border-2 cursor-pointer transition-colors ${
              activeTab === tab.id
                ? 'bg-amber-400 text-slate-950 border-slate-950'
                : 'bg-white dark:bg-[#13153A] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#343982]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: TODAY */}
      {activeTab === 'today' && (
        <section className="space-y-4">
          {todayTasks.length === 0 ? (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#13153A] border border-dashed border-slate-300 dark:border-[#343982] text-center space-y-3">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                Aucune séance planifiée pour aujourd’hui.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('exams')}
                className="pop-btn min-h-[44px] px-4 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Préparer un contrôle</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">{todayTasks.map(renderTaskCard)}</div>
          )}

          {!isGuest && (
            <form
              onSubmit={handleCreateTask}
              className="p-4 rounded-3xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-3"
            >
              <p className="text-xs font-extrabold uppercase tracking-wide text-violet-600 dark:text-amber-300">
                Ajouter une séance rapide
              </p>
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Ex : Revoir les fractions et faire 10 QCM"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select
                  value={taskSubject}
                  onChange={(e) => setTaskSubject(e.target.value as SubjectId)}
                  className="min-h-[44px] px-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-xs font-semibold"
                >
                  {PLANET_SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  value={taskKind}
                  onChange={(e) =>
                    setTaskKind(
                      e.target.value as 'quiz' | 'flashcards' | 'course'
                    )
                  }
                  className="min-h-[44px] px-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-xs font-semibold"
                >
                  <option value="quiz">Quiz</option>
                  <option value="flashcards">Flashcards</option>
                  <option value="course">Cours</option>
                </select>
                <input
                  type="date"
                  value={taskDate}
                  onChange={(e) => setTaskDate(e.target.value)}
                  className="min-h-[44px] px-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-xs font-semibold"
                />
                <select
                  value={taskMinutes}
                  onChange={(e) => setTaskMinutes(Number(e.target.value))}
                  className="min-h-[44px] px-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-xs font-semibold"
                >
                  <option value={15}>15 min</option>
                  <option value={20}>20 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                </select>
              </div>
              <button
                type="submit"
                className="pop-btn w-full min-h-[44px] rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs border-2 border-slate-950 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter au planning</span>
              </button>
            </form>
          )}
        </section>
      )}

      {/* TAB: THIS WEEK */}
      {activeTab === 'week' && (
        <section className="space-y-3">
          {weekTasks.length === 0 ? (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#13153A] border border-dashed border-slate-300 dark:border-[#343982] text-center">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Aucune séance cette semaine. Ajoute un contrôle pour générer un programme automatique !
              </p>
            </div>
          ) : (
            weekTasks.map(renderTaskCard)
          )}
        </section>
      )}

      {/* TAB: EXAMS */}
      {activeTab === 'exams' && (
        <section className="space-y-5">
          {!isGuest && (
            <form
              onSubmit={handleCreateExam}
              className="p-5 rounded-3xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4"
            >
              <div className="flex items-center gap-2">
                <CalendarPlus className="w-5 h-5 text-amber-500" />
                <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                  Générer un plan pour un contrôle
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="Titre du contrôle (ex : DS Théorème de Thalès)"
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                />
                <select
                  value={examSubject}
                  onChange={(e) => setExamSubject(e.target.value as SubjectId)}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm font-semibold"
                >
                  {PLANET_SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={examChapter}
                  onChange={(e) => setExamChapter(e.target.value)}
                  placeholder="Chapitre concerné (optionnel)"
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="date"
                    required
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                  />
                  <select
                    value={examDuration}
                    onChange={(e) => setExamDuration(Number(e.target.value))}
                    className="min-h-[44px] px-2.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-xs font-bold"
                  >
                    <option value={15}>15 min</option>
                    <option value={20}>20 min</option>
                    <option value={30}>30 min</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Jours disponibles pour réviser :
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FRENCH_WEEK_DAYS.map((day) => {
                    const active = availableDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() =>
                          setAvailableDays((prev) =>
                            prev.includes(day)
                              ? prev.filter((d) => d !== day)
                              : [...prev, day]
                          )
                        }
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold border cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950 border-slate-950'
                            : 'bg-slate-50 dark:bg-[#0D0F2B] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#2C3174]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="pop-btn w-full min-h-[48px] rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Créer le contrôle & planifier mes révisions</span>
              </button>
            </form>
          )}

          <div className="space-y-3">
            {state.plannerExams.map((exam) => {
              const subj = getSubjectById(exam.subjectId);
              return (
                <div
                  key={exam.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <PlanetIcon subjectId={subj.id} size={34} />
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                        {exam.chapterTitle}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {subj.name} · Le {exam.examDateIso} · {exam.minutesPerSession} min
                      </p>
                    </div>
                  </div>
                  {!isGuest && (
                    <button
                      type="button"
                      onClick={() => onDeleteExam(exam.id)}
                      aria-label="Supprimer ce contrôle"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
