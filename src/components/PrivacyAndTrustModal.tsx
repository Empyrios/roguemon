import React, { useState } from 'react';
import { ShieldCheck, X, Trash2, Download, HardDrive, Globe, AlertTriangle } from 'lucide-react';
import { MetaSave, RunState } from '../types/pokemon';
import { downloadSaveFile } from '../services/storage';
import { audio } from '../services/audio';

interface PrivacyAndTrustModalProps {
  meta: MetaSave;
  activeRun: RunState | null;
  onEraseAllData: () => void;
  onClose: () => void;
}

export const PrivacyAndTrustModal: React.FC<PrivacyAndTrustModalProps> = ({
  meta,
  activeRun,
  onEraseAllData,
  onClose,
}) => {
  const [confirmErase, setConfirmErase] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy, Storage & Trust Notice"
    >
      <div className="w-full max-w-lg max-h-[90dvh] bg-slate-900 pixel-panel rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-950/80 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="font-pixel text-sm text-emerald-300">PRIVACY, STORAGE & TRUST</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              audio.playCancel();
              onClose();
            }}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200"
            aria-label="Close Privacy Notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs text-slate-300 leading-relaxed">
          <div className="bg-slate-950/75 border border-slate-800 rounded-lg p-3 space-y-1.5">
            <div className="font-pixel text-[11px] text-amber-300 flex items-center gap-1.5">
              <HardDrive className="w-4 h-4" /> Local-Only Save Storage (Zero Tracking Cookies)
            </div>
            <p>
              Roguemon stores your progress exclusively in your browser&apos;s{' '}
              <code className="text-sky-300">localStorage</code> (starter unlocks, Personal Hall of Fame,
              active run, and optional 2P session snapshot). No advertising cookies, analytics trackers, or
              user accounts are used.
            </p>
          </div>

          <div className="bg-slate-950/75 border border-slate-800 rounded-lg p-3 space-y-1.5">
            <div className="font-pixel text-[11px] text-sky-300 flex items-center gap-1.5">
              <Globe className="w-4 h-4" /> Optional Online 2P Relay & Sprite Assets
            </div>
            <p>
              Solo play works 100% offline. If you join an optional 2P Online room, game state packets
              (room code, nickname, party, battle moves) are relayed over encrypted HTTPS WebSockets
              (MQTT-WSS). Sprite artwork is loaded from community PokéAPI / Showdown endpoints.
            </p>
          </div>

          <div className="bg-slate-950/75 border border-slate-800 rounded-lg p-3 space-y-1">
            <div className="font-pixel text-[11px] text-fuchsia-300">Noncommercial Fan Project Notice</div>
            <p>
              Roguemon is a noncommercial fan-made roguelite project. Pokémon and related character names
              are trademarks of Nintendo / Creatures Inc. / GAME FREAK inc. No commercial affiliation or
              monetization is intended.
            </p>
          </div>

          {/* Data Controls */}
          <div className="pt-1 space-y-2">
            <button
              type="button"
              onClick={() => {
                audio.playConfirm();
                downloadSaveFile(meta, activeRun);
              }}
              className="pixel-btn w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-pixel text-xs rounded-lg border-2 border-emerald-300"
            >
              <Download className="w-4 h-4" /> Export All Local Save Data (JSON)
            </button>

            {!confirmErase ? (
              <button
                type="button"
                onClick={() => {
                  audio.playBlip();
                  setConfirmErase(true);
                }}
                className="pixel-btn w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-rose-950/70 text-rose-300 font-pixel text-xs rounded-lg border border-rose-500/60"
              >
                <Trash2 className="w-4 h-4" /> Erase All Local Data
              </button>
            ) : (
              <div className="bg-rose-950/70 border-2 border-rose-500 rounded-lg p-3 space-y-2">
                <div className="font-pixel text-[11px] text-rose-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                  Permanently erase all local saves, Hall of Fame, and settings?
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmErase(false)}
                    className="pixel-btn bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-xs rounded border border-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audio.playCancel();
                      onEraseAllData();
                      onClose();
                    }}
                    className="pixel-btn bg-rose-600 hover:bg-rose-500 text-white font-pixel text-xs rounded border-2 border-rose-300"
                  >
                    Confirm Erase
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
