import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Layers,
  Maximize2,
  Move,
  Pause,
  Play,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Stars,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AppState, LunarChapter, SubjectId } from '../types';
import { GALACTIC_SHOP_ITEMS, GalacticShopItem } from '../data/cosmetics';
import { getSubjectById, PLANET_SUBJECTS } from '../data/curriculum';
import { GRADE_LABELS, getSubjectStats } from '../utils/storage';
import {
  loadBankCatalog,
  queryBankQuestions,
  SUBJECT_ID_TO_BANK_SLUG,
} from '../utils/questionBank';
import { PlanetIcon } from '../components/PlanetIcons';
import { GalaxyShopPanel } from '../components/GalaxyShopModal';
import { ActiveQuizConfig } from '../components/QuizSessionModal';

interface GalaxyPageProps {
  state: AppState;
  initialSubjectId?: SubjectId;
  initialShowShop?: boolean;
  selectedChapter: LunarChapter | null;
  onSelectChapter: (chapter: LunarChapter | null) => void;
  onLaunchQuiz: (quiz: ActiveQuizConfig) => void;
  onOpenFlashcardsForChapter: (chapter: LunarChapter) => void;
  onUnlockShopItem: (item: GalacticShopItem) => void;
  onEquipShopItem: (item: GalacticShopItem, targetPlanetId?: SubjectId) => void;
}

const ORBIT_CONFIG: Record<
  SubjectId,
  { radius: number; angleDeg: number; size: number; speedSec: number }
> = {
  maths: { radius: 135, angleDeg: -35, size: 78, speedSec: 46 },
  francais: { radius: 200, angleDeg: 35, size: 74, speedSec: 60 },
  'histoire-geo': { radius: 265, angleDeg: 145, size: 80, speedSec: 75 },
  svt: { radius: 330, angleDeg: -145, size: 76, speedSec: 90 },
  anglais: { radius: 395, angleDeg: 95, size: 72, speedSec: 108 },
  'physique-chimie': { radius: 460, angleDeg: -95, size: 76, speedSec: 124 },
};

export const GalaxyPage: React.FC<GalaxyPageProps> = ({
  state,
  initialSubjectId,
  initialShowShop = false,
  selectedChapter,
  onSelectChapter,
  onLaunchQuiz,
  onOpenFlashcardsForChapter,
  onUnlockShopItem,
  onEquipShopItem,
}) => {
  const enabledPlanets = PLANET_SUBJECTS.filter((p) =>
    state.profile.enabledSubjects.includes(p.id)
  );
  const [activeSubjectId, setActiveSubjectId] = useState<SubjectId>(
    initialSubjectId && state.profile.enabledSubjects.includes(initialSubjectId)
      ? initialSubjectId
      : enabledPlanets[0]?.id ?? 'maths'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [showShop, setShowShop] = useState(initialShowShop);

  useEffect(() => {
    if (initialShowShop) setShowShop(true);
  }, [initialShowShop]);

  // Solar system interactive pan & zoom
  const [zoom, setZoom] = useState<number>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 0.44 : 0.78
  );
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [orbitPaused, setOrbitPaused] = useState(false);
  const [bankChapters, setBankChapters] = useState<
    { name: string; count: number }[]
  >([]);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );

  const activeSubject = getSubjectById(activeSubjectId);
  const activeStats = getSubjectStats(state, activeSubjectId);

  const equippedBg =
    GALACTIC_SHOP_ITEMS.find((i) => i.id === state.shop.equippedGalaxyBgId) ??
    GALACTIC_SHOP_ITEMS.find((i) => i.id === 'galaxy-bg-midnight');
  const equippedRocket =
    GALACTIC_SHOP_ITEMS.find((i) => i.id === state.shop.equippedRocketId) ??
    GALACTIC_SHOP_ITEMS.find((i) => i.id === 'rocket-classic');
  const equippedSat =
    GALACTIC_SHOP_ITEMS.find((i) => i.id === state.shop.equippedSatelliteId) ??
    GALACTIC_SHOP_ITEMS.find((i) => i.id === 'sat-beacon');
  const visualEffectsEnabled = state.profile.customization?.visualEffectsEnabled ?? true;

  // Fetch official bank chapters for the selected planet and grade
  useEffect(() => {
    let active = true;
    loadBankCatalog()
      .then((cat) => {
        if (!active) return;
        const slug = SUBJECT_ID_TO_BANK_SLUG[activeSubjectId];
        const chapters = cat.subjects[slug]?.grades[state.profile.grade]?.chapters ?? [];
        setBankChapters(chapters.slice(0, 8));
      })
      .catch(() => {
        if (active) setBankChapters([]);
      });
    return () => {
      active = false;
    };
  }, [activeSubjectId, state.profile.grade]);

  const handleLaunchChapterQuiz = (chapter: LunarChapter) => {
    onLaunchQuiz({
      title: chapter.title,
      subjectId: chapter.subjectId,
      chapterId: chapter.id,
      questions: chapter.questions,
      durationSeconds: chapter.durationMin * 60,
    });
  };

  const handleLaunchBankChapter = async (chapterName: string) => {
    const slug = SUBJECT_ID_TO_BANK_SLUG[activeSubjectId];
    const qs = await queryBankQuestions({
      grade: state.profile.grade,
      subjectSlug: slug,
      chapter: chapterName,
      count: 10,
    });
    if (qs.length > 0) {
      onLaunchQuiz({
        title: chapterName,
        subjectId: activeSubjectId,
        chapterId: chapterName,
        questions: qs,
        durationSeconds: 300,
      });
    } else {
      handleLaunchChapterQuiz(activeSubject.chapters[0]);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: Math.max(-360, Math.min(360, dragStartRef.current.panX + dx)),
      y: Math.max(-320, Math.min(320, dragStartRef.current.panY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 4) return;
    const next = zoom + (e.deltaY < 0 ? 0.08 : -0.08);
    setZoom(Number(Math.max(0.36, Math.min(1.6, next)).toFixed(2)));
  };

  const resetCamera = () => {
    setZoom(typeof window !== 'undefined' && window.innerWidth < 640 ? 0.44 : 0.78);
    setPan({ x: 0, y: 0 });
  };

  const filteredChapters = searchQuery.trim()
    ? PLANET_SUBJECTS.flatMap((p) => p.chapters).filter(
        (ch) =>
          ch.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          ch.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : activeSubject.chapters;

  // Chapter Study Sheet View
  if (selectedChapter) {
    const chapterSubject = getSubjectById(selectedChapter.subjectId);
    return (
      <div className="space-y-5 pb-8">
        <button
          type="button"
          onClick={() => onSelectChapter(null)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-300 hover:text-amber-500 dark:hover:text-amber-300 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour au système solaire · {chapterSubject.name}</span>
        </button>

        <div className="rounded-2xl p-6 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <PlanetIcon subjectId={chapterSubject.id} size={48} />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                  {chapterSubject.name} · {selectedChapter.orbitTag}
                </p>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {selectedChapter.title}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {selectedChapter.subtitle}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 font-mono-num">
              <Clock className="w-3.5 h-3.5" />
              {selectedChapter.durationMin} min · {selectedChapter.questions.length} questions
            </span>
          </div>

          {selectedChapter.formulaOrRule && (
            <div className="rounded-xl p-4 bg-amber-50 dark:bg-amber-400/10 border border-amber-300 dark:border-amber-400/30">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
                À retenir en un coup d’œil
              </p>
              <p className="text-sm font-semibold font-mono-num text-slate-900 dark:text-amber-100">
                {selectedChapter.formulaOrRule}
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-500 dark:text-indigo-300" />
              <span>Notions clés du chapitre</span>
            </h2>
            <ul className="space-y-2.5">
              {selectedChapter.keyPoints.map((point, index) => (
                <li
                  key={index}
                  className="rounded-xl p-3.5 bg-slate-50 dark:bg-[#0E102C] border border-slate-200 dark:border-[#292E6B] text-sm text-slate-700 dark:text-slate-200 leading-relaxed flex gap-3"
                >
                  <span className="font-mono-num font-bold text-indigo-600 dark:text-amber-300 shrink-0">
                    0{index + 1}.
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleLaunchChapterQuiz(selectedChapter)}
              className="pop-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Lancer le quiz ({selectedChapter.questions.length} Q)</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenFlashcardsForChapter(selectedChapter)}
              className="pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              <span>Réviser {selectedChapter.flashcards.length} flashcards</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header, Shop Toggle & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
            Système solaire interactif · Niveau {GRADE_LABELS[state.profile.grade]}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            La Galaxie QuizFlash
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowShop((s) => !s)}
            className={`pop-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer ${
              showShop
                ? 'bg-violet-500 text-white'
                : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{showShop ? 'Masquer la boutique' : 'Boutique galactique'}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950 text-amber-300 font-mono-num text-[11px]">
              <Stars className="w-3 h-3" />
              {state.shop.virtualPoints} pts
            </span>
          </button>

          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Chercher un chapitre..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#121436] border border-slate-300 dark:border-[#2F3478] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>
      </div>

      {/* Free Galactic Shop Panel (inside Galaxy Tab) */}
      {showShop && (
        <GalaxyShopPanel
          state={state}
          selectedPlanetId={activeSubjectId}
          onUnlockShopItem={onUnlockShopItem}
          onEquipShopItem={onEquipShopItem}
          onClose={() => setShowShop(false)}
        />
      )}

      {/* MASSIVELY ENLARGED INTERACTIVE SOLAR SYSTEM */}
      <section className="relative rounded-3xl border-2 border-slate-950 dark:border-[#3A4096] bg-[#070817] overflow-hidden shadow-2xl">
        {/* Top HUD Controls */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#0D0F2B]/90 backdrop-blur-md border-b border-[#252A64]">
          <div className="flex items-center gap-2 text-xs text-slate-200">
            <Move className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">
              Glisse pour explorer · Molette ou boutons pour zoomer · Clique une planète
            </span>
            <span className="sm:hidden">Glisse & zoome sur le système solaire</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOrbitPaused((p) => !p)}
              aria-label={orbitPaused ? 'Reprendre la rotation' : 'Mettre en pause les orbites'}
              className="px-2.5 py-1.5 rounded-lg bg-[#171A48] hover:bg-[#222768] text-slate-100 text-xs font-semibold border border-[#343A82] inline-flex items-center gap-1 cursor-pointer"
            >
              {orbitPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{orbitPaused ? 'Animer' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Number(Math.max(0.36, z - 0.14).toFixed(2)))}
              aria-label="Dézoomer"
              className="p-1.5 rounded-lg bg-[#171A48] hover:bg-[#222768] text-slate-100 border border-[#343A82] cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono-num text-amber-300 font-bold px-1.5">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Number(Math.min(1.6, z + 0.14).toFixed(2)))}
              aria-label="Zoomer"
              className="p-1.5 rounded-lg bg-[#171A48] hover:bg-[#222768] text-slate-100 border border-[#343A82] cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={resetCamera}
              aria-label="Recentrer la galaxie"
              className="p-1.5 rounded-lg bg-[#171A48] hover:bg-[#222768] text-slate-100 border border-[#343A82] cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Starfield Solar Canvas */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={handleWheelZoom}
          className={`relative w-full h-[460px] sm:h-[580px] select-none touch-none overflow-hidden ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            backgroundImage: `${
              equippedBg?.previewStyle
                ? `${equippedBg.previewStyle}, `
                : 'radial-gradient(circle at 50% 50%, rgba(250, 204, 21, 0.14) 0%, rgba(79, 70, 229, 0.08) 38%, rgba(7, 8, 23, 1) 78%), '
            }radial-gradient(1.5px 1.5px at 32px 48px, rgba(255,255,255,0.55), transparent), radial-gradient(1.2px 1.2px at 140px 90px, rgba(250,204,21,0.55), transparent), radial-gradient(1px 1px at 220px 160px, rgba(165,180,252,0.45), transparent)`,
            backgroundSize: '100% 100%, 260px 240px, 260px 240px, 260px 240px',
          }}
        >
          {/* Equipped Space Decorations */}
          {state.shop.equippedDecorIds.includes('decor-shooting-stars') && (
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
              <span
                className={`absolute top-14 left-12 text-xl ${
                  visualEffectsEnabled && !orbitPaused ? 'animate-pulse' : ''
                }`}
              >
                🌠
              </span>
              <span
                className={`absolute bottom-16 right-16 text-lg ${
                  visualEffectsEnabled && !orbitPaused ? 'animate-pulse' : ''
                }`}
              >
                🌠
              </span>
            </div>
          )}

          {state.shop.equippedDecorIds.includes('decor-constellation') && (
            <svg
              aria-hidden="true"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
              viewBox="0 0 600 400"
            >
              <polyline
                points="60,80 120,45 185,95 240,60"
                fill="none"
                stroke="#FDE047"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <polyline
                points="400,310 470,275 530,320"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <circle cx="60" cy="80" r="3" fill="#FDE047" />
              <circle cx="120" cy="45" r="3.5" fill="#FDE047" />
              <circle cx="185" cy="95" r="3" fill="#FDE047" />
              <circle cx="470" cy="275" r="3.5" fill="#38BDF8" />
            </svg>
          )}

          {/* Centered Transformed Solar System */}
          <div
            className="absolute left-1/2 top-1/2 transition-transform duration-150 ease-out"
            style={{
              transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom})`,
            }}
          >
            {/* Giant Solar Sun + Equipped Rocket & Satellite */}
            <div className="relative flex items-center justify-center">
              {/* Asteroid belt decoration */}
              {state.shop.equippedDecorIds.includes('decor-asteroid-belt') && (
                <div
                  aria-hidden="true"
                  className="absolute rounded-full border-[3px] border-dotted border-amber-300/45 pointer-events-none"
                  style={{ width: 590, height: 590, left: -295 + 56, top: -295 + 56 }}
                />
              )}

              {/* Equipped Rocket orbiting near sun */}
              {equippedRocket && (
                <div
                  title={`Fusée équipée : ${equippedRocket.name}`}
                  className={`absolute -top-12 -right-10 z-30 w-10 h-10 rounded-full bg-[#121436]/90 border-2 flex items-center justify-center text-lg shadow-lg pointer-events-none ${
                    visualEffectsEnabled && !orbitPaused ? 'animate-bounce' : ''
                  }`}
                  style={{ borderColor: equippedRocket.accentHex, animationDuration: '3.2s' }}
                >
                  {equippedRocket.emoji}
                </div>
              )}

              {/* Equipped Satellite */}
              {equippedSat && (
                <div
                  title={`Satellite équipé : ${equippedSat.name}`}
                  className="absolute -bottom-11 -left-11 z-30 w-9 h-9 rounded-full bg-[#121436]/90 border-2 flex items-center justify-center text-base shadow-lg pointer-events-none"
                  style={{ borderColor: equippedSat.accentHex }}
                >
                  {equippedSat.emoji}
                </div>
              )}

              <div
                className="w-28 h-28 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500 border-4 border-[#0B0C20] shadow-[0_0_70px_rgba(250,204,21,0.75)] flex flex-col items-center justify-center z-10"
                title="Soleil QuizFlash"
              >
                <span className="font-display font-black text-xs uppercase tracking-wider text-slate-950">
                  QuizFlash
                </span>
                <span className="text-[10px] font-bold text-slate-900 font-mono-num">
                  {GRADE_LABELS[state.profile.grade]}
                </span>
              </div>

              {/* Widely Spaced Orbital Rings & Big Planets */}
              {enabledPlanets.map((planet, idx) => {
                const cfg = ORBIT_CONFIG[planet.id] ?? {
                  radius: 140 + idx * 65,
                  angleDeg: idx * 55,
                  size: 74,
                  speedSec: 50 + idx * 14,
                };
                const isActive = planet.id === activeSubjectId && !searchQuery.trim();
                const stats = getSubjectStats(state, planet.id);
                const rad = (cfg.angleDeg * Math.PI) / 180;
                const px = Math.cos(rad) * cfg.radius;
                const py = Math.sin(rad) * cfg.radius;
                const skinId = state.shop.equippedPlanetSkins[planet.id];
                const skinItem = skinId
                  ? GALACTIC_SHOP_ITEMS.find((i) => i.id === skinId)
                  : undefined;

                return (
                  <React.Fragment key={planet.id}>
                    {/* Orbital ring */}
                    <div
                      className={`absolute rounded-full pointer-events-none border transition-colors ${
                        isActive
                          ? 'border-amber-400/70 border-dashed'
                          : 'border-indigo-400/25'
                      }`}
                      style={{
                        width: cfg.radius * 2,
                        height: cfg.radius * 2,
                        left: -cfg.radius + 56,
                        top: -cfg.radius + 56,
                      }}
                    />

                    {/* Planet Node */}
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveSubjectId(planet.id);
                      }}
                      style={{
                        transform: `translate(${px}px, ${py}px)`,
                      }}
                      className={`absolute z-20 flex flex-col items-center gap-1.5 group cursor-pointer transition-all duration-200 ${
                        orbitPaused || !visualEffectsEnabled ? '' : 'hover:scale-110'
                      }`}
                    >
                      <div
                        className={`relative rounded-full p-1.5 transition-all ${
                          isActive
                            ? 'bg-amber-400/25 ring-4 ring-amber-400 shadow-[0_0_28px_rgba(250,204,21,0.55)] scale-110'
                            : 'bg-[#0B0D24]/80 group-hover:ring-2 group-hover:ring-indigo-300'
                        }`}
                      >
                        {skinItem && (
                          <span
                            aria-hidden="true"
                            className="absolute -inset-2 rounded-full border-2 border-dashed pointer-events-none"
                            style={{
                              borderColor: skinItem.accentHex,
                              boxShadow: `0 0 18px ${skinItem.accentHex}55`,
                            }}
                          />
                        )}
                        <PlanetIcon subjectId={planet.id} size={cfg.size} />
                      </div>

                      <div
                        className={`px-2.5 py-1 rounded-xl border text-center whitespace-nowrap shadow-md ${
                          isActive
                            ? 'bg-amber-400 text-slate-950 border-slate-950 font-extrabold'
                            : 'bg-[#121436]/95 text-white border-[#343A82] font-bold'
                        }`}
                      >
                        <p className="text-xs leading-tight">{planet.name}</p>
                        <div className="flex items-center justify-center gap-0.5 mt-0.5">
                          {[1, 2, 3].map((sIdx) => (
                            <Star
                              key={sIdx}
                              className={`w-2.5 h-2.5 ${
                                sIdx <= stats.stars
                                  ? isActive
                                    ? 'text-slate-950 fill-slate-950'
                                    : 'text-amber-400 fill-amber-400'
                                  : isActive
                                  ? 'text-slate-950/30'
                                  : 'text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Planet Quick Strip for Effortless Phone Access */}
        <div className="px-3 py-2.5 bg-[#0D0F2B]/95 border-t border-[#252A64] flex items-center gap-2 overflow-x-auto">
          {enabledPlanets.map((planet) => {
            const active = planet.id === activeSubjectId && !searchQuery.trim();
            return (
              <button
                key={planet.id}
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveSubjectId(planet.id);
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-2 border-slate-950'
                    : 'bg-[#171A48] text-slate-200 border border-[#32387E] hover:border-amber-400/60'
                }`}
              >
                <PlanetIcon subjectId={planet.id} size={22} />
                <span>{planet.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Planet Banner & Lunar Chapters */}
      <section className="space-y-4">
        {!searchQuery.trim() && (
          <div className="rounded-2xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <PlanetIcon subjectId={activeSubject.id} size={52} />
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Planète {activeSubject.name}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {activeSubject.subtitle} ·{' '}
                  <span className="font-mono-num">
                    {activeStats.missionsCount > 0
                      ? `${activeStats.averagePercent}% de moyenne`
                      : 'Prêt pour la première mission'}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleLaunchChapterQuiz(activeSubject.chapters[0])}
              className="pop-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>Mission rapide</span>
            </button>
          </div>
        )}

        {/* Official Bank Chapters for Active Planet */}
        {!searchQuery.trim() && bankChapters.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Chapitres officiels {GRADE_LABELS[state.profile.grade]} (Banque 200k QCM)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {bankChapters.map((ch) => (
                <button
                  key={ch.name}
                  type="button"
                  onClick={() => handleLaunchBankChapter(ch.name)}
                  className="text-left rounded-xl p-3.5 bg-white dark:bg-[#121436] hover:bg-slate-50 dark:hover:bg-[#191C4A] border border-slate-200 dark:border-[#2B3070] hover:border-amber-400 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {ch.name}
                    </p>
                    <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                      {ch.count} questions disponibles
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold shrink-0">
                    Quiz 10 Q
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Lunar Chapters & Flashcards */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {searchQuery.trim()
              ? `Résultats de recherche (${filteredChapters.length})`
              : `Lunes & chapitres de révision (${filteredChapters.length})`}
          </h3>

          {filteredChapters.length === 0 ? (
            <div className="rounded-2xl p-6 text-center bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#292E6B] text-sm text-slate-500 dark:text-slate-400">
              Aucun chapitre trouvé pour « {searchQuery} ».
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredChapters.map((chapter) => {
                const subj = getSubjectById(chapter.subjectId);
                const isVisited = state.recentChapterIds.includes(chapter.id);
                return (
                  <div
                    key={chapter.id}
                    className="rounded-2xl p-4 bg-white dark:bg-[#121436] border border-slate-200 dark:border-[#2B3070] flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-indigo-600 dark:text-amber-300">
                          {subj.name} · {chapter.orbitTag}
                        </span>
                        <span className="font-mono-num text-slate-500 dark:text-slate-400">
                          {chapter.durationMin} min{isVisited ? ' · Consulté' : ''}
                        </span>
                      </div>

                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {chapter.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {chapter.subtitle}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleLaunchChapterQuiz(chapter)}
                        className="pop-btn flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-white text-xs font-bold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Quiz ({chapter.questions.length} Q)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectChapter(chapter)}
                        className="pop-btn inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EFE2BC] hover:bg-[#F5EBD0] text-slate-950 text-xs font-bold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Notions</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenFlashcardsForChapter(chapter)}
                        className="pop-btn inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#191C4A] hover:bg-slate-200 dark:hover:bg-[#222660] text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-[#32377A] cursor-pointer whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>{chapter.flashcards.length}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
