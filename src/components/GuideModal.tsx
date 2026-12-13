import React, { useState } from 'react';
import { X, Sparkles, Gamepad2, Smartphone } from 'lucide-react';
import { CUSTOM_FORM_LIST } from '../data/customForms';
import { TypeBadge } from './TypeBadge';
import { audio } from '../services/audio';

interface GuideModalProps {
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<'forms' | 'howto'>('forms');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88dvh] flex flex-col bg-slate-900 pixel-panel rounded-lg p-4 gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="font-pixel text-base text-white">Roguemon Guide & Custom Forms</h2>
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

        <div className="grid grid-cols-2 gap-2 shrink-0">
          <button
            onClick={() => {
              audio.playBlip();
              setTab('forms');
            }}
            className={`pixel-btn rounded border-2 font-pixel text-xs flex items-center justify-center gap-1.5 ${
              tab === 'forms'
                ? 'bg-fuchsia-600/30 border-fuchsia-400 text-fuchsia-200'
                : 'bg-slate-950 border-slate-700 text-slate-400'
            }`}
          >
            <Sparkles className="w-4 h-4" /> 14 Custom Forms
          </button>
          <button
            onClick={() => {
              audio.playBlip();
              setTab('howto');
            }}
            className={`pixel-btn rounded border-2 font-pixel text-xs flex items-center justify-center gap-1.5 ${
              tab === 'howto'
                ? 'bg-sky-600/30 border-sky-400 text-sky-200'
                : 'bg-slate-950 border-slate-700 text-slate-400'
            }`}
          >
            <Gamepad2 className="w-4 h-4" /> Controls & Install
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-1 space-y-2">
          {tab === 'forms' ? (
            <>
              <p className="text-xs text-slate-300">
                Rare <strong>Custom Variant Forms</strong> spawn randomly in wild waves (~6%) and Boss waves (~14%), boosted by <strong>Lures</strong> and <strong>Shiny Charms</strong> — or trigger one immediately with a <strong>Form Catalyst</strong> in the Shop!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CUSTOM_FORM_LIST.map((f) => (
                  <div
                    key={f.id}
                    className="bg-slate-950/80 border border-slate-700 rounded-lg p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`px-2 py-0.5 font-pixel text-[10px] rounded-sm border ${f.badgeClass}`}>
                        {f.badgeText}
                      </span>
                      <TypeBadge type={f.addedType} />
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{f.description}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3 text-xs text-slate-300">
              <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-1.5">
                <div className="font-pixel text-xs text-amber-300">Core Loop</div>
                <p>• Draft 1–6 starters from any generation (Gen 1–9) within a <strong>10-point budget</strong>.</p>
                <p>• Clear 10-wave biome blocks; every 10th wave features a <strong>Rival/Gym Leader</strong> or a <strong>Shielded Boss</strong>, followed by a full heal & biome transition.</p>
                <p>• Spend gold in the top <strong>Poké Mart</strong> and choose 1 of 3 free tiered rewards (including <strong>Type Cores</strong>, <strong>Nature Mints</strong>, <strong>Chaos Orbs</strong>, <strong>Form Catalysts</strong>, <strong>Stat Elixirs</strong>, and <strong>Coverage TMs</strong>).</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-1.5">
                <div className="font-pixel text-xs text-sky-300">Windows Keyboard Controls</div>
                <p>• <strong>Arrow Keys / WASD:</strong> Navigate menus & moves</p>
                <p>• <strong>Enter / Z / Space:</strong> Confirm / Attack</p>
                <p>• <strong>Escape / X / Backspace:</strong> Back / Cancel</p>
                <p>• Click any <strong>(i)</strong> badge or Pokémon sprite to inspect stats, forms, stages, and held items.</p>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-1.5">
                <div className="font-pixel text-xs text-emerald-300 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4" /> Install as App (Windows & Android)
                </div>
                <p>• <strong>Windows (Chrome/Edge):</strong> Click the install icon in the browser address bar or the Install button on the Title Screen.</p>
                <p>• <strong>Android (Chrome):</strong> Tap <strong>⋮ → Add to Home screen / Install app</strong> for full-screen play.</p>
                <p>• Use <strong>Save Sync</strong> anytime to export/import your <code>.json</code> save between devices.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
