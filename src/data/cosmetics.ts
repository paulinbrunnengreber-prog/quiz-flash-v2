import {
  AppState,
  ProfileCustomization,
  ProfilePrivacySettings,
  SubjectId,
} from '../types';
import { PLANET_SUBJECTS } from './curriculum';

export interface UnlockRequirement {
  type: 'free' | 'quizzes' | 'xp' | 'flashcards' | 'planets' | 'shop';
  count: number;
  label: string;
  shopItemId?: string;
}

export interface AvatarPreset {
  id: string;
  name: string;
  category: 'astronaute' | 'extraterrestre' | 'robot' | 'planete' | 'fusee';
  bg: string;
  accent: string;
  unlock: UnlockRequirement;
}

export interface AvatarFramePreset {
  id: string;
  name: string;
  ringClass: string;
  unlock: UnlockRequirement;
}

export interface ProfileBorderPreset {
  id: string;
  name: string;
  cardBorderClass: string;
  unlock: UnlockRequirement;
}

export interface BannerPreset {
  id: string;
  name: string;
  kind: 'gradient' | 'space';
  style: string;
  unlock: UnlockRequirement;
}

export interface ProfileBgPreset {
  id: string;
  name: string;
  bgClass: string;
  unlock: UnlockRequirement;
}

export interface SpatialTitlePreset {
  id: string;
  label: string;
  unlock: UnlockRequirement;
}

export interface ProgressionBadge {
  id: string;
  name: string;
  description: string;
  emoji: string;
  accentClass: string;
  unlock: UnlockRequirement;
}

export const DEFAULT_PRIVACY_SETTINGS: ProfilePrivacySettings = {
  showBio: false,
  showGrade: false,
  showFavoriteSubjects: false,
  showStats: false,
  showBadges: false,
  showUnlockedPlanets: false,
  showTitleAndEmoji: false,
};

export const DEFAULT_PROFILE_CUSTOMIZATION: ProfileCustomization = {
  avatarMode: 'preset',
  avatarPresetId: 'astronaut-solar',
  avatarFrameId: 'classic-black',
  bannerMode: 'preset',
  bannerPresetId: 'space-nebula',
  profileBorderId: 'pop-ink',
  profileBgId: 'cream-pop',
  bio: '',
  favoriteEmoji: '🚀',
  customTitle: '',
  favoriteSubjects: [],
  equippedBadgeIds: ['first-mission'],
  visualEffectsEnabled: true,
  privacy: { ...DEFAULT_PRIVACY_SETTINGS },
};

export const FAVORITE_EMOJIS = [
  '🚀',
  '🌟',
  '🪐',
  '👾',
  '🤖',
  '🧑‍🚀',
  '☄️',
  '🌙',
  '⚡',
  '📚',
  '🧠',
  '🎯',
  '🦊',
  '🐉',
];

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'astronaut-solar',
    name: 'Astronaute Solaire',
    category: 'astronaute',
    bg: '#FBBF24',
    accent: '#1E1B4B',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'alien-comet',
    name: 'Alien Comète',
    category: 'extraterrestre',
    bg: '#34D399',
    accent: '#064E3B',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'robot-nova',
    name: 'Robot Nova',
    category: 'robot',
    bg: '#38BDF8',
    accent: '#0F172A',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'planet-saturn',
    name: 'Planète Saturne',
    category: 'planete',
    bg: '#EFE2BC',
    accent: '#D97706',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'rocket-pop',
    name: 'Fusée Galaxy Pop',
    category: 'fusee',
    bg: '#FB7185',
    accent: '#FFF8E7',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'astronaut-nebula',
    name: 'Astronaute Stellaire',
    category: 'astronaute',
    bg: '#A78BFA',
    accent: '#FDE047',
    unlock: { type: 'quizzes', count: 3, label: '3 quiz terminés' },
  },
  {
    id: 'alien-galaxy',
    name: 'Alien Nébuleuse',
    category: 'extraterrestre',
    bg: '#F472B6',
    accent: '#311042',
    unlock: { type: 'flashcards', count: 5, label: '5 flashcards maîtrisées' },
  },
  {
    id: 'robot-quantum',
    name: 'Robot Quantique',
    category: 'robot',
    bg: '#FDE047',
    accent: '#312E81',
    unlock: { type: 'xp', count: 300, label: '300 XP cumulés' },
  },
  {
    id: 'planet-cosmos',
    name: 'Planète Anneau d’Or',
    category: 'planete',
    bg: '#818CF8',
    accent: '#FBBF24',
    unlock: { type: 'planets', count: 3, label: '3 planètes explorées' },
  },
  {
    id: 'rocket-supernova',
    name: 'Fusée Supernova',
    category: 'fusee',
    bg: '#F59E0B',
    accent: '#09091A',
    unlock: { type: 'quizzes', count: 5, label: '5 quiz terminés' },
  },
  {
    id: 'astronaut-gold-shop',
    name: 'Commandant Solaire',
    category: 'astronaute',
    bg: '#FACC15',
    accent: '#09091A',
    unlock: {
      type: 'shop',
      count: 120,
      label: 'Boutique galactique · 120 pts',
      shopItemId: 'shop-avatar-commander',
    },
  },
  {
    id: 'alien-prism-shop',
    name: 'Visiteur Prisme',
    category: 'extraterrestre',
    bg: '#22D3EE',
    accent: '#1E1B4B',
    unlock: {
      type: 'shop',
      count: 140,
      label: 'Boutique galactique · 140 pts',
      shopItemId: 'shop-avatar-prism',
    },
  },
];

export const AVATAR_FRAME_PRESETS: AvatarFramePreset[] = [
  {
    id: 'classic-black',
    name: 'Contour Noir Pop',
    ringClass: 'ring-4 ring-slate-950 dark:ring-amber-400',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'solar-gold',
    name: 'Anneau Jaune Solaire',
    ringClass: 'ring-4 ring-amber-400 shadow-[0_0_0_3px_#09091a]',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'cream-halo',
    name: 'Halo Crème',
    ringClass: 'ring-4 ring-[#EFE2BC] shadow-[0_0_0_3px_#09091a]',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'emerald-orbit',
    name: 'Orbite Émeraude',
    ringClass: 'ring-4 ring-emerald-400 shadow-[0_0_0_3px_#09091a]',
    unlock: { type: 'flashcards', count: 5, label: '5 flashcards maîtrisées' },
  },
  {
    id: 'violet-nova',
    name: 'Éclat Nébuleuse',
    ringClass: 'ring-4 ring-violet-400 shadow-[0_0_0_3px_#09091a]',
    unlock: { type: 'quizzes', count: 3, label: '3 quiz terminés' },
  },
  {
    id: 'supernova-prism',
    name: 'Couronne Supernova',
    ringClass:
      'ring-4 ring-amber-300 shadow-[0_0_0_3px_#09091a,0_0_18px_rgba(251,191,36,0.55)]',
    unlock: { type: 'xp', count: 500, label: '500 XP cumulés' },
  },
  {
    id: 'shop-comet-ring',
    name: 'Cadre Comète Cyan',
    ringClass:
      'ring-4 ring-cyan-400 shadow-[0_0_0_3px_#09091a,0_0_16px_rgba(34,211,238,0.5)]',
    unlock: {
      type: 'shop',
      count: 100,
      label: 'Boutique galactique · 100 pts',
      shopItemId: 'shop-frame-comet',
    },
  },
];

export const PROFILE_BORDER_PRESETS: ProfileBorderPreset[] = [
  {
    id: 'pop-ink',
    name: 'Noir Pop',
    cardBorderClass: 'border-2 border-slate-950 dark:border-amber-400',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'solar-amber',
    name: 'Or Solaire',
    cardBorderClass: 'border-[3px] border-amber-400 shadow-[0_6px_0_#09091a]',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'sky-comet',
    name: 'Comète Bleue',
    cardBorderClass: 'border-[3px] border-sky-400 shadow-[0_6px_0_#0c4a6e]',
    unlock: { type: 'quizzes', count: 3, label: '3 quiz terminés' },
  },
  {
    id: 'emerald-aurora',
    name: 'Aurore Émeraude',
    cardBorderClass: 'border-[3px] border-emerald-400 shadow-[0_6px_0_#064e3b]',
    unlock: { type: 'flashcards', count: 10, label: '10 flashcards maîtrisées' },
  },
];

export const BANNER_PRESETS: BannerPreset[] = [
  {
    id: 'space-nebula',
    name: 'Nébuleuse Galaxy Pop',
    kind: 'space',
    style:
      'radial-gradient(circle at 20% 30%, rgba(251,191,36,0.45), transparent 45%), radial-gradient(circle at 80% 25%, rgba(167,139,250,0.45), transparent 50%), linear-gradient(135deg, #13153A 0%, #1E2464 55%, #2D1E5F 100%)',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'grad-solar-cream',
    name: 'Soleil & Crème',
    kind: 'gradient',
    style: 'linear-gradient(135deg, #FBBF24 0%, #FDE68A 48%, #EFE2BC 100%)',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'grad-sunset-comet',
    name: 'Comète Dorée',
    kind: 'gradient',
    style: 'linear-gradient(125deg, #F59E0B 0%, #FB7185 52%, #7C3AED 100%)',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'space-saturn',
    name: 'Horizon de Saturne',
    kind: 'space',
    style:
      'radial-gradient(circle at 75% 45%, rgba(253,224,71,0.55), transparent 36%), radial-gradient(circle at 22% 70%, rgba(56,189,248,0.35), transparent 45%), linear-gradient(135deg, #090A1E 0%, #162454 60%, #1F1246 100%)',
    unlock: { type: 'quizzes', count: 2, label: '2 quiz terminés' },
  },
  {
    id: 'space-aurora',
    name: 'Aurore Boréale',
    kind: 'space',
    style:
      'radial-gradient(circle at 30% 20%, rgba(52,211,153,0.45), transparent 48%), radial-gradient(circle at 75% 65%, rgba(56,189,248,0.4), transparent 45%), linear-gradient(135deg, #0B132B 0%, #1C2541 55%, #113B47 100%)',
    unlock: { type: 'flashcards', count: 5, label: '5 flashcards maîtrisées' },
  },
  {
    id: 'space-supernova',
    name: 'Supernova Stellaire',
    kind: 'space',
    style:
      'radial-gradient(circle at 50% 45%, rgba(251,191,36,0.65), transparent 42%), radial-gradient(circle at 18% 30%, rgba(244,114,182,0.45), transparent 46%), linear-gradient(135deg, #1E1B4B 0%, #311042 52%, #0F172A 100%)',
    unlock: { type: 'xp', count: 400, label: '400 XP cumulés' },
  },
  {
    id: 'space-eclipse-shop',
    name: 'Éclipse Dorée',
    kind: 'space',
    style:
      'radial-gradient(circle at 60% 42%, rgba(250,204,21,0.68), rgba(245,158,11,0.18) 28%, transparent 50%), linear-gradient(135deg, #09091A 0%, #24194A 52%, #3B185F 100%)',
    unlock: {
      type: 'shop',
      count: 150,
      label: 'Boutique galactique · 150 pts',
      shopItemId: 'shop-banner-eclipse',
    },
  },
];

export const PROFILE_BG_PRESETS: ProfileBgPreset[] = [
  {
    id: 'cream-pop',
    name: 'Crème Solaire',
    bgClass: 'bg-[#FFF8E7] dark:bg-[#13153A]',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'warm-parchment',
    name: 'Sable d’Or',
    bgClass: 'bg-[#EFE2BC] dark:bg-[#191C4A]',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'starlight-tint',
    name: 'Brume Étoilée',
    bgClass:
      'bg-gradient-to-br from-[#FFF8E7] via-[#FEF3C7] to-[#E0E7FF] dark:from-[#13153A] dark:via-[#191D52] dark:to-[#1E1B4B]',
    unlock: { type: 'quizzes', count: 2, label: '2 quiz terminés' },
  },
  {
    id: 'cosmic-emerald',
    name: 'Reflet Galactique',
    bgClass:
      'bg-gradient-to-br from-[#ECFDF5] via-[#FFF8E7] to-[#FEF3C7] dark:from-[#0F2438] dark:via-[#13153A] dark:to-[#1F1A48]',
    unlock: { type: 'xp', count: 300, label: '300 XP cumulés' },
  },
];

export const SPATIAL_TITLES: SpatialTitlePreset[] = [
  {
    id: 'explorateur',
    label: 'Explorateur Galactique',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'chasseur-etoiles',
    label: 'Chasseur d’Étoiles',
    unlock: { type: 'free', count: 0, label: 'Débloqué' },
  },
  {
    id: 'pilote-nebuleuse',
    label: 'Pilote de Nébuleuse',
    unlock: { type: 'quizzes', count: 2, label: '2 quiz terminés' },
  },
  {
    id: 'maitre-cartes',
    label: 'Maître des Flashcards',
    unlock: { type: 'flashcards', count: 8, label: '8 flashcards maîtrisées' },
  },
  {
    id: 'gardien-galaxie',
    label: 'Gardien de la Galaxie',
    unlock: { type: 'xp', count: 500, label: '500 XP cumulés' },
  },
  {
    id: 'navigateur-solaire',
    label: 'Navigateur Solaire',
    unlock: {
      type: 'shop',
      count: 90,
      label: 'Boutique galactique · 90 pts',
      shopItemId: 'shop-title-navigator',
    },
  },
  {
    id: 'architecte-cosmos',
    label: 'Architecte du Cosmos',
    unlock: {
      type: 'shop',
      count: 160,
      label: 'Boutique galactique · 160 pts',
      shopItemId: 'shop-title-architect',
    },
  },
];

export const PROGRESSION_BADGES: ProgressionBadge[] = [
  {
    id: 'first-mission',
    name: 'Première Orbite',
    description: 'Terminer au moins 1 quiz',
    emoji: '🛰️',
    accentClass: 'bg-amber-400 text-slate-950',
    unlock: { type: 'quizzes', count: 1, label: '1 quiz terminé' },
  },
  {
    id: 'quiz-explorer',
    name: 'Pilote Régulier',
    description: 'Terminer 5 quiz scolaires',
    emoji: '🚀',
    accentClass: 'bg-sky-400 text-slate-950',
    unlock: { type: 'quizzes', count: 5, label: '5 quiz terminés' },
  },
  {
    id: 'flashcard-spark',
    name: 'Mémoire Éclair',
    description: 'Maîtriser 5 flashcards',
    emoji: '⚡',
    accentClass: 'bg-emerald-400 text-slate-950',
    unlock: { type: 'flashcards', count: 5, label: '5 flashcards maîtrisées' },
  },
  {
    id: 'flashcard-master',
    name: 'Cerveau Galactique',
    description: 'Maîtriser 15 flashcards',
    emoji: '🧠',
    accentClass: 'bg-violet-400 text-white',
    unlock: { type: 'flashcards', count: 15, label: '15 flashcards maîtrisées' },
  },
  {
    id: 'planet-hopper',
    name: 'Voyageur Planétaire',
    description: 'Explorer 3 matières différentes',
    emoji: '🪐',
    accentClass: 'bg-[#EFE2BC] text-slate-950',
    unlock: { type: 'planets', count: 3, label: '3 planètes explorées' },
  },
  {
    id: 'constellation-full',
    name: 'Constellation Complète',
    description: 'Explorer toutes les 6 planètes',
    emoji: '🌌',
    accentClass: 'bg-indigo-500 text-white',
    unlock: { type: 'planets', count: 6, label: '6 planètes explorées' },
  },
  {
    id: 'solar-star',
    name: 'Étoile Solaire',
    description: 'Atteindre 300 XP',
    emoji: '🌟',
    accentClass: 'bg-yellow-300 text-slate-950',
    unlock: { type: 'xp', count: 300, label: '300 XP' },
  },
  {
    id: 'supernova',
    name: 'Supernova',
    description: 'Atteindre 800 XP',
    emoji: '☄️',
    accentClass: 'bg-rose-400 text-white',
    unlock: { type: 'xp', count: 800, label: '800 XP' },
  },
];

export type GalacticShopCategory =
  | 'rockets'
  | 'satellites'
  | 'decorations'
  | 'planetSkins'
  | 'galaxyBgs'
  | 'profile';

export interface GalacticShopItem {
  id: string;
  category: GalacticShopCategory;
  name: string;
  description: string;
  pricePoints: number;
  emoji: string;
  accentHex: string;
  previewStyle?: string;
  profileTarget?: {
    kind: 'avatar' | 'frame' | 'banner' | 'title';
    presetId: string;
  };
}

export const GALACTIC_SHOP_ITEMS: GalacticShopItem[] = [
  // Rockets
  {
    id: 'rocket-classic',
    category: 'rockets',
    name: 'Fusée Solaire Pop',
    description: 'Ta fusée jaune et crème de départ en orbite autour du Soleil.',
    pricePoints: 0,
    emoji: '🚀',
    accentHex: '#FACC15',
  },
  {
    id: 'rocket-comet',
    category: 'rockets',
    name: 'Fusée Comète Cyan',
    description: 'Propulseurs turquoise avec traînée lumineuse dans le système solaire.',
    pricePoints: 80,
    emoji: '🛸',
    accentHex: '#22D3EE',
  },
  {
    id: 'rocket-supernova',
    category: 'rockets',
    name: 'Navette Supernova',
    description: 'Carlingue violet et or conçue pour les grands explorateurs.',
    pricePoints: 150,
    emoji: '⚡',
    accentHex: '#A78BFA',
  },
  {
    id: 'rocket-phoenix',
    category: 'rockets',
    name: 'Croiseur Phénix',
    description: 'Fusée flamboyante corail et jaune solaire à double aile.',
    pricePoints: 220,
    emoji: '🔥',
    accentHex: '#FB7185',
  },
  {
    id: 'rocket-solar-sail',
    category: 'rockets',
    name: 'Voilier Solaire Doré',
    description: 'Voile photonique ultra-légère propulsée par les rayons du Soleil.',
    pricePoints: 180,
    emoji: '⛵',
    accentHex: '#FBBF24',
  },

  // Satellites
  {
    id: 'sat-beacon',
    category: 'satellites',
    name: 'Satellite Balise',
    description: 'Relais de révision standard en orbite basse.',
    pricePoints: 0,
    emoji: '🛰️',
    accentHex: '#94A3B8',
  },
  {
    id: 'sat-prism',
    category: 'satellites',
    name: 'Sonde Prisme Solaire',
    description: 'Panneaux dorés reflétant la lumière du soleil Galaxy Pop.',
    pricePoints: 90,
    emoji: '📡',
    accentHex: '#FBBF24',
  },
  {
    id: 'sat-observatory',
    category: 'satellites',
    name: 'Télescope Nébuleuse',
    description: 'Observatoire spatial émeraude qui veille sur tes chapitres.',
    pricePoints: 160,
    emoji: '🔭',
    accentHex: '#34D399',
  },
  {
    id: 'sat-hubble',
    category: 'satellites',
    name: 'Station Orbitale Galaxie',
    description: 'Relais scientifique avancé qui suit tes notions maîtrisées.',
    pricePoints: 200,
    emoji: '🛸',
    accentHex: '#60A5FA',
  },

  // Space decorations
  {
    id: 'decor-asteroid-belt',
    category: 'decorations',
    name: 'Ceinture d’Astéroïdes',
    description: 'Ajoute une ceinture de petits astéroïdes dorés dans ta galaxie.',
    pricePoints: 110,
    emoji: '🪨',
    accentHex: '#D97706',
  },
  {
    id: 'decor-shooting-stars',
    category: 'decorations',
    name: 'Pluie d’Étoiles Filantes',
    description: 'Trace des étoiles filantes lumineuses dans le ciel galactique.',
    pricePoints: 130,
    emoji: '🌠',
    accentHex: '#FDE047',
  },
  {
    id: 'decor-constellation',
    category: 'decorations',
    name: 'Constellation du Savoir',
    description: 'Relie des points dorés en constellation géométrique.',
    pricePoints: 140,
    emoji: '✨',
    accentHex: '#38BDF8',
  },
  {
    id: 'decor-nebula-cloud',
    category: 'decorations',
    name: 'Nuage Nébuleuse Violet',
    description: 'Voile cosmique lumineux autour des orbites.',
    pricePoints: 150,
    emoji: '🌀',
    accentHex: '#A855F7',
  },
  {
    id: 'decor-space-station',
    category: 'decorations',
    name: 'Station du Savoir',
    description: 'Base spatiale en orbite haute visible dans ta galaxie.',
    pricePoints: 190,
    emoji: '🛰️',
    accentHex: '#FACC15',
  },

  // Planet skins (can be equipped onto any selected planet!)
  {
    id: 'skin-golden-ring',
    category: 'planetSkins',
    name: 'Anneau d’Or Solaire',
    description: 'Entoure la planète choisie d’un double anneau jaune solaire.',
    pricePoints: 120,
    emoji: '🪐',
    accentHex: '#FACC15',
  },
  {
    id: 'skin-crystal-aura',
    category: 'planetSkins',
    name: 'Aura Cristal Cyan',
    description: 'Halo glacé et étincelant autour de la planète équipée.',
    pricePoints: 140,
    emoji: '💎',
    accentHex: '#22D3EE',
  },
  {
    id: 'skin-nebula-crown',
    category: 'planetSkins',
    name: 'Couronne Nébuleuse',
    description: 'Halo violet vibrant autour de la planète de ton choix.',
    pricePoints: 170,
    emoji: '🔮',
    accentHex: '#A855F7',
  },

  // Galactic Backgrounds
  {
    id: 'galaxy-bg-midnight',
    category: 'galaxyBgs',
    name: 'Nuit Galactique Classique',
    description: 'Le fond indigo profond emblématique de QuizFlash.',
    pricePoints: 0,
    emoji: '🌌',
    accentHex: '#13153A',
    previewStyle: 'radial-gradient(circle at 50% 45%, #1E2464 0%, #0D0F2B 70%, #070817 100%)',
  },
  {
    id: 'galaxy-bg-nebula-gold',
    category: 'galaxyBgs',
    name: 'Nébuleuse Ambre & Indigo',
    description: 'Éclat solaire doré sur ciel nocturne.',
    pricePoints: 110,
    emoji: '☀️',
    accentHex: '#F59E0B',
    previewStyle:
      'radial-gradient(circle at 25% 30%, rgba(250,204,21,0.3), transparent 50%), radial-gradient(circle at 75% 70%, rgba(244,114,182,0.22), transparent 55%), linear-gradient(145deg, #12143B 0%, #26164F 100%)',
  },
  {
    id: 'galaxy-bg-emerald-cosmos',
    category: 'galaxyBgs',
    name: 'Aurore Boréale Spatiale',
    description: 'Voile émeraude et turquoise dans l’espace.',
    pricePoints: 140,
    emoji: '🌿',
    accentHex: '#34D399',
    previewStyle:
      'radial-gradient(circle at 30% 25%, rgba(52,211,153,0.28), transparent 48%), radial-gradient(circle at 78% 72%, rgba(56,189,248,0.25), transparent 52%), linear-gradient(145deg, #09182E 0%, #102B3F 100%)',
  },
  {
    id: 'galaxy-bg-sunset-nova',
    category: 'galaxyBgs',
    name: 'Crépuscule Supernova',
    description: 'Dégradé magenta, corail et bleu nuit.',
    pricePoints: 180,
    emoji: '☄️',
    accentHex: '#FB7185',
    previewStyle:
      'radial-gradient(circle at 70% 25%, rgba(251,113,133,0.3), transparent 48%), radial-gradient(circle at 25% 75%, rgba(250,204,21,0.22), transparent 50%), linear-gradient(145deg, #1E113A 0%, #0F1336 100%)',
  },

  // Profile Cosmetics unlockable via free virtual points
  {
    id: 'shop-avatar-commander',
    category: 'profile',
    name: 'Avatar Commandant Solaire',
    description: 'Cosmonaute doré utilisable sur ta carte profil.',
    pricePoints: 120,
    emoji: '🧑‍🚀',
    accentHex: '#FACC15',
    profileTarget: { kind: 'avatar', presetId: 'astronaut-gold-shop' },
  },
  {
    id: 'shop-avatar-prism',
    category: 'profile',
    name: 'Avatar Visiteur Prisme',
    description: 'Extraterrestre turquoise à trois yeux cosmiques.',
    pricePoints: 140,
    emoji: '👾',
    accentHex: '#22D3EE',
    profileTarget: { kind: 'avatar', presetId: 'alien-prism-shop' },
  },
  {
    id: 'shop-frame-comet',
    category: 'profile',
    name: 'Cadre Comète Cyan',
    description: 'Halo lumineux cyan autour de ta photo ou avatar.',
    pricePoints: 100,
    emoji: '💫',
    accentHex: '#22D3EE',
    profileTarget: { kind: 'frame', presetId: 'shop-comet-ring' },
  },
  {
    id: 'shop-banner-eclipse',
    category: 'profile',
    name: 'Bannière Éclipse Dorée',
    description: 'Paysage spatial doré pour l’en-tête de ton profil.',
    pricePoints: 150,
    emoji: '🌑',
    accentHex: '#FACC15',
    profileTarget: { kind: 'banner', presetId: 'space-eclipse-shop' },
  },
  {
    id: 'shop-title-navigator',
    category: 'profile',
    name: 'Titre « Navigateur Solaire »',
    description: 'Affiche ce titre spatial sous ton pseudo.',
    pricePoints: 90,
    emoji: '🧭',
    accentHex: '#FBBF24',
    profileTarget: { kind: 'title', presetId: 'Navigateur Solaire' },
  },
  {
    id: 'shop-title-architect',
    category: 'profile',
    name: 'Titre « Architecte du Cosmos »',
    description: 'Titre prestigieux déblocable en points virtuels.',
    pricePoints: 160,
    emoji: '🏛️',
    accentHex: '#A78BFA',
    profileTarget: { kind: 'title', presetId: 'Architecte du Cosmos' },
  },
];

export const PLANET_FLAG_OPTIONS = [
  '🚀',
  '🌟',
  '🏆',
  '⚡',
  '🔥',
  '🪐',
  '🧠',
  '✨',
];

export interface GalacticMission {
  id: string;
  title: string;
  description: string;
  kind: 'quizzes' | 'xp' | 'flashcards' | 'planets';
  target: number;
  rewardPoints: number;
}

export const GALACTIC_MISSIONS: GalacticMission[] = [
  {
    id: 'mission-first-launch',
    title: 'Premier décollage',
    description: 'Termine 1 quiz pour lancer ta fusée en orbite.',
    kind: 'quizzes',
    target: 1,
    rewardPoints: 40,
  },
  {
    id: 'mission-5-quizzes',
    title: 'Explorateur régulier',
    description: 'Complète 5 quiz sur le programme officiel.',
    kind: 'quizzes',
    target: 5,
    rewardPoints: 100,
  },
  {
    id: 'mission-20-flashcards',
    title: 'Mémoire stellaire',
    description: 'Maîtrise 20 flashcards grâce à la répétition espacée.',
    kind: 'flashcards',
    target: 20,
    rewardPoints: 120,
  },
  {
    id: 'mission-4-planets',
    title: 'Grand tour des planètes',
    description: 'Explore au moins 4 matières différentes.',
    kind: 'planets',
    target: 4,
    rewardPoints: 150,
  },
  {
    id: 'mission-500-xp',
    title: 'Capitaine solaire',
    description: 'Atteins 500 XP dans ton profil élève.',
    kind: 'xp',
    target: 500,
    rewardPoints: 180,
  },
];

export interface GalaxyTrophy {
  id: string;
  name: string;
  description: string;
  emoji: string;
  kind: 'quizzes' | 'xp' | 'flashcards' | 'planets';
  target: number;
}

export const GALAXY_TROPHIES: GalaxyTrophy[] = [
  {
    id: 'trophy-orbit',
    name: 'Mise en orbite',
    description: 'Premier quiz validé.',
    emoji: '🚀',
    kind: 'quizzes',
    target: 1,
  },
  {
    id: 'trophy-constellation',
    name: 'Maître des constellations',
    description: '3 matières explorées dans la galaxie.',
    emoji: '🌌',
    kind: 'planets',
    target: 3,
  },
  {
    id: 'trophy-cards',
    name: 'Archiviste lunaire',
    description: '25 flashcards maîtrisées.',
    emoji: '🃏',
    kind: 'flashcards',
    target: 25,
  },
  {
    id: 'trophy-supernova',
    name: 'Énergie Supernova',
    description: '1 000 XP cumulés.',
    emoji: '🌟',
    kind: 'xp',
    target: 1000,
  },
];

export interface StudentProgressSnapshot {
  quizzes: number;
  xp: number;
  flashcards: number;
  unlockedPlanets: SubjectId[];
  galacticLevel: number;
  levelProgressPercent: number;
  unlockedShopItemIds?: string[];
}

export function getStudentProgress(state: AppState): StudentProgressSnapshot {
  const quizzes = state.missionHistory.length;
  const xp = state.profile.xp;
  const flashcards = state.masteredFlashcardIds.length;

  const subjectSet = new Set<SubjectId>();
  state.missionHistory.forEach((m) => subjectSet.add(m.subjectId));
  const unlockedPlanets = PLANET_SUBJECTS.filter((p) => subjectSet.has(p.id)).map(
    (p) => p.id
  );

  const galacticLevel = Math.floor(xp / 250) + 1;
  const levelProgressPercent = Math.round(((xp % 250) / 250) * 100);

  return {
    quizzes,
    xp,
    flashcards,
    unlockedPlanets,
    galacticLevel,
    levelProgressPercent,
    unlockedShopItemIds: state.shop?.unlockedItemIds ?? [],
  };
}

export function isRequirementUnlocked(
  req: UnlockRequirement,
  progress: StudentProgressSnapshot
): boolean {
  switch (req.type) {
    case 'free':
      return true;
    case 'quizzes':
      return progress.quizzes >= req.count;
    case 'xp':
      return progress.xp >= req.count;
    case 'flashcards':
      return progress.flashcards >= req.count;
    case 'planets':
      return progress.unlockedPlanets.length >= req.count;
    case 'shop':
      return Boolean(
        req.shopItemId &&
          progress.unlockedShopItemIds?.includes(req.shopItemId)
      );
    default:
      return false;
  }
}

export function normalizeCustomization(
  raw?: Partial<ProfileCustomization>
): ProfileCustomization {
  return {
    ...DEFAULT_PROFILE_CUSTOMIZATION,
    ...(raw ?? {}),
    favoriteSubjects: Array.isArray(raw?.favoriteSubjects)
      ? raw!.favoriteSubjects
      : [],
    equippedBadgeIds: Array.isArray(raw?.equippedBadgeIds)
      ? raw!.equippedBadgeIds
      : DEFAULT_PROFILE_CUSTOMIZATION.equippedBadgeIds,
    visualEffectsEnabled:
      raw?.visualEffectsEnabled ?? DEFAULT_PROFILE_CUSTOMIZATION.visualEffectsEnabled,
    privacy: {
      ...DEFAULT_PRIVACY_SETTINGS,
      ...(raw?.privacy ?? {}),
    },
  };
}
