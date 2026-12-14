import React, { useState } from 'react';
import { Dna, X, Sparkles, Unlink } from 'lucide-react';
import { RunState } from '../types/pokemon';
import { getSpecies } from '../data/species';
import { getAbility } from '../data/abilities';
import { previewFusion } from '../engine/fusionEngine';
import { SpriteImage } from './SpriteImage';
import { TypeBadge } from './TypeBadge';
import { audio } from '../services/audio';

interface FusionLabModalProps {
  run: RunState;
  onFuse: (primaryIdx: number, secondaryIdx: number) => { ok: boolean; message: string };
  onUnfuse: (partyIdx: number) => { ok: boolean; message: string };
  onClose: () => void;
}

export const FusionLabModal: React.FC<FusionLabModalProps> = ({
  run,
  onFuse,
  onUnfuse,
  onClose,
}) => {
  const [primaryIdx, setPrimaryIdx] = useState<number>(0);
  const [secondaryIdx, setSecondaryIdx] = useState<number>(run.party.length > 1 ? 1 : 0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const primary = run.party[primaryIdx];
  const secondary = run.party[secondaryIdx];
  const canPreview =
    primary &&
    secondary &&
    primaryIdx !== secondaryIdx &&
    !primary.fusion &&
    !secondary.fusion;
  const preview = canPreview ? previewFusion(primary, secondary) : null;
  const splicers = run.dnaSplicers ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-slate-900 pixel-panel rounded-xl p-4 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2.5">
          <div className="flex items-center gap-2">
            <Dna className="w-5 h-5 text-fuchsia-400" />
            <div>
              <h2 className="font-pixel text-base text-white">Pokémon Fusion Lab</h2>
              <div className="text-[11px] text-slate-400">
                DNA Splicers: <strong className="text-amber-300">{splicers}</strong> · Supports all 1,025 × 1,025 combinations!
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              audio.playCancel();
              onClose();
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Select Primary & Secondary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: 'PRIMARY (HEAD + LEVEL + PASSIVE)', idx: primaryIdx, setIdx: setPrimaryIdx },
            { label: 'SECONDARY (BODY + 2ND TYPE + ABILITY)', idx: secondaryIdx, setIdx: setSecondaryIdx },
          ].map((slot) => (
            <div key={slot.label} className="space-y-1.5">
              <div className="font-pixel text-[10px] text-amber-300">{slot.label}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {run.party.map((mon, i) => {
                  const sp = getSpecies(mon.speciesId);
                  const selected = slot.idx === i;
                  return (
                    <button
                      key={mon.uid}
                      onClick={() => {
                        audio.playBlip();
                        slot.setIdx(i);
                      }}
                      className={`p-2 rounded-lg border-2 text-left flex items-center gap-1.5 ${
                        selected
                          ? 'bg-fuchsia-950/60 border-fuchsia-400'
                          : 'bg-slate-950/80 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <SpriteImage
                        speciesId={mon.speciesId}
                        variant="icon"
                        shiny={mon.shiny}
                        shinyTier={mon.shinyTier}
                        customFormId={mon.customFormId}
                        className="w-8 h-8 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-pixel text-[10px] text-white truncate">
                          {mon.fusion ? mon.fusion.fusedName : sp.name}
                        </div>
                        <div className="text-[9px] text-slate-400">
                          Lv.{mon.level} {mon.fusion ? '· FUSED' : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Live Fusion Preview */}
        {preview && primary && secondary ? (
          <div className="bg-gradient-to-r from-fuchsia-950/60 via-slate-950 to-indigo-950/60 border-2 border-fuchsia-400/70 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="relative flex items-center">
                  <SpriteImage
                    speciesId={primary.speciesId}
                    shinyTier={preview.shinyTier}
                    customFormId={primary.customFormId ?? secondary.customFormId}
                    className="w-16 h-16"
                  />
                  <SpriteImage
                    speciesId={secondary.speciesId}
                    variant="icon"
                    shinyTier={secondary.shinyTier}
                    className="w-9 h-9 -ml-4 mt-6 drop-shadow-lg"
                  />
                </div>
                <div>
                  <div className="font-pixel text-sm text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-fuchsia-300" />
                    {preview.fusedName}
                  </div>
                  <div className="flex gap-1 mt-1">
                    {preview.types.map((t) => (
                      <TypeBadge key={t} type={t} size="sm" />
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Abilities: <strong className="text-amber-300">{preview.abilities.map((a) => getAbility(a).name).join(' + ')}</strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-x-3 gap-y-1 text-[10px] font-pixel bg-slate-950/80 p-2 rounded border border-slate-800">
                <span>HP {preview.baseStats.hp}</span>
                <span>ATK {preview.baseStats.atk}</span>
                <span>DEF {preview.baseStats.def}</span>
                <span>SPA {preview.baseStats.spa}</span>
                <span>SPD {preview.baseStats.spd}</span>
                <span>SPE {preview.baseStats.spe}</span>
              </div>
            </div>

            <button
              disabled={splicers <= 0}
              onClick={() => {
                const res = onFuse(primaryIdx, secondaryIdx);
                if (res.ok) audio.playEvolve();
                else audio.playCancel();
                setFeedback({ ok: res.ok, text: res.message });
              }}
              className="pixel-btn w-full bg-gradient-to-r from-fuchsia-500 to-amber-400 hover:brightness-110 disabled:opacity-40 text-slate-950 font-pixel text-xs rounded-lg border-2 border-fuchsia-200 flex items-center justify-center gap-2"
            >
              <Dna className="w-4 h-4" />
              {splicers > 0
                ? `FUSE INTO ${preview.fusedName.toUpperCase()} (Uses 1 DNA Splicer)`
                : 'Need 1 DNA Splicer (Find in Events / Treasure / Shop)'}
            </button>
          </div>
        ) : (
          <div className="text-xs text-slate-400 bg-slate-950/70 border border-slate-800 rounded p-3 text-center">
            Select two different unfused Pokémon to preview their Fusion!
          </div>
        )}

        {/* Unfuse Section for any currently fused party members */}
        {run.party.some((m) => m.fusion) && (
          <div className="border-t border-slate-800 pt-3 space-y-2">
            <div className="font-pixel text-[10px] text-slate-400 uppercase">Unfuse Existing Hybrids</div>
            <div className="flex flex-wrap gap-2">
              {run.party.map((mon, idx) =>
                mon.fusion ? (
                  <button
                    key={mon.uid}
                    onClick={() => {
                      const res = onUnfuse(idx);
                      if (res.ok) audio.playConfirm();
                      setFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="min-h-[40px] px-3 rounded bg-slate-800 hover:bg-rose-950 border border-slate-600 hover:border-rose-400 font-pixel text-[10px] text-slate-200 flex items-center gap-1.5"
                  >
                    <Unlink className="w-3.5 h-3.5 text-rose-400" />
                    Unfuse {mon.fusion.fusedName}
                  </button>
                ) : null
              )}
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`text-xs font-pixel px-3 py-2 rounded border ${
              feedback.ok
                ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>
    </div>
  );
};
