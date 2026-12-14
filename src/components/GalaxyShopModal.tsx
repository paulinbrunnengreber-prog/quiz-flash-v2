import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Lock,
  Rocket,
  Satellite,
  ShoppingBag,
  Sparkles,
  Stars,
  UserCheck,
  X,
} from 'lucide-react';
import {
  GALACTIC_SHOP_ITEMS,
  GalacticShopCategory,
  GalacticShopItem,
} from '../data/cosmetics';
import { PLANET_SUBJECTS } from '../data/curriculum';
import { AppState, SubjectId } from '../types';
import { PlanetIcon } from './PlanetIcons';
import { GuestNoticeCard } from './GuestNoticeCard';

interface GalaxyShopPanelProps {
  state: AppState;
  isGuest?: boolean;
  onOpenConnectPrompt?: () => void;
  selectedPlanetId: SubjectId;
  onUnlockShopItem: (item: GalacticShopItem) => void;
  onEquipShopItem: (item: GalacticShopItem, targetPlanetId?: SubjectId) => void;
  onClose?: () => void;
}

const CATEGORY_TABS: { id: 'all' | 'owned' | GalacticShopCategory; label: string }[] = [
  { id: 'all', label: 'Tout' },
  { id: 'owned', label: 'Inventaire' },
  { id: 'rockets', label: 'Fusées' },
  { id: 'satellites', label: 'Satellites' },
  { id: 'decorations', label: 'Décors' },
  { id: 'planetSkins', label: 'Planètes' },
  { id: 'galaxyBgs', label: 'Fonds' },
  { id: 'profile', label: 'Profil' },
];

export const GalaxyShopPanel: React.FC<GalaxyShopPanelProps> = ({
  state,
  isGuest = false,
  onOpenConnectPrompt,
  selectedPlanetId,
  onUnlockShopItem,
  onEquipShopItem,
  onClose,
}) => {
  const [category, setCategory] = useState<'all' | 'owned' | GalacticShopCategory>('all');
  const [previewItem, setPreviewItem] = useState<GalacticShopItem | null>(
    GALACTIC_SHOP_ITEMS[1] ?? GALACTIC_SHOP_ITEMS[0]
  );
  const [skinPlanetTarget, setSkinPlanetTarget] = useState<SubjectId>(selectedPlanetId);

  const shop = state.shop;
  const ownedSet = useMemo(() => new Set(shop.unlockedItemIds), [shop.unlockedItemIds]);

  const filteredItems = useMemo(() => {
    if (category === 'all') return GALACTIC_SHOP_ITEMS;
    if (category === 'owned') {
      return GALACTIC_SHOP_ITEMS.filter((it) => ownedSet.has(it.id));
    }
    return GALACTIC_SHOP_ITEMS.filter((it) => it.category === category);
  }, [category, ownedSet]);

  const isItemEquipped = (item: GalacticShopItem): boolean => {
    switch (item.category) {
      case 'rockets':
        return shop.equippedRocketId === item.id;
      case 'satellites':
        return shop.equippedSatelliteId === item.id;
      case 'decorations':
        return shop.equippedDecorIds.includes(item.id);
      case 'galaxyBgs':
        return shop.equippedGalaxyBgId === item.id;
      case 'planetSkins':
        return shop.equippedPlanetSkins[skinPlanetTarget] === item.id;
      case 'profile': {
        const cust = state.profile.customization;
        if (!cust || !item.profileTarget) return false;
        if (item.profileTarget.kind === 'avatar') {
          return cust.avatarMode === 'preset' && cust.avatarPresetId === item.profileTarget.presetId;
        }
        if (item.profileTarget.kind === 'frame') {
          return cust.avatarFrameId === item.profileTarget.presetId;
        }
        if (item.profileTarget.kind === 'banner') {
          return cust.bannerMode === 'preset' && cust.bannerPresetId === item.profileTarget.presetId;
        }
        if (item.profileTarget.kind === 'title') {
          return cust.customTitle === item.profileTarget.presetId;
        }
        return false;
      }
      default:
        return false;
    }
  };

  return (
    <div className="rounded-3xl bg-[#FFFDF7] dark:bg-[#13153A] border-2 border-slate-950 dark:border-amber-400 shadow-[0_6px_0_#09091a] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 bg-gradient-to-r from-[#FEF3C7] via-[#FFF8E7] to-[#EFE2BC] dark:from-[#181C4D] dark:via-[#141740] dark:to-[#1F1746] border-b-2 border-slate-950/15 dark:border-[#2E347A] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-400 text-slate-950 border-2 border-slate-950 flex items-center justify-center shadow-[0_2px_0_#09091a]">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              Boutique galactique gratuite
              <span className="px-2 py-0.5 rounded-lg bg-emerald-400/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-[11px] font-extrabold">
                100 % points virtuels
              </span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Gagne des points grâce à tes quiz et flashcards · Aucun achat réel, aucun tirage aléatoire.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 border-2 border-slate-950 font-mono-num font-extrabold text-sm shadow-[0_2px_0_#09091a] flex items-center gap-1.5">
            <Stars className="w-4 h-4" />
            <span>{shop.virtualPoints.toLocaleString('fr-FR')} pts</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la boutique"
              className="p-2 rounded-xl bg-white/80 dark:bg-[#0D0F2B] border-2 border-slate-950/20 dark:border-[#343982] text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Guest notice */}
      {isGuest && (
        <div className="px-5 pt-4">
          <GuestNoticeCard
            title="Boutique en aperçu (mode invité)"
            description="Tu peux parcourir tous les objets cosmiques 100 % gratuits. Connecte-toi pour débloquer et équiper fusées, satellites, décors et skins dans ta galaxie."
            onConnect={onOpenConnectPrompt}
          />
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="px-5 pt-4 flex flex-wrap gap-2">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-400 text-slate-950 border-slate-950 shadow-[0_2px_0_#09091a]'
                  : 'bg-[#FFF8E7] dark:bg-[#0D0F2B] text-slate-700 dark:text-slate-300 border-slate-950/20 dark:border-[#2C3174] hover:border-amber-400'
              }`}
            >
              {tab.label}
              {tab.id === 'owned' && ` (${ownedSet.size})`}
            </button>
          );
        })}
      </div>

      {/* Content split: Live Preview + Grid */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Preview Pane */}
        <div className="lg:col-span-4">
          {previewItem && (
            <div className="rounded-2xl bg-[#FFF8E7] dark:bg-[#0D0F2B] border-2 border-slate-950 dark:border-[#343982] p-4 space-y-4 sticky top-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-amber-300">
                  <Eye className="w-3.5 h-3.5" />
                  Aperçu en direct
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-slate-950/10 dark:bg-white/10 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  {previewItem.pricePoints === 0 ? 'Inclus' : `${previewItem.pricePoints} pts`}
                </span>
              </div>

              {/* Visual stage */}
              <div
                className="relative h-36 rounded-2xl border-2 border-slate-950 overflow-hidden flex items-center justify-center"
                style={{
                  background:
                    previewItem.previewStyle ||
                    `radial-gradient(circle at 50% 45%, ${previewItem.accentHex}33, #0D0F2B 75%)`,
                }}
              >
                <div
                  className="absolute inset-0 opacity-60 pointer-events-none"
                  style={{
                    backgroundImage:
                      'radial-gradient(2px 2px at 18% 28%, #FFFFFF, transparent), radial-gradient(2px 2px at 80% 34%, #FDE047, transparent), radial-gradient(1.5px 1.5px at 38% 72%, #FFFFFF, transparent)',
                  }}
                />
                {previewItem.category === 'planetSkins' ? (
                  <div className="relative flex items-center justify-center">
                    <div
                      className="absolute w-24 h-24 rounded-full border-2 border-dashed animate-spin"
                      style={{
                        borderColor: previewItem.accentHex,
                        animationDuration: '14s',
                      }}
                    />
                    <PlanetIcon subjectId={skinPlanetTarget} size={56} />
                  </div>
                ) : (
                  <div className="relative z-10 flex flex-col items-center gap-1.5">
                    <span className="text-5xl drop-shadow-md">{previewItem.emoji}</span>
                    {previewItem.category === 'rockets' && (
                      <Rocket className="w-4 h-4 text-amber-300" />
                    )}
                    {previewItem.category === 'satellites' && (
                      <Satellite className="w-4 h-4 text-sky-300" />
                    )}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-extrabold text-base text-slate-950 dark:text-white">
                  {previewItem.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {previewItem.description}
                </p>
              </div>

              {/* Planet selector when previewing a planet skin */}
              {previewItem.category === 'planetSkins' && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Appliquer sur la planète :
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {PLANET_SUBJECTS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSkinPlanetTarget(p.id)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          skinPlanetTarget === p.id
                            ? 'bg-amber-400 text-slate-950 border-slate-950'
                            : 'bg-white dark:bg-[#151845] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-[#30367A]'
                        }`}
                      >
                        <PlanetIcon subjectId={p.id} size={14} />
                        <span>{p.name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Action button */}
              {isGuest ? (
                <button
                  type="button"
                  onClick={onOpenConnectPrompt}
                  className="pop-btn w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-sm border-2 border-slate-950 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Se connecter pour débloquer</span>
                </button>
              ) : ownedSet.has(previewItem.id) ? (
                <button
                  type="button"
                  onClick={() =>
                    onEquipShopItem(
                      previewItem,
                      previewItem.category === 'planetSkins' ? skinPlanetTarget : undefined
                    )
                  }
                  className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl font-extrabold text-sm border-2 flex items-center justify-center gap-2 cursor-pointer ${
                    isItemEquipped(previewItem)
                      ? 'bg-emerald-400/20 text-emerald-700 dark:text-emerald-300 border-emerald-500'
                      : 'pop-btn bg-amber-400 text-slate-950 border-slate-950 shadow-[0_3px_0_#09091a]'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {isItemEquipped(previewItem)
                      ? previewItem.category === 'decorations' ||
                        previewItem.category === 'planetSkins'
                        ? 'Équipé (cliquer pour retirer)'
                        : 'Équipé actuellement'
                      : 'Équiper dans ma galaxie'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={shop.virtualPoints < previewItem.pricePoints}
                  onClick={() => onUnlockShopItem(previewItem)}
                  className="pop-btn w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-amber-400 disabled:bg-slate-200 dark:disabled:bg-[#191D4D] text-slate-950 disabled:text-slate-500 font-extrabold text-sm border-2 border-slate-950 shadow-[0_3px_0_#09091a] disabled:shadow-none flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {shop.virtualPoints >= previewItem.pricePoints ? (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Débloquer ({previewItem.pricePoints} pts)</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>
                        Il manque {previewItem.pricePoints - shop.virtualPoints} pts
                      </span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Items Catalog Grid */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
            {filteredItems.map((item) => {
              const owned = ownedSet.has(item.id);
              const equipped = isItemEquipped(item);
              const isSelectedPreview = previewItem?.id === item.id;
              const affordable = shop.virtualPoints >= item.pricePoints;

              return (
                <div
                  key={item.id}
                  onClick={() => setPreviewItem(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewItem(item);
                    }
                  }}
                  className={`rounded-2xl p-3.5 border-2 text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelectedPreview
                      ? 'bg-[#FEF3C7] dark:bg-[#1F2462] border-slate-950 dark:border-amber-400 shadow-[0_3px_0_#09091a]'
                      : 'bg-[#FFF8E7] dark:bg-[#0D0F2B] border-slate-950/20 dark:border-[#2C3174] hover:border-slate-950 dark:hover:border-amber-400'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-11 h-11 rounded-xl border-2 border-slate-950 flex items-center justify-center text-2xl shrink-0"
                      style={{ backgroundColor: `${item.accentHex}30` }}
                    >
                      {item.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-sm text-slate-950 dark:text-white truncate">
                          {item.name}
                        </p>
                        {equipped && (
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-400 text-slate-950 text-[10px] font-extrabold shrink-0">
                            Équipé
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-950/10 dark:border-white/10">
                    {owned ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
                        <UserCheck className="w-3.5 h-3.5" />
                        Dans l’inventaire
                      </span>
                    ) : (
                      <span
                        className={`text-xs font-extrabold font-mono-num ${
                          affordable
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.pricePoints} pts
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewItem(item);
                        }}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white dark:bg-[#151845] border border-slate-950/25 dark:border-[#343982] text-[11px] font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        Aperçu
                      </button>
                      {!isGuest && (owned ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEquipShopItem(
                              item,
                              item.category === 'planetSkins' ? skinPlanetTarget : undefined
                            );
                          }}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 border border-slate-950 text-[11px] font-extrabold cursor-pointer"
                        >
                          {equipped ? 'Retirer/Actif' : 'Équiper'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={(e) => {
                            e.stopPropagation();
                            onUnlockShopItem(item);
                          }}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-amber-400 disabled:bg-slate-200 dark:disabled:bg-[#191D4D] text-slate-950 disabled:text-slate-400 border border-slate-950 disabled:border-transparent text-[11px] font-extrabold cursor-pointer disabled:cursor-not-allowed"
                        >
                          Débloquer
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
