import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, CloudOff, Loader2, Search, X } from 'lucide-react';
import { LootRarity } from '../../types/pokemon';
import { StandardRarityTier } from '../../data/contentExpansion';

export type ApprovedRarityTier =
  | 'normal'
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'primordial';

export type AnyRarityTier = ApprovedRarityTier | StandardRarityTier | LootRarity;

export function resolveRarityTier(rarity: AnyRarityTier): ApprovedRarityTier {
  if (rarity in RARITY_VISUALS) return rarity as ApprovedRarityTier;
  switch (rarity) {
    case 'poke':
      return 'common';
    case 'great':
      return 'uncommon';
    case 'ultra':
      return 'rare';
    case 'rogue':
      return 'legendary';
    case 'master':
      return 'primordial';
    case 'cursed':
      return 'mythic';
    case 'divine':
      return 'primordial';
    default:
      return 'normal';
  }
}

/**
 * Approved 8-tier Rarity Visual System (Colour + Non-Colour Glyph & Shape Label).
 * Normal (Grey), Common (Blue), Uncommon (Green), Rare (Purple),
 * Epic (Pink), Legendary (Orange), Mythic (Red), Primordial (Rainbow).
 */
export interface RarityVisualSpec {
  label: string;
  symbol: string;
  tierRank: number;
  badgeClass: string;
  borderClass: string;
  glowColor: string;
  revealDurationMs: number;
}

export const RARITY_VISUALS: Record<ApprovedRarityTier, RarityVisualSpec> = {
  normal: {
    label: 'Normal',
    symbol: '○',
    tierRank: 1,
    badgeClass: 'bg-slate-800 text-slate-200 border-slate-500/80',
    borderClass: 'border-slate-500/75',
    glowColor: 'rgba(148, 163, 184, 0.25)',
    revealDurationMs: 180,
  },
  common: {
    label: 'Common',
    symbol: '◇',
    tierRank: 2,
    badgeClass: 'bg-sky-950 text-sky-200 border-sky-400/80',
    borderClass: 'border-sky-400/80',
    glowColor: 'rgba(56, 189, 248, 0.35)',
    revealDurationMs: 240,
  },
  uncommon: {
    label: 'Uncommon',
    symbol: '◆',
    tierRank: 3,
    badgeClass: 'bg-emerald-950 text-emerald-200 border-emerald-400/80',
    borderClass: 'border-emerald-400/85',
    glowColor: 'rgba(52, 211, 153, 0.42)',
    revealDurationMs: 300,
  },
  rare: {
    label: 'Rare',
    symbol: '★',
    tierRank: 4,
    badgeClass: 'bg-purple-950 text-purple-200 border-purple-400/85',
    borderClass: 'border-purple-400/90',
    glowColor: 'rgba(192, 132, 252, 0.5)',
    revealDurationMs: 420,
  },
  epic: {
    label: 'Epic',
    symbol: '✦',
    tierRank: 5,
    badgeClass: 'bg-pink-950 text-pink-200 border-pink-400/90',
    borderClass: 'border-pink-400',
    glowColor: 'rgba(244, 114, 182, 0.58)',
    revealDurationMs: 560,
  },
  legendary: {
    label: 'Legendary',
    symbol: '❖',
    tierRank: 6,
    badgeClass: 'bg-orange-950 text-orange-200 border-orange-400',
    borderClass: 'border-orange-400',
    glowColor: 'rgba(251, 146, 60, 0.68)',
    revealDurationMs: 720,
  },
  mythic: {
    label: 'Mythic',
    symbol: '❂',
    tierRank: 7,
    badgeClass: 'bg-red-950 text-red-200 border-red-400',
    borderClass: 'border-red-500',
    glowColor: 'rgba(239, 68, 68, 0.78)',
    revealDurationMs: 880,
  },
  primordial: {
    label: 'Primordial',
    symbol: '✧',
    tierRank: 8,
    badgeClass: 'primordial-bg text-slate-950 font-bold border-white',
    borderClass: 'primordial-border',
    glowColor: 'rgba(236, 72, 153, 0.85)',
    revealDurationMs: 1050,
  },
};

export const RarityBadge: React.FC<{
  rarity: AnyRarityTier;
  compact?: boolean;
  className?: string;
}> = ({ rarity, compact = false, className = '' }) => {
  const tier = resolveRarityTier(rarity);
  const spec = RARITY_VISUALS[tier] ?? RARITY_VISUALS.normal;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border font-pixel uppercase leading-none ${
        compact ? 'px-1.5 py-0.5 text-[8px]' : 'px-2 py-0.5 text-[9px]'
      } ${spec.badgeClass} ${className}`}
      aria-label={`Rarity: ${spec.label}`}
    >
      <span aria-hidden="true">{spec.symbol}</span>
      <span>{spec.label}</span>
    </span>
  );
};

/**
 * Rolling numerical counter that smoothly interpolates values while keeping
 * the authoritative final value accessible immediately.
 */
export const RollingCounter: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
  reducedMotion?: boolean;
  className?: string;
}> = ({ value, suffix = '', prefix = '', reducedMotion = false, className = '' }) => {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (reducedMotion || prevRef.current === value) {
      prevRef.current = value;
      setDisplay(value);
      return;
    }
    const startVal = prevRef.current;
    const diff = value - startVal;
    const duration = Math.min(380, Math.max(140, Math.abs(diff) * 6));
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      prevRef.current = value;
    };
  }, [value, reducedMotion]);

  return (
    <span
      className={`tabular-nums ${className}`}
      aria-label={`${prefix}${value}${suffix}`}
    >
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

/**
 * Confirmed Local Save Status indicator (Issue #131).
 * Never displays "Saved" before persistence is confirmed.
 */
export const SaveStatusPill: React.FC<{
  savedAt: number | null;
  saving?: boolean;
  offlineLocal?: boolean;
  compact?: boolean;
}> = ({ savedAt, saving = false, offlineLocal = true, compact = false }) => {
  const timeLabel = savedAt
    ? new Date(savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-pixel text-[9px] select-none ${
        saving
          ? 'bg-amber-950/80 border-amber-400/60 text-amber-200'
          : savedAt
            ? 'bg-emerald-950/75 border-emerald-400/50 text-emerald-200'
            : 'bg-slate-900/80 border-slate-700 text-slate-400'
      }`}
      title={
        saving
          ? 'Saving local progress...'
          : savedAt
            ? `Confirmed local save at ${timeLabel}`
            : 'Local save ready'
      }
    >
      {saving ? (
        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
      ) : savedAt ? (
        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
      ) : (
        <CloudOff className="w-3 h-3 shrink-0" />
      )}
      <span>
        {saving
          ? 'Saving…'
          : savedAt
            ? compact
              ? 'Saved ✓'
              : `Saved ${timeLabel}${offlineLocal ? ' · Local' : ''}`
            : 'Local Save'}
      </span>
    </div>
  );
};

/**
 * Sliding Tab Bar with restrained spring glide (Issue #135).
 */
export interface TabOption<T extends string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export function SpringTabBar<T extends string>({
  tabs,
  activeId,
  onChange,
  layoutGroupId,
  reducedMotion = false,
  className = '',
}: {
  tabs: TabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  layoutGroupId: string;
  reducedMotion?: boolean;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1 p-1 bg-slate-950/90 border border-slate-800 rounded-lg ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative flex-1 min-h-[38px] px-2.5 py-1.5 rounded-md font-pixel text-[10px] flex items-center justify-center gap-1.5 transition-colors z-10 ${
              active ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={
                  reducedMotion
                    ? { duration: 0.01 }
                    : { type: 'spring', stiffness: 420, damping: 32 }
                }
                className="absolute inset-0 rounded-md bg-gradient-to-b from-indigo-600 to-indigo-700 border border-indigo-300/70 shadow-sm -z-10"
              />
            )}
            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span className="truncate">{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={`px-1 py-0.5 rounded text-[8px] font-mono ${
                  active ? 'bg-slate-950/40 text-amber-200' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Expandable Search input that morphs from a compact button into a labelled input
 * with immediate focus and a clear/collapse action (Issue #135).
 */
export const ExpandableSearch: React.FC<{
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}> = ({ value, onChange, placeholder = 'Search…', ariaLabel = 'Search' }) => {
  const [expanded, setExpanded] = useState(Boolean(value));
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (expanded) {
      inputRef.current?.focus();
    }
  }, [expanded]);

  if (!expanded && !value) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-label={ariaLabel}
        className="min-h-[38px] px-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-slate-200 font-pixel text-[10px] inline-flex items-center gap-1.5 transition"
      >
        <Search className="w-3.5 h-3.5 text-amber-300" />
        <span className="hidden sm:inline">Search</span>
      </button>
    );
  }

  return (
    <div className="relative flex items-center min-w-[160px] sm:min-w-[210px]">
      <Search className="w-3.5 h-3.5 text-amber-300 absolute left-2.5 pointer-events-none" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full min-h-[38px] pl-8 pr-8 rounded-lg bg-slate-950 border border-amber-400/70 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300"
      />
      <button
        type="button"
        onClick={() => {
          onChange('');
          setExpanded(false);
        }}
        aria-label="Clear search"
        className="absolute right-1.5 p-1 rounded text-slate-400 hover:text-white"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

/**
 * Tactile Switch with thumb spring-squash micro-interaction (Atlas: Switch Squash).
 * Respects reducedMotion and exposes proper ARIA role="switch".
 */
export const SquashSwitch: React.FC<{
  checked: boolean;
  onToggle: () => void;
  label: string;
  description?: string;
  accent?: 'emerald' | 'indigo' | 'amber';
  reducedMotion?: boolean;
}> = ({ checked, onToggle, label, description, accent = 'emerald', reducedMotion = false }) => {
  const trackActive =
    accent === 'amber'
      ? 'bg-amber-500 border-amber-300'
      : accent === 'indigo'
        ? 'bg-indigo-500 border-indigo-300'
        : 'bg-emerald-500 border-emerald-300';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors ${
        checked
          ? 'bg-slate-900/95 border-slate-600/90 text-white'
          : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
      }`}
    >
      <div className="min-w-0">
        <div className="font-pixel text-[10px] leading-tight truncate">{label}</div>
        {description && <div className="text-[10px] text-slate-400 truncate mt-0.5">{description}</div>}
      </div>
      <span
        aria-hidden="true"
        className={`relative inline-flex items-center w-11 h-6 rounded-full border p-0.5 shrink-0 transition-colors ${
          checked ? trackActive : 'bg-slate-800 border-slate-600'
        }`}
      >
        <motion.span
          layout
          transition={
            reducedMotion
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 520, damping: 28 }
          }
          animate={
            reducedMotion
              ? undefined
              : { scaleX: [1, 1.24, 1], scaleY: [1, 0.86, 1] }
          }
          className={`w-4.5 h-4.5 rounded-full bg-white shadow-md ${checked ? 'ml-auto' : 'mr-auto'}`}
        />
      </span>
    </button>
  );
};

/**
 * Helper to update CSS --mx / --my variables for cursor-following spotlight sheen (I15).
 */
export function handleSpotlightMove(e: React.MouseEvent<HTMLElement>): void {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

