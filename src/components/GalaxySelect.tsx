import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Atom,
  BookOpen,
  Brain,
  Calculator,
  Check,
  ChevronDown,
  Cpu,
  FlaskConical,
  Globe,
  Landmark,
  Languages,
  Leaf,
  Palette,
  Scale,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { SubjectId } from '../types';
import { PlanetIcon } from './PlanetIcons';

export interface GalaxySelectOption {
  value: string;
  label: string;
  subtitle?: string;
  count?: number;
  countLabel?: string;
  group?: string;
  subjectId?: SubjectId;
  subjectSlug?: string;
  icon?: React.ReactNode;
}

interface GalaxySelectProps {
  value: string;
  onChange: (value: string) => void;
  options: GalaxySelectOption[];
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}

const SLUG_TO_SUBJECT_ID: Record<string, SubjectId> = {
  mathematiques: 'maths',
  maths: 'maths',
  francais: 'francais',
  'histoire-geographie': 'histoire-geo',
  'histoire-geo': 'histoire-geo',
  svt: 'svt',
  anglais: 'anglais',
  'physique-chimie': 'physique-chimie',
};

export function renderSubjectOrCategoryIcon(
  subjectId?: SubjectId,
  subjectSlug?: string,
  size = 22
): React.ReactNode {
  const mappedId = subjectId ?? (subjectSlug ? SLUG_TO_SUBJECT_ID[subjectSlug] : undefined);
  if (mappedId) {
    return <PlanetIcon subjectId={mappedId} size={size} className="shrink-0" />;
  }

  const slug = (subjectSlug ?? '').toLowerCase();
  const boxStyle = 'w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border border-slate-950/20 dark:border-white/15';

  if (slug.includes('nsi') || slug.includes('info') || slug.includes('techno')) {
    return (
      <span className={`${boxStyle} bg-cyan-400/20 text-cyan-600 dark:text-cyan-300`}>
        <Cpu className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('philo')) {
    return (
      <span className={`${boxStyle} bg-purple-400/20 text-purple-600 dark:text-purple-300`}>
        <Brain className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('ses') || slug.includes('eco') || slug.includes('droit')) {
    return (
      <span className={`${boxStyle} bg-amber-400/25 text-amber-700 dark:text-amber-300`}>
        <Scale className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('chimie') || slug.includes('scientifique')) {
    return (
      <span className={`${boxStyle} bg-sky-400/20 text-sky-600 dark:text-sky-300`}>
        <FlaskConical className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('physique')) {
    return (
      <span className={`${boxStyle} bg-blue-400/20 text-blue-600 dark:text-blue-300`}>
        <Atom className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (
    slug.includes('espagnol') ||
    slug.includes('allemand') ||
    slug.includes('italien') ||
    slug.includes('llce') ||
    slug.includes('langue')
  ) {
    return (
      <span className={`${boxStyle} bg-teal-400/20 text-teal-600 dark:text-teal-300`}>
        <Languages className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('hggsp') || slug.includes('geopolitique') || slug.includes('emc') || slug.includes('histoire')) {
    return (
      <span className={`${boxStyle} bg-orange-400/20 text-orange-600 dark:text-orange-300`}>
        <Landmark className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('geo')) {
    return (
      <span className={`${boxStyle} bg-emerald-400/20 text-emerald-600 dark:text-emerald-300`}>
        <Globe className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('bio') || slug.includes('svt')) {
    return (
      <span className={`${boxStyle} bg-green-400/20 text-green-600 dark:text-green-300`}>
        <Leaf className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('math')) {
    return (
      <span className={`${boxStyle} bg-amber-400/25 text-amber-700 dark:text-amber-300`}>
        <Calculator className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('art') || slug.includes('musique')) {
    return (
      <span className={`${boxStyle} bg-pink-400/20 text-pink-600 dark:text-pink-300`}>
        <Palette className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (slug.includes('litt') || slug.includes('humanite')) {
    return (
      <span className={`${boxStyle} bg-rose-400/20 text-rose-600 dark:text-rose-300`}>
        <BookOpen className="w-3.5 h-3.5" />
      </span>
    );
  }

  return null;
}

export const GalaxySelect: React.FC<GalaxySelectProps> = ({
  value,
  onChange,
  options,
  label,
  ariaLabel,
  placeholder = 'Sélectionner...',
  searchable,
  searchPlaceholder = 'Rechercher...',
  disabled = false,
  compact = false,
  className = '',
}) => {
  const selectId = useId();
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    openUpward: boolean;
  }>({
    top: 0,
    left: 0,
    width: 280,
    maxHeight: 320,
    openUpward: false,
  });

  const shouldShowSearch = searchable ?? options.length >= 6;

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q)) ||
        (opt.group && opt.group.toLowerCase().includes(q))
    );
  }, [options, query]);

  const groupedEntries = useMemo(() => {
    const hasGroups = filteredOptions.some((o) => Boolean(o.group));
    if (!hasGroups) {
      return [{ group: null as string | null, items: filteredOptions }];
    }
    const groups: { group: string | null; items: GalaxySelectOption[] }[] = [];
    const indexByGroup = new Map<string, number>();
    for (const item of filteredOptions) {
      const gName = item.group ?? 'Autres';
      const existingIdx = indexByGroup.get(gName);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(item);
      } else {
        indexByGroup.set(gName, groups.length);
        groups.push({ group: gName, items: [item] });
      }
    }
    return groups;
  }, [filteredOptions]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const margin = 12;
    const minMenuWidth = Math.min(viewportW - margin * 2, Math.max(rect.width, 240));
    const width = Math.min(viewportW - margin * 2, Math.max(rect.width, minMenuWidth));
    const left = Math.max(margin, Math.min(rect.left, viewportW - width - margin));

    const spaceBelow = viewportH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
    const availableHeight = openUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(180, Math.min(360, availableHeight - 8));
    const top = openUpward ? rect.top - 6 : rect.bottom + 6;

    setMenuPos({ top, left, width, maxHeight, openUpward });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const idx = filteredOptions.findIndex((o) => o.value === value);
    setHighlightedIndex(idx >= 0 ? idx : 0);

    const handleReposition = () => updatePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    if (shouldShowSearch) {
      const t = window.setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => {
        window.clearTimeout(t);
        window.removeEventListener('resize', handleReposition);
        window.removeEventListener('scroll', handleReposition, true);
      };
    }
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open]);

  // Outside click & Escape handling
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
      setQuery('');
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        setQuery('');
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const selectOption = (opt: GalaxySelectOption) => {
    onChange(opt.value);
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setHighlightedIndex(Math.max(0, filteredOptions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target) selectOption(target);
    }
  };

  const selectedIcon =
    selectedOption?.icon ??
    renderSubjectOrCategoryIcon(selectedOption?.subjectId, selectedOption?.subjectSlug, 22);

  let flatCounter = -1;

  return (
    <div className={`relative ${className}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
        >
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || label || placeholder}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => {
            if (prev) setQuery('');
            return !prev;
          });
        }}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between gap-2.5 text-left rounded-xl border-2 transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
          compact ? 'px-3 py-2 min-h-[40px] text-xs' : 'px-3.5 py-2.5 min-h-[44px] text-sm'
        } ${
          open
            ? 'bg-[#FFFDF5] dark:bg-[#191D4D] border-slate-950 dark:border-amber-400 shadow-[0_3px_0_#09091a] dark:shadow-[0_0_0_2px_rgba(250,204,21,0.3)]'
            : 'bg-[#FFF8E7] dark:bg-[#101336] hover:bg-[#FEF1CF] dark:hover:bg-[#171B4B] border-slate-950 dark:border-[#3A4096] shadow-[0_2px_0_#09091a] dark:shadow-[0_2px_0_#050614]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {selectedIcon}
          <div className="min-w-0 flex-1">
            <p className="font-bold text-slate-950 dark:text-white truncate">
              {selectedOption ? selectedOption.label : placeholder}
            </p>
            {selectedOption?.subtitle && !compact && (
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                {selectedOption.subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedOption?.count !== undefined && (
            <span className="px-2 py-0.5 rounded-lg bg-amber-400/90 text-slate-950 border border-slate-950 text-[11px] font-extrabold font-mono-num">
              {selectedOption.count.toLocaleString('fr-FR')}
              {selectedOption.countLabel ? ` ${selectedOption.countLabel}` : ''}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-800 dark:text-amber-300 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel || label || placeholder}
            onKeyDown={handleKeyDown}
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              transform: menuPos.openUpward ? 'translateY(-100%)' : 'translateY(0)',
            }}
            className="z-[9999] rounded-2xl bg-[#FFFDF7] dark:bg-[#111438] border-2 border-slate-950 dark:border-amber-400 shadow-[0_12px_36px_rgba(9,9,26,0.28)] dark:shadow-[0_18px_48px_rgba(3,5,20,0.85)] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          >
            {shouldShowSearch && (
              <div className="p-2.5 border-b-2 border-slate-950/10 dark:border-[#2A3078] bg-[#EFE2BC]/60 dark:bg-[#0B0D27]">
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-500 dark:text-amber-300 absolute left-3 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setHighlightedIndex(0);
                    }}
                    placeholder={searchPlaceholder}
                    className="w-full pl-9 pr-8 py-2 rounded-xl bg-white dark:bg-[#151845] border-2 border-slate-950/25 dark:border-[#394094] focus:border-slate-950 dark:focus:border-amber-400 text-xs sm:text-sm font-semibold text-slate-950 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Effacer la recherche"
                      className="absolute right-2 p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              style={{ maxHeight: menuPos.maxHeight }}
              className="overflow-y-auto overscroll-contain p-1.5 space-y-1"
            >
              {filteredOptions.length === 0 ? (
                <div className="py-6 px-4 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1">
                  <Sparkles className="w-4 h-4 mx-auto text-amber-500" />
                  <p>Aucun résultat pour « {query} »</p>
                </div>
              ) : (
                groupedEntries.map((grp) => (
                  <div key={grp.group ?? 'default'} className="space-y-0.5">
                    {grp.group && (
                      <div className="px-2.5 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-amber-300">
                        {grp.group}
                      </div>
                    )}
                    {grp.items.map((opt) => {
                      flatCounter += 1;
                      const currentFlatIdx = flatCounter;
                      const isSelected = opt.value === value;
                      const isHighlighted = currentFlatIdx === highlightedIndex;
                      const itemIcon =
                        opt.icon ??
                        renderSubjectOrCategoryIcon(opt.subjectId, opt.subjectSlug, 22);

                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setHighlightedIndex(currentFlatIdx)}
                          onClick={() => selectOption(opt)}
                          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 min-h-[42px] rounded-xl text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400 text-slate-950 border-2 border-slate-950 font-extrabold shadow-[0_2px_0_#09091a]'
                              : isHighlighted
                                ? 'bg-[#EFE2BC] dark:bg-[#1E235E] text-slate-950 dark:text-white font-bold'
                                : 'text-slate-800 dark:text-slate-200 hover:bg-[#EFE2BC]/75 dark:hover:bg-[#1A1E52] font-semibold'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {itemIcon}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs sm:text-sm truncate">{opt.label}</p>
                              {opt.subtitle && (
                                <p
                                  className={`text-[11px] truncate ${
                                    isSelected
                                      ? 'text-slate-800'
                                      : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {opt.subtitle}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {opt.count !== undefined && (
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold font-mono-num ${
                                  isSelected
                                    ? 'bg-slate-950 text-amber-300'
                                    : 'bg-slate-200/80 dark:bg-[#0D0F2B] text-slate-700 dark:text-amber-300'
                                }`}
                              >
                                {opt.count.toLocaleString('fr-FR')}
                                {opt.countLabel ? ` ${opt.countLabel}` : ''}
                              </span>
                            )}
                            {isSelected && <Check className="w-4 h-4 text-slate-950 stroke-[2.8]" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
