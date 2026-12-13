import React, { useRef, useState } from 'react';
import { Download, Upload, Copy, Check, X, FileJson, Smartphone, Monitor } from 'lucide-react';
import { MetaSave, RunState, SaveBundle } from '../types/pokemon';
import { downloadSaveFile, exportSaveJson, parseSaveJson } from '../services/storage';
import { audio } from '../services/audio';

interface SaveBackupModalProps {
  meta: MetaSave;
  activeRun: RunState | null;
  onImport: (bundle: SaveBundle) => void;
  onClose: () => void;
}

export const SaveBackupModal: React.FC<SaveBackupModalProps> = ({
  meta,
  activeRun,
  onImport,
  onClose,
}) => {
  const [pasteText, setPasteText] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportSaveJson(meta, activeRun));
      audio.playConfirm();
      setCopied(true);
      setStatusMsg({ ok: true, text: 'Save JSON copied to clipboard!' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg({ ok: false, text: 'Clipboard blocked — use Download .json instead.' });
    }
  };

  const handleDownload = () => {
    audio.playConfirm();
    downloadSaveFile(meta, activeRun);
    setStatusMsg({ ok: true, text: 'Downloaded roguemon-save.json!' });
  };

  const handleImportText = (raw: string) => {
    const res = parseSaveJson(raw.trim());
    if (!res.ok) {
      audio.playCancel();
      setStatusMsg({ ok: false, text: res.error });
      return;
    }
    audio.playLevelUp();
    onImport(res.bundle);
    setStatusMsg({ ok: true, text: 'Save imported! Unlocks, shinies, and active run restored.' });
    setPasteText('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-slate-900 pixel-panel rounded-lg p-4 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-700 pb-2.5">
          <div className="flex items-center gap-2">
            <FileJson className="w-5 h-5 text-amber-400" />
            <h2 className="font-pixel text-base text-white">Cross-Device Save Sync</h2>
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

        <div className="flex items-center gap-3 bg-slate-950/70 border border-slate-800 rounded p-3 text-xs text-slate-300">
          <Monitor className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="font-pixel text-amber-300">⇄</span>
          <Smartphone className="w-5 h-5 text-emerald-400 shrink-0" />
          <p>
            Transfer your unlocked starters, shinies, species candies, egg vouchers, and active run seamlessly between <strong>Windows</strong> and <strong>Android</strong>.
          </p>
        </div>

        {/* Export Section */}
        <div className="space-y-2">
          <div className="font-pixel text-xs text-amber-300 uppercase">Export Save</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              onClick={handleDownload}
              className="pixel-btn flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-pixel text-xs rounded px-3 py-2.5 border-2 border-emerald-300"
            >
              <Download className="w-4 h-4" />
              Download .json
            </button>
            <button
              onClick={handleCopy}
              className="pixel-btn flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-500 text-white font-pixel text-xs rounded px-3 py-2.5 border-2 border-sky-300"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Save JSON'}
            </button>
          </div>
        </div>

        {/* Import Section */}
        <div className="space-y-2 border-t border-slate-800 pt-3">
          <div className="font-pixel text-xs text-sky-300 uppercase">Import Save</div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="pixel-btn w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-pixel text-xs rounded px-3 py-2.5 border-2 border-slate-600"
          >
            <Upload className="w-4 h-4 text-amber-400" />
            Upload .json Save File
          </button>

          <div className="text-[11px] text-slate-400 text-center">— or paste JSON below —</div>
          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder='Paste exported {"version":1,"meta":...} JSON here'
            rows={4}
            className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
          />
          <button
            disabled={!pasteText.trim()}
            onClick={() => handleImportText(pasteText)}
            className="pixel-btn w-full bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-pixel text-xs rounded px-3 py-2.5 border-2 border-amber-200"
          >
            Restore Pasted Save
          </button>
        </div>

        {statusMsg && (
          <div
            className={`text-xs font-medium px-3 py-2 rounded border ${
              statusMsg.ok
                ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}
      </div>
    </div>
  );
};
