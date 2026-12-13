import React from 'react';
import {
  BookOpen,
  Brain,
  Calculator,
  FlaskConical,
  Globe,
  Languages,
  Music,
  Rocket,
  Sparkles,
  Star,
} from 'lucide-react';
import { FlashcardGroupColorId, FlashcardGroupIconId, SubjectId } from '../types';

export interface GroupColorTheme {
  id: FlashcardGroupColorId;
  label: string;
  swatchClass: string;
  cardBgClass: string;
  badgeBgClass: string;
  iconBgClass: string;
  progressClass: string;
}

export const GROUP_COLOR_THEMES: GroupColorTheme[] = [
  {
    id: 'amber',
    label: 'Jaune Solaire',
    swatchClass: 'bg-amber-400',
    cardBgClass:
      'bg-[#FEF3C7] dark:bg-[#231D10] border-slate-950 dark:border-amber-400',
    badgeBgClass: 'bg-amber-400 text-slate-950',
    iconBgClass: 'bg-amber-400 text-slate-950',
    progressClass: 'bg-amber-500',
  },
  {
    id: 'cream',
    label: 'Crème Pop',
    swatchClass: 'bg-[#EFE2BC]',
    cardBgClass:
      'bg-[#FFF8E7] dark:bg-[#191D4D] border-slate-950 dark:border-[#FDE68A]',
    badgeBgClass: 'bg-[#EFE2BC] text-slate-950',
    iconBgClass: 'bg-[#EFE2BC] text-slate-950',
    progressClass: 'bg-amber-400',
  },
  {
    id: 'sky',
    label: 'Bleu Comète',
    swatchClass: 'bg-sky-400',
    cardBgClass:
      'bg-sky-50 dark:bg-[#102242] border-slate-950 dark:border-sky-400',
    badgeBgClass: 'bg-sky-400 text-slate-950',
    iconBgClass: 'bg-sky-400 text-slate-950',
    progressClass: 'bg-sky-500',
  },
  {
    id: 'emerald',
    label: 'Vert Orbite',
    swatchClass: 'bg-emerald-400',
    cardBgClass:
      'bg-emerald-50 dark:bg-[#0D2722] border-slate-950 dark:border-emerald-400',
    badgeBgClass: 'bg-emerald-400 text-slate-950',
    iconBgClass: 'bg-emerald-400 text-slate-950',
    progressClass: 'bg-emerald-500',
  },
  {
    id: 'violet',
    label: 'Violet Nébuleuse',
    swatchClass: 'bg-violet-400',
    cardBgClass:
      'bg-violet-50 dark:bg-[#1F1746] border-slate-950 dark:border-violet-400',
    badgeBgClass: 'bg-violet-400 text-slate-950',
    iconBgClass: 'bg-violet-400 text-slate-950',
    progressClass: 'bg-violet-500',
  },
  {
    id: 'rose',
    label: 'Rose Supernova',
    swatchClass: 'bg-rose-400',
    cardBgClass:
      'bg-rose-50 dark:bg-[#2C142B] border-slate-950 dark:border-rose-400',
    badgeBgClass: 'bg-rose-400 text-slate-950',
    iconBgClass: 'bg-rose-400 text-slate-950',
    progressClass: 'bg-rose-500',
  },
  {
    id: 'orange',
    label: 'Orange Mars',
    swatchClass: 'bg-orange-400',
    cardBgClass:
      'bg-orange-50 dark:bg-[#2B1910] border-slate-950 dark:border-orange-400',
    badgeBgClass: 'bg-orange-400 text-slate-950',
    iconBgClass: 'bg-orange-400 text-slate-950',
    progressClass: 'bg-orange-500',
  },
  {
    id: 'indigo',
    label: 'Indigo Cosmos',
    swatchClass: 'bg-indigo-400',
    cardBgClass:
      'bg-indigo-50 dark:bg-[#14194A] border-slate-950 dark:border-indigo-400',
    badgeBgClass: 'bg-indigo-400 text-white',
    iconBgClass: 'bg-indigo-400 text-white',
    progressClass: 'bg-indigo-500',
  },
];

export interface GroupIconOption {
  id: FlashcardGroupIconId;
  label: string;
}

export const GROUP_ICON_OPTIONS: GroupIconOption[] = [
  { id: 'sparkles', label: 'Étoiles' },
  { id: 'book', label: 'Cours' },
  { id: 'calculator', label: 'Maths' },
  { id: 'globe', label: 'Géo / Histoire' },
  { id: 'flask', label: 'Sciences' },
  { id: 'languages', label: 'Langues' },
  { id: 'rocket', label: 'Fusée' },
  { id: 'star', label: 'Contrôle' },
  { id: 'brain', label: 'Mémoire' },
  { id: 'music', label: 'Arts' },
];

export function getGroupColorTheme(colorId?: FlashcardGroupColorId): GroupColorTheme {
  return (
    GROUP_COLOR_THEMES.find((c) => c.id === colorId) ?? GROUP_COLOR_THEMES[0]
  );
}

export function renderGroupIcon(
  iconId: FlashcardGroupIconId | undefined,
  className = 'w-5 h-5'
): React.ReactNode {
  switch (iconId) {
    case 'book':
      return React.createElement(BookOpen, { className });
    case 'calculator':
      return React.createElement(Calculator, { className });
    case 'globe':
      return React.createElement(Globe, { className });
    case 'flask':
      return React.createElement(FlaskConical, { className });
    case 'languages':
      return React.createElement(Languages, { className });
    case 'rocket':
      return React.createElement(Rocket, { className });
    case 'star':
      return React.createElement(Star, { className });
    case 'brain':
      return React.createElement(Brain, { className });
    case 'music':
      return React.createElement(Music, { className });
    case 'sparkles':
    default:
      return React.createElement(Sparkles, { className });
  }
}

export function defaultColorForSubject(subjectId: SubjectId): FlashcardGroupColorId {
  switch (subjectId) {
    case 'maths':
      return 'amber';
    case 'francais':
      return 'rose';
    case 'histoire-geo':
      return 'orange';
    case 'svt':
      return 'emerald';
    case 'anglais':
      return 'sky';
    case 'physique-chimie':
      return 'violet';
    default:
      return 'amber';
  }
}

export function defaultIconForSubject(subjectId: SubjectId): FlashcardGroupIconId {
  switch (subjectId) {
    case 'maths':
      return 'calculator';
    case 'francais':
      return 'book';
    case 'histoire-geo':
      return 'globe';
    case 'svt':
      return 'sparkles';
    case 'anglais':
      return 'languages';
    case 'physique-chimie':
      return 'flask';
    default:
      return 'sparkles';
  }
}
