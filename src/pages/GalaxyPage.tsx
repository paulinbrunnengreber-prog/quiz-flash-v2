import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Stars,
  Target,
  Trash2,
  Trophy,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AppState,
  GalaxyPersonalGoal,
  GalaxyStatePrefs,
  LunarChapter,
  SubjectId,
} from '../types';
import {
  GALACTIC_MISSIONS,
  GALACTIC_SHOP_ITEMS,
  GALAXY_TROPHIES,
  GalacticShopItem,
  getStudentProgress,
  PLANET_FLAG_OPTIONS,
} from '../data/cosmetics';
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
import { GuestNoticeCard } from '../components/GuestNoticeCard';

type GalaxySectionTab = 'explorer' | 'missions' | 'museum' | 'stats' | 'shop';

interface GalaxyPageProps {
  state: AppState;
  isGuest?: boolean;
  onOpenConnectPrompt?: () => void;
  initialSubjectId?: SubjectId;
  initialShowShop?: boolean;
  selectedChapter: LunarChapter | null;
  onSelectChapter: (chapter: LunarChapter | null) => void;
  onLaunchQuiz: (quiz: ActiveQuizConfig) => void;
  onOpenFlashcardsForChapter: (chapter: LunarChapter) => void;
  onUnlockShopItem: (item: GalacticShopItem) => void;
  onEquipShopItem: (item: GalacticShopItem, targetPlanetId?: SubjectId) => void;
  onUpdateGalaxyPrefs?: (patch: Partial<GalaxyStatePrefs>) => void;
}

const ORBIT_CONFIG: Record<
  SubjectId,
  { radius: number; angleDeg: number; size: number }
> = {
  maths: { radius: 130, angleDeg: -35, size: 74 },
  francais: { radius: 195, angleDeg: 35, size: 70 },
  'histoire-geo': { radius: 260, angleDeg: 145, size: 76 },
  svt: { radius: 325, angleDeg: -145, size: 72 },
  anglais: { radius: 390, angleDeg: 95, size: 68 },
  'physique-chimie': { radius: 455, angleDeg: -95, size: 72 },
};

export const GalaxyPage: React.FC<GalaxyPageProps> = ({
  state,
  isGuest = false,
  onOpenConnectPrompt,
  initialSubjectId,
  initialShowShop = false,
  selectedChapter,
  onSelectChapter,
  onLaunchQuiz,
  onOpenFlashcardsForChapter,
  onUnlockShopItem,
  onEquipShopItem,
  onUpdateGalaxyPrefs,
}) => {
  const enabledPlanets = PLANET_SUBJECTS.filter((p) =>
    state.profile.enabledSubjects.includes(p.id)
  );
  const [activeSubjectId, setActiveSubjectId] = useState<SubjectId>(
    initialSubjectId && state.profile.enabledSubjects.includes(initialSubjectId)
      ? initialSubjectId
      : enabledPlanets[0]?.id ?? 'maths'
  );
  const [sectionTab, setSectionTab] = useState<GalaxySectionTab>(
    initialShowShop ? 'shop' : 'explorer'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialShowShop) setSectionTab('shop');
  }, [initialShowShop]);

  useEffect(() => {
    if (initialSubjectId && state.profile.enabledSubjects.includes(initialSubjectId)) {
      setActiveSubjectId(initialSubjectId);
    }
  }, [initialSubjectId, state.profile.enabledSubjects]);

  // Interactive camera (pan + 2-finger pinch zoom)
  const defaultZoom =
    typeof window !== 'undefined' && window.innerWidth < 640 ? 0.44 : 0.78;
  const [zoom, setZoom] = useState<number>(defaultZoom);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [orbitPaused, setOrbitPaused] = useState(false);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  } | null>(null);

  // Planet custom name & goal inputs
  const [renameDraft, setRenameDraft] = useState('');
  const [goalTitleDraft, setGoalTitleDraft] = useState('');
  const [goalTargetDraft, setGoalTargetDraft] = useState(5);

  const galaxyPrefs = state.galaxyPrefs ?? {
    customPlanetNames: {},
    planetFlags: {},
    lightweightGraphics: false,
    discoveredNodeIds: [],
    earnedTrophyIds: [],
    completedMissionIds: [],
    personalGoals: [],
  };
  const lightweight = Boolean(galaxyPrefs.lightweightGraphics);

  // Bank chapters
  const [bankChapters, setBankChapters] = useState<
    { name: string; count: number }[]
  >([]);

  useEffect(() => {
    let active = true;
    loadBankCatalog()
      .then((cat) => {
        if (!active) return;
        const slug = SUBJECT_ID_TO_BANK_SLUG[activeSubjectId];
        const chapters =
          cat.subjects[slug]?.grades[state.profile.grade]?.chapters ?? [];
        setBankChapters(chapters.slice(0, 8));
      })
      .catch(() => {
        if (active) setBankChapters([]);
      });
    return () => {
      active = false;
    };
  }, [activeSubjectId, state.profile.grade]);

  const activeSubject = getSubjectById(activeSubjectId);
  const activeStats = getSubjectStats(state, activeSubjectId);
  const progressSnapshot = useMemo(() => getStudentProgress(state), [state]);

  const customPlanetName = (id: SubjectId, fallback: string) =>
    galaxyPrefs.customPlanetNames?.[id]?.trim() || fallback;

  useEffect(() => {
    setRenameDraft(galaxyPrefs.customPlanetNames?.[activeSubjectId] ?? '');
  }, [activeSubjectId, galaxyPrefs.customPlanetNames]);

  const equippedBg =
    GALACTIC_SHOP_ITEMS.find((i) => i.id === state.shop.equippedGalaxyBgId) ??
    GALACTIC_SHOP_ITEMS.find((i) => i.id === 'galaxy-bg-midnight');
  const equippedRocket =
    GALACTIC_SHOP_ITEMS.find((i) => i.id === state.shop.equippedRocketId) ??
    GALACTIC_SHOP_ITEMS.find((i) => i.id === 'rocket-classic');
  const equippedSat =
    GALACTIC_SHOP_ITEMS.find((i) => i.id === state.shop.equippedSatelliteId) ??
    GALACTIC_SHOP_ITEMS.find((i) => i.id === 'sat-beacon');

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

  // Multi-touch pointer handlers (pan + 2-finger pinch-to-zoom)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist: Math.max(1, dist), zoom };
      dragStartRef.current = null;
    } else if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = dist / pinchStartRef.current.dist;
      const nextZoom = Math.max(
        0.34,
        Math.min(1.75, pinchStartRef.current.zoom * ratio)
      );
      setZoom(Number(nextZoom.toFixed(2)));
      return;
    }

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setPan({
        x: Math.max(-380, Math.min(380, dragStartRef.current.panX + dx)),
        y: Math.max(-340, Math.min(340, dragStartRef.current.panY + dy)),
      });
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
    }
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 4) return;
    const next = zoom + (e.deltaY < 0 ? 0.08 : -0.08);
    setZoom(Number(Math.max(0.34, Math.min(1.75, next)).toFixed(2)));
  };

  const setOverviewCamera = () => {
    setZoom(0.36);
    setPan({ x: 0, y: 0 });
  };

  const resetCamera = () => {
    setZoom(defaultZoom);
    setPan({ x: 0, y: 0 });
  };

  const handleSavePlanetName = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    onUpdateGalaxyPrefs?.({
      customPlanetNames: {
        ...galaxyPrefs.customPlanetNames,
        [activeSubjectId]: renameDraft.trim(),
      },
    });
  };

  const handleToggleFlag = (flagEmoji: string) => {
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    const current = galaxyPrefs.planetFlags?.[activeSubjectId];
    onUpdateGalaxyPrefs?.({
      planetFlags: {
        ...galaxyPrefs.planetFlags,
        [activeSubjectId]: current === flagEmoji ? '' : flagEmoji,
      },
    });
  };

  const handleAddPersonalGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    if (!goalTitleDraft.trim()) return;
    const nextGoal: GalaxyPersonalGoal = {
      id: `goal-${Date.now()}`,
      title: goalTitleDraft.trim(),
      targetCount: Math.max(1, goalTargetDraft),
      currentCount: 0,
      kind: 'quizzes',
      completed: false,
    };
    onUpdateGalaxyPrefs?.({
      personalGoals: [nextGoal, ...(galaxyPrefs.personalGoals ?? [])],
    });
    setGoalTitleDraft('');
  };

  const handleIncrementPersonalGoal = (goalId: string) => {
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    const updated = (galaxyPrefs.personalGoals ?? []).map((g) => {
      if (g.id !== goalId) return g;
      const nextCurrent = Math.min(g.targetCount, g.currentCount + 1);
      return {
        ...g,
        currentCount: nextCurrent,
        completed: nextCurrent >= g.targetCount,
      };
    });
    onUpdateGalaxyPrefs?.({ personalGoals: updated });
  };

  const handleDeletePersonalGoal = (goalId: string) => {
    if (isGuest) {
      onOpenConnectPrompt?.();
      return;
    }
    onUpdateGalaxyPrefs?.({
      personalGoals: (galaxyPrefs.personalGoals ?? []).filter(
        (g) => g.id !== goalId
      ),
    });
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
      <div className="max-w-3xl mx-auto px-3 sm:px-6 py-4 space-y-5">
        <button
          type="button"
          onClick={() => onSelectChapter(null)}
          className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-sm font-bold text-indigo-700 dark:text-amber-300 inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour au système solaire · {chapterSubject.name}</span>
        </button>

        <div className="rounded-3xl p-5 sm:p-6 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <PlanetIcon subjectId={chapterSubject.id} size={48} />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                  {chapterSubject.name} · {selectedChapter.orbitTag}
                </p>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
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
            <div className="rounded-2xl p-4 bg-amber-50 dark:bg-amber-400/10 border border-amber-300 dark:border-amber-400/30">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 mb-1">
                À retenir en un coup d’œil
              </p>
              <p className="text-sm font-semibold font-mono-num text-slate-900 dark:text-amber-100">
                {selectedChapter.formulaOrRule}
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            {selectedChapter.keyPoints.map((pt, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-200 dark:border-[#2C3174] text-sm text-slate-800 dark:text-slate-200"
              >
                {pt}
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => handleLaunchChapterQuiz(selectedChapter)}
              className="pop-btn flex-1 min-h-[48px] px-4 py-3 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>Lancer le quiz ({selectedChapter.questions.length} Q)</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenFlashcardsForChapter(selectedChapter)}
              className="min-h-[48px] px-4 py-3 rounded-2xl bg-violet-600 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              <span>Flashcards ({selectedChapter.flashcards.length})</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`max-w-5xl mx-auto px-3 sm:px-6 py-4 space-y-5 ${
        lightweight ? 'lightweight-galaxy' : ''
      }`}
    >
      {/* Top Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
            <Stars className="w-5 h-5 text-amber-500" />
            <span>QuizFlash Galaxie</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Explore les planètes, leurs lunes et tes missions galactiques.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateGalaxyPrefs?.({ lightweightGraphics: !lightweight })
            }
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-extrabold border inline-flex items-center gap-1.5 cursor-pointer ${
              lightweight
                ? 'bg-emerald-400 text-slate-950 border-slate-950'
                : 'bg-white dark:bg-[#13153A] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-[#343982]'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>
              {lightweight ? 'Mode graphique léger : ON' : 'Mode graphique léger'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('shop')}
            className="pop-btn min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-extrabold border-2 border-slate-950 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>
              Boutique ({state.shop.virtualPoints} pts)
            </span>
          </button>
        </div>
      </div>

      {/* Interactive Solar System Canvas */}
      <section className="rounded-3xl overflow-hidden border-2 border-slate-950 dark:border-[#3A4096] shadow-lg bg-[#090B21]">
        {/* Toolbar */}
        <div className="px-3 py-2 bg-[#0D0F2B]/95 border-b border-[#252A64] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Number(Math.max(0.34, z - 0.12).toFixed(2)))
              }
              aria-label="Dézoomer"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#171A48] text-white border border-[#32387E] flex items-center justify-center cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Number(Math.min(1.75, z + 0.12).toFixed(2)))
              }
              aria-label="Zoomer"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#171A48] text-white border border-[#32387E] flex items-center justify-center cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={setOverviewCamera}
              className="min-h-[44px] px-3 rounded-xl bg-[#171A48] text-amber-300 border border-[#32387E] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Vue générale</span>
            </button>
            <button
              type="button"
              onClick={resetCamera}
              className="min-h-[44px] px-3 rounded-xl bg-[#171A48] text-slate-200 border border-[#32387E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Recentrer</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOrbitPaused((p) => !p)}
            className="min-h-[44px] px-3 rounded-xl bg-[#171A48] text-white border border-[#32387E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {orbitPaused || lightweight ? (
              <Play className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Pause className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>{orbitPaused || lightweight ? 'Animer' : 'Pause'}</span>
          </button>
        </div>

        {/* Space Canvas */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          onWheel={handleWheelZoom}
          className="relative h-[340px] sm:h-[420px] w-full overflow-hidden select-none touch-none flex items-center justify-center"
          style={{
            background:
              equippedBg?.previewStyle ||
              'radial-gradient(circle at 50% 45%, #1E2464 0%, #0D0F2B 70%, #070817 100%)',
          }}
        >
          {/* Starfield */}
          {!lightweight && (
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-75 pointer-events-none"
              style={{
                backgroundImage:
                  'radial-gradient(2px 2px at 14% 22%, #FFFFFF, transparent), radial-gradient(2px 2px at 82% 28%, #FDE047, transparent), radial-gradient(1.5px 1.5px at 36% 74%, #FFFFFF, transparent), radial-gradient(1.5px 1.5px at 68% 66%, #A78BFA, transparent)',
              }}
            />
          )}

          {/* Equipped Decorations */}
          {!lightweight &&
            state.shop.equippedDecorIds.includes('decor-nebula-cloud') && (
              <div
                aria-hidden="true"
                className="absolute w-72 h-72 rounded-full bg-purple-500/20 blur-3xl -top-10 -left-10 pointer-events-none"
              />
            )}

          {state.shop.equippedDecorIds.includes('decor-constellation') && (
            <div
              aria-hidden="true"
              className="absolute top-4 left-4 text-xs font-bold text-sky-200/80 bg-[#0D0F2B]/70 px-2.5 py-1 rounded-lg border border-sky-400/30 pointer-events-none"
            >
              ✨ Constellation du Savoir
            </div>
          )}

          {state.shop.equippedDecorIds.includes('decor-space-station') && (
            <div
              aria-hidden="true"
              className="absolute top-4 right-4 text-xs font-bold text-amber-200 bg-[#0D0F2B]/70 px-2.5 py-1 rounded-lg border border-amber-400/30 pointer-events-none"
            >
              🛰️ Station du Savoir
            </div>
          )}

          {/* Camera Transform Layer */}
          <div
            className="relative flex items-center justify-center transition-transform duration-75"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            {/* Central Sun + Equipped Rocket & Satellite */}
            <div className="relative z-10 w-24 h-24 rounded-full bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 border-4 border-slate-950 shadow-[0_0_45px_rgba(250,204,21,0.75)] flex flex-col items-center justify-center text-slate-950">
              <span className="text-2xl">{equippedRocket?.emoji ?? '🚀'}</span>
              <span className="text-[10px] font-extrabold uppercase tracking-wider">
                Niv. {progressSnapshot.galacticLevel}
              </span>
              <span
                title={equippedSat?.name}
                className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#13153A] border-2 border-amber-300 flex items-center justify-center text-sm"
              >
                {equippedSat?.emoji ?? '🛰️'}
              </span>
            </div>

            {/* Asteroid Belt Decoration */}
            {state.shop.equippedDecorIds.includes('decor-asteroid-belt') && (
              <div
                aria-hidden="true"
                className="absolute rounded-full border-2 border-dotted border-amber-400/45 pointer-events-none"
                style={{ width: 300, height: 300 }}
              />
            )}

            {/* Planets + Clickable Moons */}
            {enabledPlanets.map((planet) => {
              const cfg = ORBIT_CONFIG[planet.id];
              const rad = (cfg.angleDeg * Math.PI) / 180;
              const px = Math.round(Math.cos(rad) * cfg.radius);
              const py = Math.round(Math.sin(rad) * cfg.radius);
              const isActive = planet.id === activeSubjectId;
              const stats = getSubjectStats(state, planet.id);
              const skinId = state.shop.equippedPlanetSkins[planet.id];
              const skinItem = skinId
                ? GALACTIC_SHOP_ITEMS.find((i) => i.id === skinId)
                : undefined;
              const flag = galaxyPrefs.planetFlags?.[planet.id];
              const displayName = customPlanetName(planet.id, planet.name);

              return (
                <React.Fragment key={planet.id}>
                  <div
                    aria-hidden="true"
                    className="absolute rounded-full border border-indigo-400/20 pointer-events-none"
                    style={{
                      width: cfg.radius * 2,
                      height: cfg.radius * 2,
                    }}
                  />

                  <div
                    style={{ transform: `translate(${px}px, ${py}px)` }}
                    className="absolute z-20 flex flex-col items-center gap-1"
                  >
                    {/* Clickable Orbiting Moons for active planet */}
                    {isActive &&
                      planet.chapters.slice(0, 3).map((moon, mIdx) => {
                        const mAngle = ((-45 + mIdx * 95) * Math.PI) / 180;
                        const mx = Math.round(Math.cos(mAngle) * 58);
                        const my = Math.round(Math.sin(mAngle) * 58);
                        return (
                          <button
                            key={moon.id}
                            type="button"
                            onClick={() => onSelectChapter(moon)}
                            title={`Lune : ${moon.title}`}
                            style={{
                              transform: `translate(${mx}px, ${my}px)`,
                            }}
                            className="absolute z-30 w-8 h-8 rounded-full bg-slate-100 text-slate-950 border-2 border-slate-950 shadow-md flex items-center justify-center text-[11px] font-extrabold cursor-pointer hover:bg-amber-300"
                          >
                            🌙
                          </button>
                        );
                      })}

                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveSubjectId(planet.id);
                      }}
                      className="flex flex-col items-center gap-1.5 cursor-pointer group"
                    >
                      <div
                        className={`relative rounded-full p-1.5 transition-transform ${
                          isActive
                            ? 'bg-amber-400/25 ring-4 ring-amber-400 scale-110'
                            : 'bg-[#0B0D24]/80 group-hover:ring-2 group-hover:ring-indigo-300'
                        }`}
                      >
                        {skinItem && (
                          <span
                            aria-hidden="true"
                            className="absolute -inset-2 rounded-full border-2 border-dashed pointer-events-none"
                            style={{ borderColor: skinItem.accentHex }}
                          />
                        )}
                        <PlanetIcon subjectId={planet.id} size={cfg.size} />
                        {flag && (
                          <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-amber-400 border border-slate-950 flex items-center justify-center text-xs">
                            {flag}
                          </span>
                        )}
                      </div>

                      <div
                        className={`px-2.5 py-1 rounded-xl border text-center whitespace-nowrap shadow-md ${
                          isActive
                            ? 'bg-amber-400 text-slate-950 border-slate-950 font-extrabold'
                            : 'bg-[#121436]/95 text-white border-[#343A82] font-bold'
                        }`}
                      >
                        <p className="text-xs leading-tight">{displayName}</p>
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
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Quick Planet Selector Strip */}
        <div className="px-3 py-2.5 bg-[#0D0F2B]/95 border-t border-[#252A64] flex items-center gap-2 overflow-x-auto">
          {enabledPlanets.map((planet) => {
            const active = planet.id === activeSubjectId;
            return (
              <button
                key={planet.id}
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveSubjectId(planet.id);
                }}
                className={`min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950 border-2 border-slate-950'
                    : 'bg-[#171A48] text-slate-200 border border-[#32387E]'
                }`}
              >
                <PlanetIcon subjectId={planet.id} size={20} />
                <span>{customPlanetName(planet.id, planet.name)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'explorer', label: 'Explorer', icon: Compass },
            { id: 'missions', label: 'Missions', icon: Target },
            { id: 'museum', label: 'Musée & Trophées', icon: Trophy },
            { id: 'stats', label: 'Statistiques', icon: BarChart3 },
            { id: 'shop', label: 'Boutique', icon: ShoppingBag },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = sectionTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionTab(tab.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                active
                  ? 'bg-amber-400 text-slate-950 border-slate-950'
                  : 'bg-white dark:bg-[#13153A] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#343982]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION: EXPLORER */}
      {sectionTab === 'explorer' && (
        <section className="space-y-4">
          {/* Active Planet Banner */}
          <div className="rounded-3xl p-5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <PlanetIcon subjectId={activeSubject.id} size={50} />
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                    <span>
                      {galaxyPrefs.planetFlags?.[activeSubjectId]
                        ? `${galaxyPrefs.planetFlags[activeSubjectId]} `
                        : ''}
                      {customPlanetName(activeSubject.id, activeSubject.name)}
                    </span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    {activeSubject.subtitle} ·{' '}
                    {activeStats.missionsCount > 0
                      ? `${activeStats.averagePercent}% de moyenne`
                      : 'Prêt pour la première mission'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleLaunchChapterQuiz(activeSubject.chapters[0])
                }
                className="pop-btn min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Mission rapide</span>
              </button>
            </div>

            {/* Custom Name & Flag Editor */}
            {isGuest ? (
              <GuestNoticeCard
                title="Personnalisation planétaire (mode connecté)"
                description="Connecte-toi pour renommer tes planètes, poser des drapeaux cosmiques et sauvegarder ta galaxie dans le cloud."
                onConnect={onOpenConnectPrompt}
              />
            ) : (
              <div className="pt-3 border-t border-slate-200 dark:border-[#2C3174] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <form
                  onSubmit={handleSavePlanetName}
                  className="flex items-center gap-2 flex-1"
                >
                  <input
                    type="text"
                    maxLength={28}
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    placeholder={`Renommer ${activeSubject.name}...`}
                    className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-200 dark:border-[#2C3174] text-xs font-semibold"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] px-3 rounded-xl bg-violet-600 text-white text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    Renommer
                  </button>
                </form>

                <div className="flex items-center gap-1 overflow-x-auto">
                  <Flag className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-1" />
                  {PLANET_FLAG_OPTIONS.map((emoji) => {
                    const selected =
                      galaxyPrefs.planetFlags?.[activeSubjectId] === emoji;
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleToggleFlag(emoji)}
                        className={`min-h-[36px] min-w-[36px] rounded-lg border text-sm flex items-center justify-center cursor-pointer ${
                          selected
                            ? 'bg-amber-400 border-slate-950'
                            : 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2C3174]'
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Search chapters */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un chapitre lunaire..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] text-sm"
            />
          </div>

          {/* Official Bank Chapters for Active Planet */}
          {!searchQuery.trim() && bankChapters.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Chapitres officiels {GRADE_LABELS[state.profile.grade]}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {bankChapters.map((ch) => (
                  <button
                    key={ch.name}
                    type="button"
                    onClick={() => handleLaunchBankChapter(ch.name)}
                    className="min-h-[52px] text-left rounded-2xl p-3.5 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2B3070] hover:border-amber-400 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {ch.name}
                      </p>
                      <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                        {ch.count} questions
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold shrink-0">
                      Quiz
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Lunar Chapters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredChapters.map((chapter) => (
              <div
                key={chapter.id}
                className="rounded-2xl p-4 bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#2B3070] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-xs font-bold text-indigo-600 dark:text-amber-300">
                    🌙 {chapter.orbitTag} · {chapter.durationMin} min
                  </p>
                  <h4 className="text-base font-extrabold text-slate-950 dark:text-white">
                    {chapter.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {chapter.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLaunchChapterQuiz(chapter)}
                    className="pop-btn flex-1 min-h-[44px] px-3 rounded-xl bg-violet-600 text-white text-xs font-extrabold border-2 border-slate-950 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Quiz ({chapter.questions.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectChapter(chapter)}
                    className="min-h-[44px] px-3 rounded-xl bg-[#EFE2BC] text-slate-950 text-xs font-extrabold border-2 border-slate-950 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Notions</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenFlashcardsForChapter(chapter)}
                    className="min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-[#191C4A] text-slate-800 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{chapter.flashcards.length}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION: MISSIONS & PERSONAL GOALS */}
      {sectionTab === 'missions' && (
        <section className="space-y-5">
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              Missions galactiques
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GALACTIC_MISSIONS.map((mission) => {
                const value =
                  mission.kind === 'quizzes'
                    ? progressSnapshot.quizzes
                    : mission.kind === 'flashcards'
                    ? progressSnapshot.flashcards
                    : mission.kind === 'planets'
                    ? progressSnapshot.unlockedPlanets.length
                    : progressSnapshot.xp;
                const pct = Math.min(
                  100,
                  Math.round((value / mission.target) * 100)
                );
                const done = value >= mission.target;
                return (
                  <div
                    key={mission.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                          {mission.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {mission.description}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-lg text-[11px] font-extrabold shrink-0 ${
                          done
                            ? 'bg-emerald-400 text-slate-950'
                            : 'bg-amber-400/20 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {done ? 'Validée' : `+${mission.rewardPoints} pts`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-[#0D0F2B] overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                      {Math.min(value, mission.target)} / {mission.target}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              Mes objectifs personnels
            </h2>
            {isGuest ? (
              <GuestNoticeCard
                title="Objectifs personnels (compte requis)"
                description="Connecte-toi pour fixer tes propres objectifs hebdomadaires dans ta galaxie."
                onConnect={onOpenConnectPrompt}
              />
            ) : (
              <>
                <form
                  onSubmit={handleAddPersonalGoal}
                  className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    required
                    value={goalTitleDraft}
                    onChange={(e) => setGoalTitleDraft(e.target.value)}
                    placeholder="Ex : Faire 5 quiz de Maths cette semaine"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={goalTargetDraft}
                    onChange={(e) =>
                      setGoalTargetDraft(Number(e.target.value) || 1)
                    }
                    className="w-24 min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-[#0D0F2B] border border-slate-300 dark:border-[#2F3478] text-sm font-mono-num"
                  />
                  <button
                    type="submit"
                    className="pop-btn min-h-[44px] px-4 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs border-2 border-slate-950 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Ajouter</span>
                  </button>
                </form>

                <div className="space-y-2">
                  {(galaxyPrefs.personalGoals ?? []).map((goal) => (
                    <div
                      key={goal.id}
                      className="p-3.5 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-950 dark:text-white truncate">
                          {goal.title}
                        </p>
                        <p className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
                          {goal.currentCount} / {goal.targetCount}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!goal.completed ? (
                          <button
                            type="button"
                            onClick={() => handleIncrementPersonalGoal(goal.id)}
                            className="min-h-[40px] px-3 rounded-xl bg-emerald-400 text-slate-950 text-xs font-extrabold border border-slate-950 cursor-pointer"
                          >
                            +1
                          </button>
                        ) : (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeletePersonalGoal(goal.id)}
                          aria-label="Supprimer cet objectif"
                          className="min-h-[40px] min-w-[40px] rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* SECTION: MUSEUM & CONSTELLATIONS & TROPHIES */}
      {sectionTab === 'museum' && (
        <section className="space-y-5">
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <span>Trophées & Collection de Constellations</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GALAXY_TROPHIES.map((trophy) => {
                const value =
                  trophy.kind === 'quizzes'
                    ? progressSnapshot.quizzes
                    : trophy.kind === 'flashcards'
                    ? progressSnapshot.flashcards
                    : trophy.kind === 'planets'
                    ? progressSnapshot.unlockedPlanets.length
                    : progressSnapshot.xp;
                const unlocked = value >= trophy.target;
                return (
                  <div
                    key={trophy.id}
                    className={`p-4 rounded-2xl border flex items-center gap-3 ${
                      unlocked
                        ? 'bg-amber-50 dark:bg-[#191D4D] border-amber-400'
                        : 'bg-white dark:bg-[#13153A] border-slate-200 dark:border-[#343982] opacity-65'
                    }`}
                  >
                    <span className="text-3xl">{trophy.emoji}</span>
                    <div>
                      <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                        {trophy.name}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {trophy.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] space-y-2.5">
            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
              Musée des découvertes ({state.recentChapterIds.length} chapitre(s) exploré(s))
            </h3>
            <div className="flex flex-wrap gap-2">
              {PLANET_SUBJECTS.map((p) => {
                const explored = progressSnapshot.unlockedPlanets.includes(p.id);
                return (
                  <div
                    key={p.id}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-2 ${
                      explored
                        ? 'bg-violet-50 dark:bg-violet-950/30 border-violet-400 text-violet-900 dark:text-amber-300'
                        : 'bg-slate-50 dark:bg-[#0D0F2B] border-slate-200 dark:border-[#2C3174] text-slate-500'
                    }`}
                  >
                    <PlanetIcon subjectId={p.id} size={18} />
                    <span>
                      Constellation {customPlanetName(p.id, p.name)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* SECTION: STATS */}
      {sectionTab === 'stats' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PLANET_SUBJECTS.map((planet) => {
            const stats = getSubjectStats(state, planet.id);
            return (
              <div
                key={planet.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#13153A] border border-slate-200 dark:border-[#343982] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <PlanetIcon subjectId={planet.id} size={34} />
                  <div>
                    <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                      {customPlanetName(planet.id, planet.name)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {stats.missionsCount} quiz · {stats.stars}/3 étoiles
                    </p>
                  </div>
                </div>
                <span className="text-base font-extrabold font-mono-num text-amber-600 dark:text-amber-300">
                  {stats.missionsCount > 0 ? `${stats.averagePercent}%` : '—'}
                </span>
              </div>
            );
          })}
        </section>
      )}

      {/* SECTION: SHOP */}
      {sectionTab === 'shop' && (
        <GalaxyShopPanel
          state={state}
          isGuest={isGuest}
          onOpenConnectPrompt={onOpenConnectPrompt}
          selectedPlanetId={activeSubjectId}
          onUnlockShopItem={onUnlockShopItem}
          onEquipShopItem={onEquipShopItem}
        />
      )}
    </div>
  );
};
