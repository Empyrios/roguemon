import React, { useEffect, useState } from 'react';
import {
  Play,
  Sparkles,
  Egg,
  BookOpen,
  FileJson,
  Volume2,
  VolumeX,
  Vibrate,
  Trophy,
  RotateCcw,
  HelpCircle,
  Download,
  Users,
  Film,
} from 'lucide-react';
import { MetaSave, RunState } from '../types/pokemon';
import { BIOMES } from '../data/biomes';
import { SpriteImage } from './SpriteImage';
import { handleSpotlightMove, SaveStatusPill } from './ui/VisualPrimitives';
import { audio } from '../services/audio';
import { useKeyboardNav } from '../hooks/useKeyboardNav';

interface TitleScreenProps {
  meta: MetaSave;
  activeRun: RunState | null;
  onContinueRun: () => void;
  onNewRun: () => void;
  onOpenGacha: () => void;
  onOpenPokedex: () => void;
  onOpenBackup: () => void;
  onOpenGuide: () => void;
  onOpenMultiplayer: () => void;
  onOpenAnimations: () => void;
  onOpenHallOfFame: () => void;
  onOpenMetaTree: () => void;
  onOpenPrivacy: () => void;
  onToggleMute: () => void;
  onToggleHaptics: () => void;
  onToggleLowHpBeep: () => void;
  onToggleReducedMotion: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  meta,
  activeRun,
  onContinueRun,
  onNewRun,
  onOpenGacha,
  onOpenPokedex,
  onOpenBackup,
  onOpenGuide,
  onOpenMultiplayer,
  onOpenAnimations,
  onOpenHallOfFame,
  onOpenMetaTree,
  onOpenPrivacy,
  onToggleMute,
  onToggleHaptics,
  onToggleLowHpBeep,
  onToggleReducedMotion,
}) => {
  const menuActions = [
    ...(activeRun ? [{ id: 'continue', label: 'Continue Run', action: onContinueRun }] : []),
    { id: 'new', label: 'New Run', action: onNewRun },
    { id: 'gacha', label: 'Egg Gacha', action: onOpenGacha },
    { id: 'pokedex', label: 'Pokédex', action: onOpenPokedex },
    { id: 'backup', label: 'Save Sync', action: onOpenBackup },
  ];

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [installPrompt, setInstallPrompt] = useState<{ prompt: () => Promise<void> } | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as unknown as { prompt: () => Promise<void> });
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useKeyboardNav({
    onUp: () => {
      audio.playBlip();
      setSelectedIdx((i) => (i - 1 + menuActions.length) % menuActions.length);
    },
    onDown: () => {
      audio.playBlip();
      setSelectedIdx((i) => (i + 1) % menuActions.length);
    },
    onConfirm: () => {
      audio.playConfirm();
      menuActions[selectedIdx]?.action();
    },
  });

  const activeBiome = activeRun ? BIOMES[activeRun.biomeId] : null;

  return (
    <div className="relative h-[100dvh] w-full flex flex-col justify-between bg-slate-950 safe-top safe-bottom safe-x overflow-y-auto">
      {/* Atmospheric pixel-art background behind title */}
      <img
        src="./backgrounds/space.jpg"
        alt=""
        className="fixed inset-0 w-full h-full object-cover opacity-35 pixelated pointer-events-none select-none"
      />
      <div className="fixed inset-0 bg-gradient-to-b from-slate-950/75 via-indigo-950/65 to-slate-950/95 pointer-events-none" />

      {/* Top Bar: Stats + Audio / Haptics toggles */}
      <div className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between gap-2 px-2 py-2 shrink-0">
        <div className="flex items-center gap-2 text-[11px] font-pixel text-slate-300 flex-wrap">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span>Best Classic: W{meta.highestWaveClassic}</span>
          {meta.highestWaveEndless > 0 && (
            <span className="hidden sm:inline text-fuchsia-300">· Endless: W{meta.highestWaveEndless}</span>
          )}
          {activeRun && (
            <span className="hidden md:inline-flex">
              <SaveStatusPill savedAt={activeRun.updatedAt} compact />
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleReducedMotion}
            title="Toggle Reduced Motion"
            className={`min-h-[40px] px-2 rounded border text-[10px] font-pixel ${
              meta.settings.reducedMotion
                ? 'bg-sky-900/60 border-sky-400 text-sky-200'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {meta.settings.reducedMotion ? 'MOTION: LOW' : 'MOTION: FULL'}
          </button>
          <button
            onClick={() => {
              audio.unlock();
              onToggleLowHpBeep();
            }}
            title="Toggle Low-HP Beep"
            className={`min-h-[40px] px-2.5 rounded border text-[10px] font-pixel ${
              meta.settings.lowHpBeep
                ? 'bg-rose-900/60 border-rose-400 text-rose-200'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            HP BEEP
          </button>
          <button
            onClick={onToggleHaptics}
            title="Toggle Haptic Vibration"
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded border ${
              meta.settings.haptics
                ? 'bg-emerald-900/50 border-emerald-500/60 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-500'
            }`}
          >
            <Vibrate className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              audio.unlock();
              onToggleMute();
            }}
            title="Mute / Unmute SFX"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded border bg-slate-900 border-slate-700 text-amber-300 hover:bg-slate-800"
          >
            {meta.settings.muted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Center Hero */}
      <div className="relative z-10 w-full max-w-xl mx-auto px-3 py-2 flex flex-col items-center gap-4 my-auto">
        {/* Title Logo + Rogue Pokéball Crest Emblem */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-3 sm:gap-5 mb-1">
            <SpriteImage speciesId={6} shinyTier={2} className="w-14 h-14 sm:w-20 sm:h-20 drop-shadow-[0_0_12px_rgba(56,189,248,0.45)]" />
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-amber-400/80 shadow-[0_0_24px_rgba(250,204,21,0.4)] bg-slate-950 shrink-0">
              <img
                src="./icons/logo.jpg"
                alt="Roguemon Emblem"
                className="w-full h-full object-cover pixelated"
                draggable={false}
              />
            </div>
            <SpriteImage speciesId={384} shinyTier={3} className="w-14 h-14 sm:w-20 sm:h-20 drop-shadow-[0_0_12px_rgba(244,63,94,0.45)]" />
          </div>
          <h1 className="font-pixel-title text-2xl sm:text-4xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-rose-400 to-sky-400 drop-shadow">
            ROGUEMON
          </h1>
          <p className="font-pixel text-[11px] sm:text-xs text-slate-300 tracking-wide">
            ALL 1,025 POKÉMON · 16 ARENAS · 14 FORMS · 3-TIER SHINIES
          </p>
        </div>

        {/* Continue Saved Run Card */}
        {activeRun && activeBiome && (
          <button
            onMouseMove={handleSpotlightMove}
            onClick={() => {
              audio.unlock();
              audio.playConfirm();
              onContinueRun();
            }}
            onMouseEnter={() => setSelectedIdx(0)}
            className={`spotlight-surface btn-sheen w-full text-left rpg-window rounded-xl p-3.5 transition hover:-translate-y-0.5 ${
              selectedIdx === 0 ? 'ring-2 ring-amber-400 border-amber-400' : 'border-emerald-400/65'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Play className="w-5 h-5 text-emerald-400 fill-emerald-400" />
                <span className="font-pixel text-sm text-emerald-300">CONTINUE RUN</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {(activeRun.playerMode === 'coop' || activeRun.playerMode === 'versus' || activeRun.multiplayerRoomId) && (
                  <span className="font-pixel text-[10px] bg-sky-600/80 border border-sky-300 px-1.5 py-0.5 rounded text-white">
                    2P {(activeRun.playerMode ?? activeRun.mode).toUpperCase()}
                    {activeRun.multiplayerRoomId ? ` · ${activeRun.multiplayerRoomId}` : ''}
                  </span>
                )}
                <span className="font-pixel text-[11px] bg-slate-800 border border-slate-600 px-2 py-0.5 rounded text-amber-300">
                  {(activeRun.progressionMode ?? (activeRun.mode === 'endless' ? 'endless' : 'classic')).toUpperCase()} · WAVE {activeRun.wave}
                </span>
              </div>
            </div>
            <div className="text-xs text-slate-300 mt-1 flex items-center justify-between">
              <span>{activeBiome.name} (Stage {activeRun.biomeWave}/10)</span>
              <span className="text-amber-300 font-mono">{activeRun.gold}G</span>
            </div>
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto">
              {activeRun.party.map((mon) => (
                <div
                  key={mon.uid}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] ${
                    mon.hp > 0
                      ? 'bg-slate-800/90 border-slate-700 text-slate-200'
                      : 'bg-rose-950/60 border-rose-800 text-rose-400 opacity-60'
                  }`}
                >
                  <SpriteImage speciesId={mon.speciesId} variant="icon" shiny={mon.shiny} className="w-7 h-7" />
                  <span className="font-pixel">Lv{mon.level}</span>
                </div>
              ))}
            </div>
          </button>
        )}

        {/* Primary Action Buttons */}
        <div className="w-full grid grid-cols-1 gap-2.5">
          <button
            onMouseMove={handleSpotlightMove}
            onClick={() => {
              audio.unlock();
              audio.playConfirm();
              onNewRun();
            }}
            onMouseEnter={() => setSelectedIdx(activeRun ? 1 : 0)}
            className={`rpg-cta spotlight-surface btn-sheen min-h-[48px] w-full flex items-center justify-center gap-2.5 font-pixel text-sm rounded-xl ${
              selectedIdx === (activeRun ? 1 : 0) ? 'ring-2 ring-white' : ''
            }`}
          >
            {activeRun ? <RotateCcw className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            START NEW RUN
          </button>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              onClick={() => {
                audio.unlock();
                audio.playConfirm();
                onOpenGacha();
              }}
              className="pixel-btn flex flex-col items-center justify-center gap-1 bg-slate-900/90 hover:bg-slate-800 border-2 border-fuchsia-500/60 rounded-lg p-2 text-fuchsia-200"
            >
              <Egg className="w-5 h-5 text-fuchsia-400" />
              <span className="font-pixel text-[10px]">EGG GACHA</span>
              <span className="text-[10px] text-amber-300 font-mono">🎟️ {meta.vouchers}</span>
            </button>

            <button
              onClick={() => {
                audio.unlock();
                audio.playConfirm();
                onOpenPokedex();
              }}
              className="pixel-btn flex flex-col items-center justify-center gap-1 bg-slate-900/90 hover:bg-slate-800 border-2 border-sky-500/60 rounded-lg p-2 text-sky-200"
            >
              <BookOpen className="w-5 h-5 text-sky-400" />
              <span className="font-pixel text-[10px]">POKÉDEX</span>
              <span className="text-[10px] text-slate-400 font-mono">
                {Object.values(meta.starters).filter((s) => s.unlocked).length} lines
              </span>
            </button>

            <button
              onClick={() => {
                audio.unlock();
                audio.playConfirm();
                onOpenGuide();
              }}
              className="pixel-btn flex flex-col items-center justify-center gap-1 bg-slate-900/90 hover:bg-slate-800 border-2 border-amber-500/60 rounded-lg p-2 text-amber-200"
            >
              <HelpCircle className="w-5 h-5 text-amber-400" />
              <span className="font-pixel text-[10px]">FORMS & GUIDE</span>
              <span className="text-[10px] text-slate-400">14 Variants</span>
            </button>

            <button
              onClick={() => {
                audio.unlock();
                audio.playConfirm();
                onOpenBackup();
              }}
              className="pixel-btn flex flex-col items-center justify-center gap-1 bg-slate-900/90 hover:bg-slate-800 border-2 border-emerald-500/60 rounded-lg p-2 text-emerald-200"
            >
              <FileJson className="w-5 h-5 text-emerald-400" />
              <span className="font-pixel text-[10px]">SAVE SYNC</span>
              <span className="text-[10px] text-slate-400">Win ⇄ Android</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              onClick={() => {
                audio.unlock();
                audio.playConfirm();
                onOpenMultiplayer();
              }}
              className="pixel-btn flex items-center justify-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 border-2 border-sky-400/70 rounded-lg p-2 text-sky-200 font-pixel text-[10px]"
            >
              <Users className="w-4 h-4 text-sky-400 shrink-0" />
              2P CO-OP
            </button>
            <button
              onClick={() => {
                audio.unlock();
                audio.playConfirm();
                onOpenMetaTree();
              }}
              className="pixel-btn flex items-center justify-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 border-2 border-cyan-400/70 rounded-lg p-2 text-cyan-200 font-pixel text-[10px]"
            >
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
              SKILLS ({meta.metaShards ?? 0}💎)
            </button>
            <button
              onClick={() => {
                audio.unlock();
                audio.playConfirm();
                onOpenHallOfFame();
              }}
              className="pixel-btn flex items-center justify-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 border-2 border-amber-400/70 rounded-lg p-2 text-amber-200 font-pixel text-[10px]"
            >
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              HALL ({(meta.hallOfFame ?? []).length})
            </button>
            <button
              onClick={() => {
                audio.unlock();
                audio.playConfirm();
                onOpenAnimations();
              }}
              className="pixel-btn flex items-center justify-center gap-1.5 bg-slate-900/90 hover:bg-slate-800 border-2 border-violet-400/70 rounded-lg p-2 text-violet-200 font-pixel text-[10px]"
            >
              <Film className="w-4 h-4 text-violet-400 shrink-0" />
              ANIMS
            </button>
          </div>

          {installPrompt && (
            <button
              onClick={async () => {
                audio.playConfirm();
                await installPrompt.prompt();
                setInstallPrompt(null);
              }}
              className="pixel-btn w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-pixel text-xs rounded-lg border-2 border-indigo-300"
            >
              <Download className="w-4 h-4" />
              INSTALL ROGUEMON APP (WINDOWS / ANDROID)
            </button>
          )}
        </div>
      </div>

      {/* Footer Hints + Privacy & Trust Notice (HYP-243 & HYP-246) */}
      <div className="relative z-10 w-full text-center text-[10px] text-slate-400 py-2 shrink-0 px-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
        <span className="hidden md:inline">
          Keyboard: Arrows/WASD · Enter/Space · Esc ·
        </span>
        <span>Installable PWA · Local auto-save</span>
        <button
          type="button"
          onClick={() => {
            audio.playBlip();
            onOpenPrivacy();
          }}
          className="text-emerald-300 hover:text-emerald-200 underline font-pixel text-[10px]"
        >
          Privacy &amp; Trust
        </button>
      </div>
    </div>
  );
};