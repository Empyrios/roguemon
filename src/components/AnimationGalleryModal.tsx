import React, { useMemo, useState } from 'react';
import { X, Play, Search, Sparkles } from 'lucide-react';
import { MOVE_LIST } from '../data/moves';
import { getMoveAnimation } from '../data/moveAnimations';
import { TypeBadge } from './TypeBadge';
import { SpriteImage } from './SpriteImage';
import { ActiveMoveAnim, MoveAnimationLayer } from './MoveAnimationLayer';
import { audio } from '../services/audio';

interface AnimationGalleryModalProps {
  onClose: () => void;
}

export const AnimationGalleryModal: React.FC<AnimationGalleryModalProps> = ({ onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedMoveId, setSelectedMoveId] = useState<string>('flamethrower');
  const [activeAnim, setActiveAnim] = useState<ActiveMoveAnim | null>(null);
  const [animCounter, setAnimCounter] = useState(1);

  const filteredMoves = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MOVE_LIST;
    return MOVE_LIST.filter(
      (m) => m.name.toLowerCase().includes(q) || m.type.includes(q) || getMoveAnimation(m.id).style.includes(q)
    );
  }, [query]);

  const triggerPreview = (moveId: string) => {
    setSelectedMoveId(moveId);
    const nextKey = animCounter + 1;
    setAnimCounter(nextKey);
    audio.playSuperEffective();
    setActiveAnim({ key: nextKey, moveId, side: 'player' });
    const def = getMoveAnimation(moveId);
    setTimeout(() => {
      setActiveAnim((cur) => (cur?.key === nextKey ? null : cur));
    }, def.durationMs + 150);
  };

  const selectedDef = getMoveAnimation(selectedMoveId);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[90dvh] flex flex-col bg-slate-900 pixel-panel rounded-xl p-4 gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-pixel text-base text-white">Move Animation Gallery ({MOVE_LIST.length} Moves)</h2>
              <div className="text-[11px] text-slate-400">
                100% explicit per-move animation coverage · Tap any move to preview live!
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

        {/* Live Preview Stage */}
        <div className="relative h-48 sm:h-56 rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-950 shrink-0">
          <img
            src="./backgrounds/space.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-80 pixelated"
          />
          <div className="absolute inset-0 flex items-center justify-between px-10 sm:px-20">
            <SpriteImage speciesId={6} variant="back" className="w-24 h-24 sm:w-32 sm:h-32 self-end mb-2" />
            <SpriteImage speciesId={384} variant="front" className="w-24 h-24 sm:w-32 sm:h-32 self-start mt-2" />
          </div>
          <MoveAnimationLayer active={activeAnim} />
          <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between bg-slate-950/85 border border-slate-700 rounded px-3 py-1.5 text-xs">
            <div>
              <span className="font-pixel text-amber-300">{selectedDef.moveId.replace(/_/g, ' ').toUpperCase()}</span>
              <span className="text-slate-400 ml-2">({selectedDef.style}) — {selectedDef.description}</span>
            </div>
            <button
              onClick={() => triggerPreview(selectedMoveId)}
              className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-[10px] flex items-center gap-1 shrink-0"
            >
              <Play className="w-3 h-3 fill-slate-950" /> Replay
            </button>
          </div>
        </div>

        {/* Search + Move Grid */}
        <div className="relative shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any move, type, or animation style..."
            className="w-full bg-slate-950 border border-slate-700 rounded pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 pr-1 content-start">
          {filteredMoves.map((m) => {
            const anim = getMoveAnimation(m.id);
            const isSel = m.id === selectedMoveId;
            return (
              <button
                key={m.id}
                onClick={() => triggerPreview(m.id)}
                className={`p-2 rounded border text-left transition ${
                  isSel
                    ? 'bg-slate-800 border-amber-400'
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-pixel text-[10px] text-white truncate">{m.name}</span>
                  <TypeBadge type={m.type} />
                </div>
                <div className="text-[9px] text-slate-400 mt-0.5 truncate">{anim.style}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
