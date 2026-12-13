import React, { useState } from 'react';
import { Calendar, Check, Play, Plus, Trash2 } from 'lucide-react';
import { AppState, SubjectId } from '../types';
import { getSubjectById, PLANET_SUBJECTS } from '../data/curriculum';
import { PlanetIcon } from './PlanetIcons';
import { GalaxySelect } from './GalaxySelect';

interface PlanningPageProps {
  state: AppState;
  onAddTask: (day: string, subjectId: SubjectId, title: string, durationMin: number) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onLaunchSubjectQuiz: (subjectId: SubjectId) => void;
}

const DAYS = ['Aujourd’hui', 'Demain', 'Mercredi', 'Jeudi', 'Vendredi', 'Week-end'];

export const PlanningPage: React.FC<PlanningPageProps> = ({
  state,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onLaunchSubjectQuiz,
}) => {
  const [day, setDay] = useState('Aujourd’hui');
  const [subjectId, setSubjectId] = useState<SubjectId>('maths');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(10);

  const completedCount = state.plannerTasks.filter((t) => t.done).length;
  const totalMinutes = state.plannerTasks
    .filter((t) => !t.done)
    .reduce((acc, t) => acc + t.durationMin, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask(day, subjectId, title.trim(), duration);
    setTitle('');
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Organisation hebdomadaire
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Mon Planning de Révision
          </h1>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono-num font-bold text-slate-600 dark:text-slate-300">
          <span>{completedCount}/{state.plannerTasks.length} validées</span>
          <span>·</span>
          <span>{totalMinutes} min restantes</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        <div className="lg:col-span-3 space-y-3">
          {state.plannerTasks.length === 0 ? (
            <div className="rounded-2xl p-6 text-center bg-white dark:bg-[#121436] border border-dashed border-slate-300 dark:border-[#343980] text-sm text-slate-500">
              Aucune session planifiée pour le moment. Ajoute ta prochaine mission ci-contre !
            </div>
          ) : (
            state.plannerTasks.map((task) => {
              const subj = getSubjectById(task.subjectId);
              return (
                <div
                  key={task.id}
                  className={`rounded-2xl p-4 border flex items-center justify-between gap-3 transition-colors ${
                    task.done
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800/50'
                      : 'bg-white dark:bg-[#121436] border-slate-200 dark:border-[#292E6B]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span
                      className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 ${
                        task.done
                          ? 'bg-emerald-400 border-slate-950 text-slate-950'
                          : 'border-slate-400 dark:border-indigo-400'
                      }`}
                    >
                      {task.done && <Check className="w-4 h-4 stroke-[3]" />}
                    </span>
                    <PlanetIcon subjectId={subj.id} size={32} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-indigo-600 dark:text-amber-300 font-mono-num">
                        {task.day} · {subj.name} · {task.durationMin} min
                      </p>
                      <p
                        className={`text-sm font-bold truncate ${
                          task.done
                            ? 'line-through text-slate-500 dark:text-slate-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!task.done && (
                      <button
                        type="button"
                        onClick={() => onLaunchSubjectQuiz(task.subjectId)}
                        title="Démarrer le quiz"
                        className="p-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 border border-slate-950 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label="Supprimer cette tâche"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 rounded-2xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4"
        >
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amber-500" />
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Nouvelle session
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <GalaxySelect
              label="Jour"
              value={day}
              onChange={setDay}
              searchable={false}
              options={DAYS.map((d) => ({
                value: d,
                label: d,
              }))}
            />
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Durée (min)
              </label>
              <input
                type="number"
                min={5}
                max={60}
                step={5}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) || 5)}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border-2 border-slate-950/25 dark:border-[#3A4096] text-sm font-mono-num font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <GalaxySelect
            label="Matière"
            value={subjectId}
            onChange={(val) => setSubjectId(val as SubjectId)}
            searchable={false}
            options={PLANET_SUBJECTS.map((s) => ({
              value: s.id,
              label: s.name,
              subtitle: s.subtitle,
              subjectId: s.id,
            }))}
          />

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Objectif
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Revoir les fractions et exercices"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="pop-btn w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter au planning</span>
          </button>
        </form>
      </div>
    </div>
  );
};
