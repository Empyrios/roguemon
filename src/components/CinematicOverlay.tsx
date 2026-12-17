import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Flame, ShieldAlert, Sparkles, Swords, Zap } from 'lucide-react';

export type CinematicKind =
  | 'boss_intro'
  | 'boss_phase'
  | 'rival_intro'
  | 'echo_finale'
  | 'exceptional'
  | 'transform'
  | 'capture'
  | 'discovery';

export interface CinematicBannerData {
  id: number;
  kind: CinematicKind;
  eyebrow: string;
  title: string;
  subtitle?: string;
  accentColor?: string;
  durationMs?: number;
}

interface CinematicOverlayProps {
  banner: CinematicBannerData | null;
  reducedMotion?: boolean;
  onDismiss: () => void;
}

const KIND_STYLES: Record<
  CinematicKind,
  { gradient: string; border: string; text: string; icon: React.ReactNode }
> = {
  boss_intro: {
    gradient: 'from-rose-950/95 via-slate-950/95 to-amber-950/95',
    border: 'border-rose-400',
    text: 'text-rose-200',
    icon: <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />,
  },
  boss_phase: {
    gradient: 'from-orange-950/95 via-rose-950/95 to-slate-950/95',
    border: 'border-amber-400',
    text: 'text-amber-200',
    icon: <Flame className="w-5 h-5 text-amber-400 shrink-0" />,
  },
  rival_intro: {
    gradient: 'from-indigo-950/95 via-slate-950/95 to-rose-950/95',
    border: 'border-indigo-400',
    text: 'text-indigo-200',
    icon: <Swords className="w-5 h-5 text-rose-400 shrink-0" />,
  },
  echo_finale: {
    gradient: 'from-amber-950/95 via-fuchsia-950/95 to-indigo-950/95',
    border: 'border-amber-300',
    text: 'text-amber-200',
    icon: <Crown className="w-5 h-5 text-amber-300 shrink-0" />,
  },
  exceptional: {
    gradient: 'from-amber-950/95 via-slate-950/95 to-purple-950/95',
    border: 'border-amber-400',
    text: 'text-amber-200',
    icon: <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />,
  },
  transform: {
    gradient: 'from-fuchsia-950/95 via-cyan-950/95 to-slate-950/95',
    border: 'border-cyan-300',
    text: 'text-cyan-200',
    icon: <Zap className="w-5 h-5 text-cyan-300 shrink-0" />,
  },
  capture: {
    gradient: 'from-emerald-950/95 via-slate-950/95 to-amber-950/95',
    border: 'border-emerald-400',
    text: 'text-emerald-200',
    icon: <Sparkles className="w-5 h-5 text-emerald-300 shrink-0" />,
  },
  discovery: {
    gradient: 'from-purple-950/95 via-slate-950/95 to-sky-950/95',
    border: 'border-purple-400',
    text: 'text-purple-200',
    icon: <Sparkles className="w-5 h-5 text-purple-300 shrink-0" />,
  },
};

/**
 * Non-blocking, always-skippable cinematic encounter banner.
 * Auto-dismisses reliably and supports click/tap or Escape/Enter/Space skip
 * so no cinematic sequence can ever softlock the player.
 */
export const CinematicOverlay: React.FC<CinematicOverlayProps> = ({
  banner,
  reducedMotion = false,
  onDismiss,
}) => {
  useEffect(() => {
    if (!banner) return;
    const ms = reducedMotion ? Math.min(900, banner.durationMs ?? 1500) : (banner.durationMs ?? 1900);
    const timer = window.setTimeout(onDismiss, ms);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [banner, reducedMotion, onDismiss]);

  return (
    <AnimatePresence>
      {banner && (
        <motion.div
          key={banner.id}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.96 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
          transition={{ duration: reducedMotion ? 0.08 : 0.24 }}
          role="status"
          aria-live="assertive"
          onClick={onDismiss}
          className="absolute inset-x-3 top-14 sm:top-16 z-40 flex justify-center pointer-events-auto cursor-pointer"
        >
          <div
            className={`w-full max-w-lg rounded-xl border-2 bg-gradient-to-r px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3 ${KIND_STYLES[banner.kind].gradient} ${KIND_STYLES[banner.kind].border}`}
            style={
              banner.accentColor
                ? { boxShadow: `0 0 24px ${banner.accentColor}55` }
                : undefined
            }
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {KIND_STYLES[banner.kind].icon}
              <div className="min-w-0">
                <div className={`font-pixel text-[9px] uppercase tracking-wider ${KIND_STYLES[banner.kind].text}`}>
                  {banner.eyebrow}
                </div>
                <div className="font-pixel text-xs sm:text-sm text-white truncate">
                  {banner.title}
                </div>
                {banner.subtitle && (
                  <div className="text-[11px] text-slate-300 truncate">{banner.subtitle}</div>
                )}
              </div>
            </div>
            <span className="shrink-0 font-pixel text-[8px] text-slate-400 border border-slate-600/80 rounded px-1.5 py-0.5 bg-slate-950/60">
              SKIP
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
