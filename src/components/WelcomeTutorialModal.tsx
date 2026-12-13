import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Calendar,
  Check,
  Compass,
  Layers,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';

interface WelcomeTutorialModalProps {
  studentName: string;
  onFinish: () => void;
}

const TUTORIAL_STEPS = [
  {
    badge: 'Étape 1 sur 5',
    title: 'Bienvenue dans QuizFlash !',
    subtitle: '« Un univers à apprendre » de la 6e à la Terminale, 100 % gratuit.',
    icon: <Sparkles className="w-8 h-8 text-slate-950" />,
    iconBg: 'bg-amber-400',
    points: [
      'Plus de 200 000 questions officielles rangées par classe, matière et chapitre.',
      'La Révision intelligente repère tes points forts, tes erreurs et adapte la difficulté.',
      'Tes quiz et tes points te débloquent des objets gratuits dans la Boutique galactique !',
    ],
  },
  {
    badge: 'Étape 2 sur 5',
    title: 'Quiz & correction de tes erreurs',
    subtitle: 'Entraîne-toi sans stress avec des explications claires.',
    icon: <Brain className="w-8 h-8 text-slate-950" />,
    iconBg: 'bg-sky-300',
    points: [
      'Choisis ton niveau, ta matière, ton chapitre et le nombre de questions.',
      'Clique sur « Réviser mes erreurs » pour rejouer uniquement les questions manquées.',
      'Tu peux même télécharger tes matières pour réviser hors connexion (en voiture ou dans le bus).',
    ],
  },
  {
    badge: 'Étape 3 sur 5',
    title: 'Flashcards & Groupes personnalisés',
    subtitle: 'Mémorise vite avec la répétition espacée sans pénalité.',
    icon: <Layers className="w-8 h-8 text-slate-950" />,
    iconBg: 'bg-emerald-400',
    points: [
      'Crée tes propres groupes (ex : Vocabulaire anglais, Formules de maths, Contrôle de vendredi).',
      'Les cartes difficiles reviennent souvent, celles que tu connais s’espacent dans le temps.',
      'Aucune pénalité si tu fais une pause ! Tu peux aussi partager un groupe avec un ami accepté.',
    ],
  },
  {
    badge: 'Étape 4 sur 5',
    title: 'Galaxie & Boutique galactique gratuite',
    subtitle: 'Explore les planètes et décore ton espace avec tes points.',
    icon: <div className="flex items-center gap-1"><Compass className="w-6 h-6 text-slate-950" /><ShoppingBag className="w-5 h-5 text-slate-950" /></div>,
    iconBg: 'bg-violet-300',
    points: [
      'Chaque matière est une planète entourée de chapitres à explorer.',
      'Ouvre la Boutique galactique directement dans Galaxie pour équiper fusées, satellites et décors.',
      'Tout s’achète avec des points gagnés en révisant : aucun euro, aucun hasard.',
    ],
  },
  {
    badge: 'Étape 5 sur 5',
    title: 'Planning, Amis & Profil',
    subtitle: 'Organise ta semaine et révise à plusieurs en sécurité.',
    icon: <div className="flex items-center gap-1"><Calendar className="w-5 h-5 text-slate-950" /><Users className="w-5 h-5 text-slate-950" /><User className="w-5 h-5 text-slate-950" /></div>,
    iconBg: 'bg-orange-300',
    points: [
      'Ajoute tes amis avec ton code ami privé, crée des salons en direct ou partage tes flashcards.',
      'Retrouve tout ton historique de révisions et personnalise ton avatar dans Profil.',
      'Connecte un compte quand tu veux pour retrouver ta progression sur téléphone et ordinateur.',
    ],
  },
];

export const WelcomeTutorialModal: React.FC<WelcomeTutorialModalProps> = ({
  studentName,
  onFinish,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const current = TUTORIAL_STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tutoriel de bienvenue QuizFlash"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-3xl p-5 sm:p-7 bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_10px_0_#09091a] space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950">
            {current.badge}
          </span>
          <button
            type="button"
            onClick={onFinish}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-[#191D4D] text-slate-700 dark:text-slate-200 text-xs font-bold border border-slate-950/25 dark:border-[#3D449E] hover:border-slate-950 cursor-pointer"
          >
            <span>Passer</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="text-center space-y-3">
          <div
            className={`w-16 h-16 rounded-2xl ${current.iconBg} border-2 border-slate-950 shadow-[0_4px_0_#09091a] flex items-center justify-center mx-auto`}
          >
            {current.icon}
          </div>
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
              {isFirst && studentName && studentName !== 'Explorateur'
                ? `Bienvenue ${studentName} dans QuizFlash !`
                : current.title}
            </h2>
            <p className="text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-300">
              {current.subtitle}
            </p>
          </div>
        </div>

        <ul className="space-y-2.5">
          {current.points.map((point, idx) => (
            <li
              key={idx}
              className="p-3 rounded-2xl bg-white dark:bg-[#0D0F2B] border border-slate-950/15 dark:border-[#2C3174] flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              <span className="w-5 h-5 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-[11px] border border-slate-950 flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="leading-snug">{point}</span>
            </li>
          ))}
        </ul>

        {/* Step dots */}
        <div className="flex items-center justify-center gap-1.5">
          {TUTORIAL_STEPS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Étape ${idx + 1}`}
              onClick={() => setStepIndex(idx)}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                idx === stepIndex
                  ? 'w-7 bg-amber-400 border border-slate-950'
                  : 'w-2.5 bg-slate-300 dark:bg-[#2E347A]'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#191D4D] disabled:opacity-40 text-slate-900 dark:text-white text-sm font-bold border-2 border-slate-950/30 dark:border-[#3D449E] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Précédent</span>
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={onFinish}
              className="pop-btn flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.8]" />
              <span>C’est parti !</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setStepIndex((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))
              }
              className="pop-btn flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <span>Suivant</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
