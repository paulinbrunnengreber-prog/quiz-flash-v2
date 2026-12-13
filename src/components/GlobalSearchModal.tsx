import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  Calendar,
  Compass,
  FolderOpen,
  Layers,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AppState,
  FlashcardGroup,
  LunarChapter,
  SubjectId,
} from '../types';
import { getSubjectById, PLANET_SUBJECTS } from '../data/curriculum';
import { BankCatalog, loadBankCatalog, SUBJECT_ID_TO_BANK_SLUG } from '../utils/questionBank';
import { GRADE_LABELS } from '../utils/storage';
import { PlanetIcon } from './PlanetIcons';

export interface GlobalSearchModalProps {
  state: AppState;
  acceptedFriends: { uid: string; name: string }[];
  onClose: () => void;
  onNavigateTab: (
    tab:
      | 'home'
      | 'quiz'
      | 'flashcards'
      | 'courses'
      | 'galaxy'
      | 'planning'
      | 'friends'
      | 'profile'
  ) => void;
  onOpenGalaxyChapter: (chapter: LunarChapter) => void;
  onOpenGalaxySubject: (subjectId: SubjectId) => void;
  onOpenGalaxyShop: () => void;
  onLaunchSubjectQuiz: (subjectId: SubjectId, chapterTitle?: string) => void;
  onOpenFlashcardsForGroup: (group: FlashcardGroup) => void;
  onLaunchWrongQuestionsQuiz: () => void;
}

interface SearchResultItem {
  id: string;
  category:
    | 'Matières'
    | 'Chapitres'
    | 'Flashcards'
    | 'Mes cours'
    | 'Amis'
    | 'Outils du site';
  title: string;
  subtitle: string;
  subjectId?: SubjectId;
  icon?: React.ReactNode;
  action: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  state,
  acceptedFriends,
  onClose,
  onNavigateTab,
  onOpenGalaxyChapter,
  onOpenGalaxySubject,
  onOpenGalaxyShop,
  onLaunchSubjectQuiz,
  onOpenFlashcardsForGroup,
  onLaunchWrongQuestionsQuiz,
}) => {
  const [query, setQuery] = useState('');
  const [catalog, setCatalog] = useState<BankCatalog | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    loadBankCatalog().then(setCatalog).catch(() => {});

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const allItems = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];

    // 1. Site features
    const unresolvedErrors = state.wrongQuestions.filter((w) => !w.resolved).length;
    const features: SearchResultItem[] = [
      {
        id: 'feat-quiz',
        category: 'Outils du site',
        title: 'Lancer un Quiz (200 000+ questions)',
        subtitle: 'Filtres par niveau, matière, chapitre et difficulté',
        icon: <Brain className="w-4 h-4 text-amber-500" />,
        action: () => {
          onNavigateTab('quiz');
          onClose();
        },
      },
      {
        id: 'feat-errors',
        category: 'Outils du site',
        title: `Réviser mes erreurs (${unresolvedErrors})`,
        subtitle: 'Quiz ciblé sur tes notions à consolider',
        icon: <Sparkles className="w-4 h-4 text-rose-500" />,
        action: () => {
          if (unresolvedErrors > 0) {
            onLaunchWrongQuestionsQuiz();
          } else {
            onNavigateTab('quiz');
          }
          onClose();
        },
      },
      {
        id: 'feat-shop',
        category: 'Outils du site',
        title: 'Boutique galactique gratuite',
        subtitle: `${state.shop.virtualPoints} pts disponibles · Fusées, satellites, skins`,
        icon: <ShoppingBag className="w-4 h-4 text-amber-500" />,
        action: () => {
          onOpenGalaxyShop();
          onClose();
        },
      },
      {
        id: 'feat-flashcards',
        category: 'Outils du site',
        title: 'Flashcards & répétition espacée',
        subtitle: 'Cartes à réviser aujourd’hui, groupes personnalisés et partage',
        icon: <Layers className="w-4 h-4 text-emerald-500" />,
        action: () => {
          onNavigateTab('flashcards');
          onClose();
        },
      },
      {
        id: 'feat-planning',
        category: 'Outils du site',
        title: 'Planning de révision hebdomadaire',
        subtitle: 'Organiser tes séances de la semaine',
        icon: <Calendar className="w-4 h-4 text-indigo-500" />,
        action: () => {
          onNavigateTab('planning');
          onClose();
        },
      },
      {
        id: 'feat-friends',
        category: 'Outils du site',
        title: 'Amis & défis multijoueurs',
        subtitle: 'Inviter par code ami, salons en direct, groupes partagés',
        icon: <Users className="w-4 h-4 text-violet-500" />,
        action: () => {
          onNavigateTab('friends');
          onClose();
        },
      },
      {
        id: 'feat-profile',
        category: 'Outils du site',
        title: 'Mon profil, historique & packs hors ligne',
        subtitle: 'Avatar, bannière, badges et historique complet',
        icon: <User className="w-4 h-4 text-cyan-500" />,
        action: () => {
          onNavigateTab('profile');
          onClose();
        },
      },
    ];
    items.push(...features);

    // 2. Subjects (Planets)
    PLANET_SUBJECTS.forEach((subj) => {
      items.push({
        id: `subj-${subj.id}`,
        category: 'Matières',
        title: subj.name,
        subtitle: `${subj.subtitle} · Explorer dans la galaxie`,
        subjectId: subj.id,
        action: () => {
          onOpenGalaxySubject(subj.id);
          onClose();
        },
      });

      // Curriculum chapters
      subj.chapters.forEach((ch) => {
        items.push({
          id: `chap-${ch.id}`,
          category: 'Chapitres',
          title: ch.title,
          subtitle: `${subj.name} · ${ch.subtitle}`,
          subjectId: subj.id,
          action: () => {
            onOpenGalaxyChapter(ch);
            onClose();
          },
        });
      });

      // Bank catalog chapters for current grade
      if (catalog) {
        const slug = SUBJECT_ID_TO_BANK_SLUG[subj.id];
        const gradeChapters = catalog.subjects[slug]?.grades[state.profile.grade]?.chapters ?? [];
        gradeChapters.forEach((bankCh) => {
          const alreadyListed = subj.chapters.some(
            (c) => c.title.toLowerCase() === bankCh.name.toLowerCase()
          );
          if (!alreadyListed) {
            items.push({
              id: `bank-${subj.id}-${bankCh.name}`,
              category: 'Chapitres',
              title: bankCh.name,
              subtitle: `${subj.name} (${GRADE_LABELS[state.profile.grade]}) · ${bankCh.count} questions`,
              subjectId: subj.id,
              action: () => {
                onLaunchSubjectQuiz(subj.id, bankCh.name);
                onClose();
              },
            });
          }
        });
      }
    });

    // 3. Flashcard groups & individual flashcards
    state.flashcardGroups.forEach((grp) => {
      const count = state.customFlashcards.filter((c) => c.groupId === grp.id).length;
      items.push({
        id: `fcgrp-${grp.id}`,
        category: 'Flashcards',
        title: grp.name,
        subtitle: `Groupe de flashcards · ${count} carte${count > 1 ? 's' : ''}`,
        subjectId: grp.subjectId,
        icon: <FolderOpen className="w-4 h-4 text-amber-500" />,
        action: () => {
          onOpenFlashcardsForGroup(grp);
          onClose();
        },
      });
    });

    state.customFlashcards.slice(0, 60).forEach((card) => {
      const grp = state.flashcardGroups.find((g) => g.id === card.groupId);
      items.push({
        id: `fc-${card.id}`,
        category: 'Flashcards',
        title: card.front,
        subtitle: `Réponse : ${card.back}${grp ? ` · ${grp.name}` : ''}`,
        subjectId: card.subjectId,
        action: () => {
          if (grp) {
            onOpenFlashcardsForGroup(grp);
          } else {
            onNavigateTab('flashcards');
          }
          onClose();
        },
      });
    });

    // 4. Imported Courses
    state.importedCourses.forEach((course) => {
      const subj = getSubjectById(course.subjectId);
      items.push({
        id: `course-${course.id}`,
        category: 'Mes cours',
        title: course.title,
        subtitle: `${subj.name} · Dossier ${course.folder}`,
        subjectId: course.subjectId,
        icon: <BookOpen className="w-4 h-4 text-violet-500" />,
        action: () => {
          onNavigateTab('courses');
          onClose();
        },
      });
    });

    // 5. Friends
    const friendNamesSeen = new Set<string>();
    acceptedFriends.forEach((f) => {
      friendNamesSeen.add(f.name.toLowerCase());
      items.push({
        id: `friend-cloud-${f.uid}`,
        category: 'Amis',
        title: f.name,
        subtitle: 'Ami connecté · Voir son profil ou lancer un défi',
        icon: <Users className="w-4 h-4 text-emerald-500" />,
        action: () => {
          onNavigateTab('friends');
          onClose();
        },
      });
    });
    state.friends
      .filter((f) => !f.blocked && !friendNamesSeen.has(f.name.toLowerCase()))
      .forEach((f) => {
        items.push({
          id: `friend-local-${f.id}`,
          category: 'Amis',
          title: f.name,
          subtitle: `Code ami ${f.friendCode}`,
          icon: <Users className="w-4 h-4 text-emerald-500" />,
          action: () => {
            onNavigateTab('friends');
            onClose();
          },
        });
      });

    return items;
  }, [
    state,
    catalog,
    acceptedFriends,
    onClose,
    onNavigateTab,
    onOpenGalaxyChapter,
    onOpenGalaxySubject,
    onOpenGalaxyShop,
    onLaunchSubjectQuiz,
    onOpenFlashcardsForGroup,
    onLaunchWrongQuestionsQuiz,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return allItems.slice(0, 14);
    }
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [allItems, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchResultItem[]>();
    filtered.forEach((item) => {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recherche globale QuizFlash"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 pt-10 sm:pt-16"
    >
      <div className="w-full max-w-2xl rounded-3xl bg-[#FFF8E7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_10px_0_#09091a] overflow-hidden flex flex-col max-h-[82vh]">
        {/* Search Input Header */}
        <div className="p-4 border-b-2 border-slate-950/15 dark:border-[#2C3174] flex items-center gap-3 bg-[#FFFDF5] dark:bg-[#0D0F2B]">
          <Search className="w-5 h-5 text-amber-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une matière, un chapitre, une flashcard, un cours, la boutique..."
            className="flex-1 bg-transparent text-sm sm:text-base font-bold text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Effacer
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la recherche"
            className="w-9 h-9 rounded-xl bg-[#EFE2BC] dark:bg-[#191D4D] border-2 border-slate-950 dark:border-[#3D449E] flex items-center justify-center text-slate-950 dark:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {filtered.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Compass className="w-8 h-8 text-amber-500 mx-auto" />
              <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                Aucun résultat pour « {query} »
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Essaie un nom de matière, un chapitre, un groupe de flashcards ou « boutique ».
              </p>
            </div>
          ) : (
            grouped.map(([category, items]) => (
              <div key={category} className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300 px-1">
                  {category}
                </p>
                <div className="space-y-1.5">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.action}
                      className="w-full p-3 rounded-2xl bg-white dark:bg-[#0D0F2B] hover:bg-amber-400/20 dark:hover:bg-[#1A1F54] border-2 border-slate-950/15 dark:border-[#2C3174] hover:border-slate-950 dark:hover:border-amber-400 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.subjectId ? (
                          <PlanetIcon subjectId={item.subjectId} size={30} />
                        ) : (
                          <span className="w-8 h-8 rounded-xl bg-[#EFE2BC] dark:bg-[#191D4D] border border-slate-950/20 flex items-center justify-center shrink-0">
                            {item.icon}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-950 dark:group-hover:text-amber-300 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-slate-950/10 dark:border-[#2C3174] bg-[#EFE2BC]/60 dark:bg-[#0D0F2B] flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400">
          <span>Astuce : appuie sur Ctrl+K (ou Cmd+K) pour ouvrir vite la recherche</span>
          <span>Échap pour fermer</span>
        </div>
      </div>
    </div>
  );
};
