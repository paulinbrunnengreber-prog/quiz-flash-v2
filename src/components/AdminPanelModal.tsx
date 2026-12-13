import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Database,
  Flag,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { FeedbackReport, GradeLevel } from '../types';
import { ALL_GRADES, GRADE_LABELS } from '../utils/storage';
import {
  CloudCustomQuestion,
  CloudReportItem,
  deleteAdminCustomQuestion,
  deleteAdminReport,
  deleteAdminUserRecord,
  fetchAdminDashboardData,
  updateAdminReportStatus,
  upsertAdminCustomQuestion,
} from '../services/firebaseService';
import { GalaxySelect } from './GalaxySelect';

interface AdminPanelModalProps {
  adminUid: string;
  adminEmail: string;
  onQuestionsChanged: () => Promise<void>;
  onClose: () => void;
}

type AdminTab = 'stats' | 'reports' | 'questions' | 'users';

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  adminUid,
  adminEmail,
  onQuestionsChanged,
  onClose,
}) => {
  const [tab, setTab] = useState<AdminTab>('stats');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [counts, setCounts] = useState({ users: 0, reports: 0, customQuestions: 0 });
  const [users, setUsers] = useState<
    { uid: string; displayName: string; grade: GradeLevel; xp: number; friendCode: string }[]
  >([]);
  const [reports, setReports] = useState<CloudReportItem[]>([]);
  const [customQuestions, setCustomQuestions] = useState<CloudCustomQuestion[]>([]);

  // Question editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [qGrade, setQGrade] = useState<GradeLevel>('6e');
  const [qSubject, setQSubject] = useState('mathematiques');
  const [qChapter, setQChapter] = useState('');
  const [qDifficulty, setQDifficulty] = useState<'facile' | 'moyen' | 'difficile'>('moyen');
  const [qPrompt, setQPrompt] = useState('');
  const [qChoice0, setQChoice0] = useState('');
  const [qChoice1, setQChoice1] = useState('');
  const [qChoice2, setQChoice2] = useState('');
  const [qChoice3, setQChoice3] = useState('');
  const [qAnswer, setQAnswer] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [qPublished, setQPublished] = useState(true);

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetchAdminDashboardData();
      setCounts(res.counts);
      setUsers(res.users);
      setReports(res.reports);
      setCustomQuestions(res.customQuestions);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Accès refusé ou erreur lors du chargement administrateur.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qPrompt.trim() || !qChoice0.trim() || !qChoice1.trim()) return;
    await upsertAdminCustomQuestion(adminUid, editingId, {
      grade: qGrade,
      subject: qSubject.trim() || 'mathematiques',
      chapter: qChapter.trim() || 'Général',
      difficulty: qDifficulty,
      prompt: qPrompt.trim(),
      choices: [
        qChoice0.trim(),
        qChoice1.trim(),
        qChoice2.trim() || 'Autre réponse C',
        qChoice3.trim() || 'Autre réponse D',
      ],
      answer: qAnswer,
      explanation: qExplanation.trim(),
      published: qPublished,
    });
    setEditingId(null);
    setQPrompt('');
    setQChoice0('');
    setQChoice1('');
    setQChoice2('');
    setQChoice3('');
    setQExplanation('');
    await onQuestionsChanged();
    await loadData();
  };

  const handleEditQuestion = (q: CloudCustomQuestion) => {
    setEditingId(q.id);
    setQGrade(q.grade);
    setQSubject(q.subject);
    setQChapter(q.chapter);
    setQDifficulty(q.difficulty);
    setQPrompt(q.prompt);
    setQChoice0(q.choices[0] ?? '');
    setQChoice1(q.choices[1] ?? '');
    setQChoice2(q.choices[2] ?? '');
    setQChoice3(q.choices[3] ?? '');
    setQAnswer(q.answer);
    setQExplanation(q.explanation);
    setQPublished(q.published);
    setTab('questions');
  };

  const handleReportUpdate = async (
    repId: string,
    status: FeedbackReport['status']
  ) => {
    await updateAdminReportStatus(repId, status, noteDrafts[repId] ?? '');
    await loadData();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282D6B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Espace Administrateur QuizFlash
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Vérifié côté serveur · {adminEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="p-2 rounded-lg bg-slate-100 dark:bg-[#191C4A] text-slate-700 dark:text-slate-200 cursor-pointer"
              title="Actualiser"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Nav */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-[#282D6B] flex flex-wrap gap-2 bg-slate-50 dark:bg-[#0E102C]">
          {(
            [
              { id: 'stats', label: 'Statistiques', icon: <BarChart3 className="w-3.5 h-3.5" /> },
              {
                id: 'reports',
                label: `Signalements (${counts.reports})`,
                icon: <Flag className="w-3.5 h-3.5" />,
              },
              {
                id: 'questions',
                label: `Questions (${counts.customQuestions})`,
                icon: <BookOpenCheck className="w-3.5 h-3.5" />,
              },
              {
                id: 'users',
                label: `Comptes (${counts.users})`,
                icon: <Users className="w-3.5 h-3.5" />,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                tab === t.id
                  ? 'bg-amber-400 text-slate-950 border border-slate-950'
                  : 'bg-white dark:bg-[#191C4A] text-slate-700 dark:text-slate-200'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700 text-xs text-rose-800 dark:text-rose-200">
              {errorMsg}
            </div>
          )}

          {tab === 'stats' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                  <p className="text-xs text-slate-500">Utilisateurs inscrits</p>
                  <p className="text-2xl font-extrabold font-mono-num text-indigo-600 dark:text-indigo-300">
                    {counts.users}
                  </p>
                </div>
                <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                  <p className="text-xs text-slate-500">Signalements reçus</p>
                  <p className="text-2xl font-extrabold font-mono-num text-amber-600 dark:text-amber-300">
                    {counts.reports}
                  </p>
                </div>
                <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                  <p className="text-xs text-slate-500">Ajouts / correctifs</p>
                  <p className="text-2xl font-extrabold font-mono-num text-emerald-600 dark:text-emerald-400">
                    {counts.customQuestions}
                  </p>
                </div>
                <div className="rounded-xl p-4 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                  <p className="text-xs text-slate-500">Banque locale QCM</p>
                  <p className="text-2xl font-extrabold font-mono-num text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Database className="w-4 h-4 text-amber-500" />
                    200 077
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Les ajouts et correctifs publiés dans « Questions » sont automatiquement injectés dans les quiz correspondants sans recharger les 200 077 questions.
              </p>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <p className="text-xs text-slate-500">Aucun signalement enregistré.</p>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="rounded-xl p-4 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="px-2 py-0.5 rounded bg-violet-500/20 text-violet-600 dark:text-violet-300 font-bold uppercase mr-2">
                          {rep.type}
                        </span>
                        <strong className="text-sm text-slate-900 dark:text-white">
                          {rep.title}
                        </strong>
                        <p className="text-slate-500 mt-0.5">
                          Par {rep.authorName} ({rep.authorUid.slice(0, 8)})
                          {rep.questionId ? ` · Question : ${rep.questionId}` : ''}
                          {rep.rating ? ` · Note ${rep.rating}/5` : ''}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-amber-400/20 text-amber-700 dark:text-amber-300 font-bold">
                        {rep.status}
                      </span>
                    </div>

                    <p className="text-slate-700 dark:text-slate-200">{rep.message}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={noteDrafts[rep.id] ?? rep.adminNote ?? ''}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [rep.id]: e.target.value }))
                        }
                        placeholder="Note admin visible par l’élève..."
                        className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-white dark:bg-[#13153A] border border-slate-300 dark:border-[#32377A]"
                      />
                      <button
                        type="button"
                        onClick={() => handleReportUpdate(rep.id, 'en_cours')}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-500 text-white font-bold cursor-pointer"
                      >
                        En cours
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReportUpdate(rep.id, 'resolu')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Résolu
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAdminReport(rep.id);
                          await loadData();
                        }}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'questions' && (
            <div className="space-y-5">
              <form
                onSubmit={handleSaveQuestion}
                className="rounded-xl p-4 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-amber-500" />
                    <span>
                      {editingId
                        ? `Modifier la question (${editingId})`
                        : 'Ajouter une nouvelle question / correction'}
                    </span>
                  </h3>
                  {editingId && (
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="text-xs underline text-slate-500 cursor-pointer"
                    >
                      Annuler l’édition
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <GalaxySelect
                    ariaLabel="Niveau scolaire"
                    value={qGrade}
                    onChange={(val) => setQGrade(val as GradeLevel)}
                    compact
                    searchable={false}
                    options={ALL_GRADES.map((g) => ({
                      value: g,
                      label: GRADE_LABELS[g],
                    }))}
                  />
                  <input
                    type="text"
                    required
                    value={qSubject}
                    onChange={(e) => setQSubject(e.target.value)}
                    placeholder="Slug matière (ex: mathematiques)"
                    className="px-3 py-2 rounded-xl bg-white dark:bg-[#13153A] border border-slate-300 dark:border-[#32377A]"
                  />
                  <input
                    type="text"
                    required
                    value={qChapter}
                    onChange={(e) => setQChapter(e.target.value)}
                    placeholder="Chapitre"
                    className="px-3 py-2 rounded-xl bg-white dark:bg-[#13153A] border border-slate-300 dark:border-[#32377A]"
                  />
                  <GalaxySelect
                    ariaLabel="Difficulté"
                    value={qDifficulty}
                    onChange={(val) =>
                      setQDifficulty(val as 'facile' | 'moyen' | 'difficile')
                    }
                    compact
                    searchable={false}
                    options={[
                      { value: 'facile', label: 'Facile' },
                      { value: 'moyen', label: 'Moyen' },
                      { value: 'difficile', label: 'Difficile' },
                    ]}
                  />
                </div>

                <input
                  type="text"
                  required
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Énoncé de la question"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#13153A] border border-slate-300 dark:border-[#32377A]"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[qChoice0, qChoice1, qChoice2, qChoice3].map((val, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correct-choice"
                        checked={qAnswer === idx}
                        onChange={() => setQAnswer(idx)}
                      />
                      <input
                        type="text"
                        required
                        value={val}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (idx === 0) setQChoice0(v);
                          if (idx === 1) setQChoice1(v);
                          if (idx === 2) setQChoice2(v);
                          if (idx === 3) setQChoice3(v);
                        }}
                        placeholder={`Réponse ${String.fromCharCode(65 + idx)}`}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#13153A] border border-slate-300 dark:border-[#32377A]"
                      />
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Explication pédagogique"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#13153A] border border-slate-300 dark:border-[#32377A]"
                />

                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={qPublished}
                      onChange={(e) => setQPublished(e.target.checked)}
                    />
                    <span>Publiée immédiatement dans les quiz</span>
                  </label>
                  <button
                    type="submit"
                    className="pop-btn px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold border-2 border-slate-950 cursor-pointer"
                  >
                    {editingId ? 'Mettre à jour' : 'Enregistrer la question'}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {customQuestions.map((cq) => (
                  <div
                    key={cq.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        [{cq.grade} · {cq.subject}] {cq.prompt}
                      </p>
                      <p className="text-slate-500">
                        {cq.chapter} · {cq.published ? 'Publiée' : 'Brouillon'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditQuestion(cq)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-500 font-bold cursor-pointer"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAdminCustomQuestion(cq.id);
                          await onQuestionsChanged();
                          await loadData();
                        }}
                        className="p-1.5 rounded-lg text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-2 text-xs">
              {users.map((u) => (
                <div
                  key={u.uid}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {u.displayName} · {u.grade} · {u.xp} XP
                    </p>
                    <p className="font-mono-num text-slate-500">
                      {u.friendCode} · {u.uid}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteAdminUserRecord(u.uid);
                      await loadData();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Modérer</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
