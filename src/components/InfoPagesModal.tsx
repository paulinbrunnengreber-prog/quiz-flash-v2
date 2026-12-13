import React, { useState } from 'react';
import {
  CheckCircle2,
  FileText,
  HelpCircle,
  Lock,
  Mail,
  MessageSquare,
  Star,
  X,
} from 'lucide-react';
import { AppState, FeedbackReport } from '../types';
import { CloudReportItem } from '../services/firebaseService';

export type InfoPageKind =
  | 'feedback'
  | 'faq'
  | 'privacy'
  | 'legal'
  | 'contact';

interface InfoPagesModalProps {
  page: InfoPageKind;
  state: AppState;
  cloudReports?: CloudReportItem[];
  preFilledQuestionId?: string;
  onChangePage: (page: InfoPageKind) => void;
  onSubmitReport: (
    report: Omit<FeedbackReport, 'id' | 'status' | 'createdAt'>
  ) => Promise<void> | void;
  onClose: () => void;
}

export const InfoPagesModal: React.FC<InfoPagesModalProps> = ({
  page,
  state,
  cloudReports,
  preFilledQuestionId,
  onChangePage,
  onSubmitReport,
  onClose,
}) => {
  const [reportType, setReportType] = useState<FeedbackReport['type']>(
    preFilledQuestionId ? 'question' : 'bug'
  );
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState(
    preFilledQuestionId ? `Signalement question ${preFilledQuestionId}` : ''
  );
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const displayedReports: (FeedbackReport & { adminNote?: string })[] =
    cloudReports && cloudReports.length > 0 ? cloudReports : state.feedbackReports;

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSubmitReport({
        type: reportType,
        rating: reportType === 'review' ? rating : undefined,
        questionId: preFilledQuestionId,
        title: title.trim(),
        message: message.trim(),
      });
      setTitle('');
      setMessage('');
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const navItems: { id: InfoPageKind; label: string }[] = [
    { id: 'feedback', label: 'Avis & bugs' },
    { id: 'faq', label: 'À propos & FAQ' },
    { id: 'privacy', label: 'Confidentialité' },
    { id: 'legal', label: 'Mentions & CGU' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#3D4396] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#282D6B] flex items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onChangePage(item.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  page === item.id
                    ? 'bg-amber-400 text-slate-950 border border-slate-950'
                    : 'bg-slate-100 dark:bg-[#191C4A] text-slate-700 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm text-slate-700 dark:text-slate-200">
          {page === 'feedback' && (
            <div className="space-y-5">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-5 h-5 text-amber-500" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Avis, bugs et signalements
                </h2>
              </div>

              {submitted ? (
                <div className="rounded-xl p-5 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                  <p className="font-bold text-slate-900 dark:text-white">
                    Signalement enregistré !
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Tu peux suivre son statut ci-dessous.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs border-2 border-slate-950 cursor-pointer"
                  >
                    Nouveau message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReportSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'bug', label: 'Bug technique' },
                        { id: 'question', label: 'Question incorrecte' },
                        { id: 'feature', label: 'Idée / fonction' },
                        { id: 'review', label: 'Donner un avis' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setReportType(t.id)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold cursor-pointer ${
                          reportType === t.id
                            ? 'bg-violet-500 text-white border-2 border-slate-950'
                            : 'bg-slate-100 dark:bg-[#191C4A] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {reportType === 'review' && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold">Note :</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRating(n)}
                          aria-label={`${n} étoiles`}
                          className="cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              n <= rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-400'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={140}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Objet du signalement ou de l’avis"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                  />

                  <textarea
                    rows={3}
                    required
                    minLength={3}
                    maxLength={1200}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Explique clairement ce que tu as observé..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="pop-btn w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
                  >
                    {submitting ? 'Envoi en cours...' : 'Envoyer'}
                  </button>
                </form>
              )}

              {displayedReports.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-[#282D6B]">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Mes signalements suivis ({displayedReports.length})
                  </h3>
                  {displayedReports.map((rep) => (
                    <div
                      key={rep.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-bold text-slate-900 dark:text-white truncate">
                          {rep.title}
                        </p>
                        <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-700 dark:text-amber-300 font-bold shrink-0">
                          {rep.status}
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 truncate">
                        {rep.message}
                      </p>
                      {rep.adminNote && (
                        <p className="text-emerald-600 dark:text-emerald-300 font-semibold">
                          Réponse équipe : {rep.adminNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {page === 'faq' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  À propos & Questions fréquentes
                </h2>
              </div>
              <p>
                <strong>QuizFlash — Un univers à apprendre.</strong> Plateforme scolaire gratuite destinée aux élèves de la 6e à la terminale, construite autour des programmes français 2026-2027.
              </p>
              <div className="space-y-2.5">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                  <p className="font-bold text-slate-900 dark:text-white">
                    QuizFlash est-il vraiment gratuit ?
                  </p>
                  <p className="text-xs mt-1 text-slate-600 dark:text-slate-300">
                    Oui. Aucun abonnement, aucune option payante et aucun défi payant ne sont présents sur QuizFlash.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B]">
                  <p className="font-bold text-slate-900 dark:text-white">
                    Comment fonctionne la banque de 200 077 QCM ?
                  </p>
                  <p className="text-xs mt-1 text-slate-600 dark:text-slate-300">
                    Les questions sont découpées par niveau et par matière. Seul le lot nécessaire à ton quiz est téléchargé pour garantir une rapidité maximale sur téléphone.
                  </p>
                </div>
              </div>
            </div>
          )}

          {page === 'privacy' && (
            <div className="space-y-3 leading-relaxed">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-emerald-500" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Politique de confidentialité & Protection des mineurs (RGPD)
                </h2>
              </div>
              <p>
                QuizFlash s’adresse notamment à des collégiens et lycéens mineurs :
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-xs">
                <li>
                  <strong>Profils privés par défaut :</strong> aucune adresse e-mail n’est affichée publiquement et les ajouts d’amis se font uniquement par code privé.
                </li>
                <li>
                  <strong>Consentement parental :</strong> pour les élèves de moins de 15 ans en France, la création d’un compte cloud synchronisé nécessite l’accord d’un parent ou représentant légal.
                </li>
                <li>
                  <strong>Suppression & blocage :</strong> tu peux bloquer un contact ou supprimer l’ensemble de tes données depuis ton profil à tout moment.
                </li>
                <li>
                  <strong>Validation juridique requise :</strong> les coordonnées complètes de l’éditeur, du DPO éventuel et les mentions d’hébergement doivent être complétées et validées avant l’ouverture publique.
                </li>
              </ul>
            </div>
          )}

          {page === 'legal' && (
            <div className="space-y-3 leading-relaxed">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-amber-500" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Mentions légales & Conditions Générales d’Utilisation
                </h2>
              </div>
              <p className="text-xs">
                <strong>Nom du service :</strong> QuizFlash — « Un univers à apprendre. »
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 rounded-xl border border-amber-300 dark:border-amber-700">
                À compléter avant mise en ligne publique : identité complète de l’éditeur / responsable de publication, adresse postale ou professionnelle et coordonnées de l’hébergeur (conformément à la LCEN).
              </p>
              <p className="text-xs">
                <strong>CGU (résumé) :</strong> L’accès aux révisions est gratuit. Tout utilisateur s’engage à respecter les autres élèves dans les salons privés et à ne pas détourner le service.
              </p>
            </div>
          )}

          {page === 'contact' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <Mail className="w-5 h-5 text-indigo-400" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Contact
                </h2>
              </div>
              <p className="text-sm">
                Pour toute question pédagogique, demande liée aux données personnelles (RGPD) ou signalement, utilise l’onglet <strong>Avis & bugs</strong> ou écris à l’adresse administrateur du projet une fois publiée.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
