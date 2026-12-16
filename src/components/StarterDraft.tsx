import React, { useMemo, useState } from 'react';
import { ArrowLeft, Sparkles, Search, Plus, Trash2, Zap, ShieldCheck, Play } from 'lucide-react';
import {
  ChallengeModifierId,
  DifficultyId,
  Gender,
  MetaSave,
  RunConfigOptions,
  RunMode,
  ShinyTier,
} from '../types/pokemon';
import {
  CHALLENGE_MODIFIERS,
  DIFFICULTY_DEFS,
  getDailyChallengeInfo,
} from '../data/metaProgression';
import { STARTER_SPECIES, getSpecies } from '../data/species';
import { getAbility } from '../data/abilities';
import { NATURES } from '../data/natures';
import {
  getEffectiveStarterCost,
  purchaseCostReduction,
  purchasePassiveUnlock,
} from '../services/storage';
import { StarterDraftSelection } from '../engine/runEngine';
import {
  COOP_SHARED_STARTER_BUDGET,
  deletePartyPreset,
  loadPartyPresets,
  PartyPreset,
  savePartyPreset,
  validateJointCoopDraftBudget,
  validatePartyPresetForDraft,
} from '../engine/qolAndPresets';
import { SpriteImage } from './SpriteImage';
import { TypeBadge } from './TypeBadge';
import { audio } from '../services/audio';
import { useKeyboardNav } from '../hooks/useKeyboardNav';

interface StarterDraftProps {
  meta: MetaSave;
  initialMode?: RunMode;
  onUpdateMeta: (meta: MetaSave) => void;
  onStartRun: (selections: StarterDraftSelection[], mode: RunMode, runConfig?: RunConfigOptions) => void;
  onBack: () => void;
  // Joint Co-op Shared Budget (HYP-225)
  coopPartnerDraft?: {
    partnerName: string;
    speciesIds: number[];
    totalCost: number;
    ready: boolean;
  } | null;
  onCoopDraftChange?: (speciesIds: number[], totalCost: number) => void;
}

const MAX_BUDGET = 10;
const MAX_PARTY = 6;

export const StarterDraft: React.FC<StarterDraftProps> = ({
  meta,
  initialMode = 'classic',
  onUpdateMeta,
  onStartRun,
  onBack,
  coopPartnerDraft = null,
  onCoopDraftChange,
}) => {
  const [mode, setMode] = useState<RunMode>(initialMode === 'adventure' ? 'classic' : initialMode);
  const [difficulty, setDifficulty] = useState<DifficultyId>('standard');
  const [ascensionLevel, setAscensionLevel] = useState<number>(0);
  const [modifiers, setModifiers] = useState<ChallengeModifierId[]>([]);
  const [corruptedWorld, setCorruptedWorld] = useState(false);
  const [dailyChallenge, setDailyChallenge] = useState(false);
  const [randomizeWilds, setRandomizeWilds] = useState(false);
  const [showRunOptions, setShowRunOptions] = useState(false);
  // Party Presets state (HYP-199)
  const [showPresets, setShowPresets] = useState(false);
  const [presets, setPresets] = useState<PartyPreset[]>(() => loadPartyPresets());
  const [presetName, setPresetName] = useState('');
  const [presetNotice, setPresetNotice] = useState<string | null>(null);
  const dailyInfo = useMemo(() => getDailyChallengeInfo(), []);
  const maxAsc = meta.maxAscensionUnlocked ?? 0;
  const canCorrupt = meta.classicClears >= 1;
  const [query, setQuery] = useState('');
  const [genFilter, setGenFilter] = useState<number>(0); // 0 = All Gens
  const [showLocked, setShowLocked] = useState(false);
  const [focusedId, setFocusedId] = useState<number>(1);
  const [team, setTeam] = useState<StarterDraftSelection[]>([]);

  // Per-species customization state (shinyTier 0..3, nature, ability, gender, inheritedTraitId)
  const [customs, setCustoms] = useState<
    Record<
      number,
      { shiny: boolean; shinyTier: ShinyTier; natureId: string; abilityId: string; gender: Gender; inheritedTraitId?: string }
    >
  >({});

  useKeyboardNav({
    onBack: () => {
      audio.playCancel();
      onBack();
    },
  });

  const getCustom = (speciesId: number) => {
    const existing = customs[speciesId];
    if (existing) return existing;
    const sp = getSpecies(speciesId);
    const unlock = meta.starters[speciesId];
    const highestTier: ShinyTier =
      unlock?.unlockedShinyTiers && unlock.unlockedShinyTiers.length > 0
        ? unlock.unlockedShinyTiers[unlock.unlockedShinyTiers.length - 1]
        : unlock?.shinyUnlocked
          ? 1
          : 0;
    return {
      shiny: highestTier > 0,
      shinyTier: highestTier,
      natureId: unlock?.unlockedNatures[0] ?? 'hardy',
      abilityId: unlock?.unlockedAbilities[0] ?? sp.abilities[0],
      gender: 'M' as Gender,
    };
  };

  const updateCustom = (
    speciesId: number,
    patch: Partial<{ shiny: boolean; shinyTier: ShinyTier; natureId: string; abilityId: string; gender: Gender; inheritedTraitId?: string }>
  ) => {
    const next = { ...getCustom(speciesId), ...patch };
    setCustoms((prev) => ({ ...prev, [speciesId]: next }));
    // Also sync if already in team
    setTeam((prev) =>
      prev.map((m) => (m.speciesId === speciesId ? { ...m, ...next } : m))
    );
  };

  const spentPoints = useMemo(
    () =>
      team.reduce(
        (sum, s) => sum + getEffectiveStarterCost(s.speciesId, meta.starters[s.speciesId]),
        0
      ),
    [team, meta.starters]
  );

  // Joint Co-op Shared Budget (HYP-225): 16 pts total across both players; solo/versus remain 10 pts
  const isJointCoop = mode === 'coop' && coopPartnerDraft !== null;
  const partnerSpent = isJointCoop ? coopPartnerDraft.totalCost : 0;
  const partnerSpeciesSet = useMemo(
    () => new Set(isJointCoop ? coopPartnerDraft.speciesIds : []),
    [isJointCoop, coopPartnerDraft]
  );
  const effectiveMaxBudget = isJointCoop ? Math.max(0, COOP_SHARED_STARTER_BUDGET - partnerSpent) : MAX_BUDGET;
  const jointCheck = validateJointCoopDraftBudget(spentPoints, partnerSpent);

  const notifyCoopTeam = (nextTeam: StarterDraftSelection[]) => {
    if (!onCoopDraftChange) return;
    const cost = nextTeam.reduce(
      (sum, s) => sum + getEffectiveStarterCost(s.speciesId, meta.starters[s.speciesId]),
      0
    );
    onCoopDraftChange(
      nextTeam.map((s) => s.speciesId),
      cost
    );
  };

  const filteredSpecies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STARTER_SPECIES.filter((sp) => {
      const unlock = meta.starters[sp.id];
      if (!showLocked && !unlock?.unlocked) return false;
      if (genFilter > 0 && sp.generation !== genFilter) return false;
      if (q && !sp.name.toLowerCase().includes(q) && !sp.types.some((t) => t.includes(q))) {
        return false;
      }
      return true;
    });
  }, [query, genFilter, showLocked, meta.starters]);

  const focusedSpecies = getSpecies(focusedId);
  const focusedUnlock = meta.starters[focusedId];
  const focusedCost = getEffectiveStarterCost(focusedId, focusedUnlock);
  const focusedCustom = getCustom(focusedId);
  const isFocusedInTeam = team.some((t) => t.speciesId === focusedId);

  const handleToggleTeam = (speciesId: number) => {
    const unlock = meta.starters[speciesId];
    if (!unlock?.unlocked) {
      audio.playCancel();
      return;
    }
    const exists = team.some((t) => t.speciesId === speciesId);
    if (exists) {
      audio.playCancel();
      const next = team.filter((t) => t.speciesId !== speciesId);
      setTeam(next);
      notifyCoopTeam(next);
      return;
    }
    if (partnerSpeciesSet.has(speciesId)) {
      audio.playCancel();
      setPresetNotice(`${getSpecies(speciesId).name} is already drafted by ${coopPartnerDraft?.partnerName ?? 'Partner'}!`);
      return;
    }
    const cost = getEffectiveStarterCost(speciesId, unlock);
    if (team.length >= MAX_PARTY || spentPoints + cost > effectiveMaxBudget) {
      audio.playCancel();
      return;
    }
    const c = getCustom(speciesId);
    audio.playConfirm();
    const next: StarterDraftSelection[] = [
      ...team,
      {
        speciesId,
        shiny: c.shinyTier > 0,
        shinyTier: c.shinyTier,
        natureId: c.natureId,
        abilityId: c.abilityId,
        gender: c.gender,
        passiveUnlocked: unlock.passiveUnlocked,
        inheritedTraitId: c.inheritedTraitId,
      },
    ];
    setTeam(next);
    notifyCoopTeam(next);
  };

  const handleSavePreset = () => {
    if (team.length === 0) return;
    audio.playConfirm();
    const next = savePartyPreset(presetName || `Squad ${presets.length + 1}`, team.map((t) => t.speciesId));
    setPresets(next);
    setPresetName('');
    setPresetNotice(`Saved preset "${next[0]?.name ?? 'Squad'}" (${team.length} Pokémon).`);
  };

  const handleLoadPreset = (preset: PartyPreset) => {
    const res = validatePartyPresetForDraft(
      preset,
      meta.starters,
      (id) => getEffectiveStarterCost(id, meta.starters[id]),
      effectiveMaxBudget,
      Array.from(partnerSpeciesSet)
    );
    const nextTeam: StarterDraftSelection[] = res.validSpeciesIds.map((speciesId) => {
      const unlock = meta.starters[speciesId];
      const c = getCustom(speciesId);
      return {
        speciesId,
        shiny: c.shinyTier > 0,
        shinyTier: c.shinyTier,
        natureId: c.natureId,
        abilityId: c.abilityId,
        gender: c.gender,
        passiveUnlocked: Boolean(unlock?.passiveUnlocked),
        inheritedTraitId: c.inheritedTraitId,
      };
    });
    setTeam(nextTeam);
    notifyCoopTeam(nextTeam);
    if (res.warnings.length > 0) {
      setPresetNotice(`Loaded "${preset.name}" with adjustments: ${res.warnings.join(' ')}`);
    } else {
      audio.playConfirm();
      setPresetNotice(`Loaded preset "${preset.name}" (${nextTeam.length} Pokémon, ${res.totalCost} pts).`);
    }
  };

  const handleDeletePreset = (presetId: string) => {
    audio.playCancel();
    const next = deletePartyPreset(presetId);
    setPresets(next);
    setPresetNotice('Preset deleted.');
  };

  const handleReduceCost = () => {
    const next = purchaseCostReduction(meta, focusedId);
    if (next) {
      audio.playLevelUp();
      onUpdateMeta(next);
    } else {
      audio.playCancel();
    }
  };

  const handleUnlockPassive = () => {
    const next = purchasePassiveUnlock(meta, focusedId);
    if (next) {
      audio.playLevelUp();
      onUpdateMeta(next);
      setTeam((prev) =>
        prev.map((m) => (m.speciesId === focusedId ? { ...m, passiveUnlocked: true } : m))
      );
    } else {
      audio.playCancel();
    }
  };

  const costReductionPrice = focusedUnlock?.costReductions === 0 ? 5 : 10;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-slate-950 safe-top safe-bottom safe-x overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800 bg-slate-900/90 shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              audio.playCancel();
              onBack();
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-pixel text-sm sm:text-base text-white">STARTER DRAFT</h1>
            <div className="text-[11px] text-slate-400">
              {isJointCoop ? (
                <>
                  Shared Co-op Budget:{' '}
                  <strong className={!jointCheck.ok ? 'text-rose-400' : jointCheck.remaining === 0 ? 'text-amber-300' : 'text-emerald-400'}>
                    {spentPoints + partnerSpent}/{COOP_SHARED_STARTER_BUDGET} pts
                  </strong>{' '}
                  (You {spentPoints} + {coopPartnerDraft?.partnerName} {partnerSpent})
                </>
              ) : (
                <>
                  Budget: <strong className={spentPoints === MAX_BUDGET ? 'text-amber-300' : 'text-emerald-400'}>{spentPoints}/{MAX_BUDGET} pts</strong> · Team {team.length}/{MAX_PARTY}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mode Toggle (locked badge when in 2P Co-op / Versus multiplayer session) */}
        {mode === 'coop' || mode === 'versus' ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                audio.playBlip();
                setShowPresets((v) => !v);
              }}
              className={`px-2 py-1.5 rounded border font-pixel text-[9px] uppercase ${
                showPresets ? 'bg-amber-500 text-slate-950 border-amber-200' : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              Presets ({presets.length})
            </button>
            <div
              className={`px-3 py-1.5 rounded border-2 font-pixel text-[10px] uppercase ${
                mode === 'coop'
                  ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                  : 'bg-rose-950/80 border-rose-400 text-rose-200'
              }`}
            >
              {mode === 'coop' ? '2P Online Co-op' : '2P Versus Roguelite'}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => {
                audio.playBlip();
                setShowPresets((v) => !v);
              }}
              className={`px-2 py-1.5 rounded border font-pixel text-[9px] uppercase ${
                showPresets ? 'bg-amber-500 text-slate-950 border-amber-200' : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              Presets ({presets.length})
            </button>
            <button
              type="button"
              onClick={() => {
                audio.playBlip();
                setShowRunOptions((v) => !v);
              }}
              className={`px-2 py-1.5 rounded border font-pixel text-[9px] uppercase ${
                showRunOptions || difficulty !== 'standard' || ascensionLevel > 0 || modifiers.length > 0 || dailyChallenge || randomizeWilds || corruptedWorld
                  ? 'bg-indigo-600/80 border-indigo-300 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              Options {dailyChallenge ? '· DAILY' : difficulty !== 'standard' ? `· ${difficulty}` : ''}
            </button>
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded border border-slate-800">
              {(['classic', 'endless', 'boss_rush'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    audio.playBlip();
                    setMode(m);
                  }}
                  className={`px-2 py-1.5 rounded font-pixel text-[9px] sm:text-[10px] uppercase ${
                    mode === m
                      ? m === 'classic'
                        ? 'bg-amber-500 text-slate-950'
                        : m === 'endless'
                          ? 'bg-fuchsia-500 text-slate-950'
                          : 'bg-rose-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m === 'classic' ? 'Classic · 200W' : m === 'endless' ? 'Endless · ∞' : 'Boss Rush · 3-Act'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Party Presets Drawer (HYP-199) */}
      {showPresets && (
        <div className="px-3 py-2.5 bg-slate-950 border-b border-amber-500/40 space-y-2 shrink-0 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-pixel text-[10px] text-amber-300 uppercase">Party Presets:</span>
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset name (e.g. Fire Core)..."
              maxLength={24}
              className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white w-48"
            />
            <button
              type="button"
              disabled={team.length === 0}
              onClick={handleSavePreset}
              className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-pixel text-[10px]"
            >
              Save Current Team
            </button>
          </div>
          {presetNotice && (
            <div className="text-[11px] text-amber-200 bg-amber-950/50 border border-amber-500/40 rounded px-2 py-1">
              {presetNotice}
            </div>
          )}
          {presets.length === 0 ? (
            <div className="text-[11px] text-slate-500 italic">No saved presets yet. Draft starters and click Save Current Team.</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded px-2 py-1"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadPreset(p)}
                    className="text-left hover:text-amber-300"
                    title="Load & validate preset"
                  >
                    <span className="font-pixel text-[10px] text-white">{p.name}</span>
                    <span className="text-[10px] text-slate-400 ml-1.5">
                      ({p.speciesIds.map((id) => getSpecies(id).name).join(', ')})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePreset(p.id)}
                    aria-label={`Delete preset ${p.name}`}
                    className="text-rose-400 hover:text-rose-300 px-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Partner Draft Banner in Joint Co-op (HYP-225) */}
      {isJointCoop && coopPartnerDraft && (
        <div className="px-3 py-1.5 bg-emerald-950/60 border-b border-emerald-500/40 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="text-emerald-200">
            <strong>{coopPartnerDraft.partnerName}</strong> drafted ({coopPartnerDraft.totalCost} pts):{' '}
            {coopPartnerDraft.speciesIds.length === 0
              ? 'Selecting...'
              : coopPartnerDraft.speciesIds.map((id) => getSpecies(id).name).join(', ')}
          </div>
          <div className="font-pixel text-[10px] text-amber-300">
            Remaining Shared Budget: {jointCheck.remaining} / {COOP_SHARED_STARTER_BUDGET} pts
          </div>
        </div>
      )}

      {/* Collapsible Run Modifiers Bar (Difficulty, Ascension, Daily, Challenge Mods, Randomiser, Corrupted World) */}
      {showRunOptions && (
        <div className="px-3 py-2.5 bg-slate-950 border-b border-indigo-500/40 space-y-2 shrink-0 text-[10px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-pixel text-slate-400 uppercase">Difficulty:</span>
            {(['story', 'standard', 'veteran', 'master'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`px-2 py-1 rounded border font-pixel uppercase ${
                  difficulty === d
                    ? 'bg-amber-500 text-slate-950 border-amber-200'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                {DIFFICULTY_DEFS[d].name}
              </button>
            ))}
            {maxAsc > 0 && (
              <label className="inline-flex items-center gap-1.5 font-pixel text-rose-300 ml-2">
                <span>Ascension:</span>
                <select
                  value={ascensionLevel}
                  onChange={(e) => setAscensionLevel(Number(e.target.value))}
                  className="bg-slate-900 border border-rose-500/60 rounded px-1.5 py-0.5 text-white"
                >
                  {Array.from({ length: maxAsc + 1 }).map((_, idx) => (
                    <option key={idx} value={idx}>
                      A{idx}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDailyChallenge((v) => !v)}
              className={`px-2 py-1 rounded border font-pixel ${
                dailyChallenge
                  ? 'bg-cyan-500 text-slate-950 border-cyan-200'
                  : 'bg-slate-900 text-cyan-300 border-cyan-700/60'
              }`}
            >
              📅 {dailyInfo.title}
            </button>
            <button
              type="button"
              onClick={() => setRandomizeWilds((v) => !v)}
              className={`px-2 py-1 rounded border font-pixel ${
                randomizeWilds
                  ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                  : 'bg-slate-900 text-emerald-300 border-emerald-700/60'
              }`}
            >
              🎲 Randomiser Wilds
            </button>
            <button
              type="button"
              disabled={!canCorrupt}
              onClick={() => setCorruptedWorld((v) => !v)}
              title={canCorrupt ? '2x Shiny/Form odds, +18% enemy threat, 2x Meta Shards' : 'Clear Classic once to unlock Corrupted Worlds'}
              className={`px-2 py-1 rounded border font-pixel disabled:opacity-40 ${
                corruptedWorld
                  ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-200'
                  : 'bg-slate-900 text-fuchsia-300 border-fuchsia-700/60'
              }`}
            >
              🕳️ Corrupted World {!canCorrupt ? '(Locked)' : ''}
            </button>
            {CHALLENGE_MODIFIERS.map((cm) => {
              const active = modifiers.includes(cm.id);
              return (
                <button
                  key={cm.id}
                  type="button"
                  title={cm.description}
                  onClick={() =>
                    setModifiers((prev) =>
                      prev.includes(cm.id) ? prev.filter((x) => x !== cm.id) : [...prev, cm.id]
                    )
                  }
                  className={`px-2 py-1 rounded border font-pixel ${
                    active
                      ? 'bg-rose-500 text-white border-rose-200'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {cm.icon} {cm.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Starter Roster Grid */}
        <div className="flex-1 min-h-0 flex flex-col p-2.5 gap-2 overflow-hidden">
          <div className="flex gap-2 shrink-0">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search all Gen 1–9 starters..."
                className="w-full bg-slate-900 border border-slate-700 rounded pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>
            <button
              onClick={() => {
                audio.playBlip();
                setShowLocked((v) => !v);
              }}
              className={`px-3 py-2 rounded font-pixel text-[10px] border ${
                showLocked
                  ? 'bg-slate-700 border-slate-500 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              {showLocked ? 'Showing All' : 'Unlocked Only'}
            </button>
          </div>

          {/* Generation Filter Bar (All + Gen 1..9) */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => (
              <button
                key={g}
                onClick={() => {
                  audio.playBlip();
                  setGenFilter(g);
                }}
                className={`px-2 py-1 rounded font-pixel text-[10px] border shrink-0 ${
                  genFilter === g
                    ? 'bg-amber-500 text-slate-950 border-amber-200'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                }`}
              >
                {g === 0 ? 'ALL' : `G${g}`}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5 gap-2 pr-1 content-start">
            {filteredSpecies.map((sp) => {
              const unlock = meta.starters[sp.id];
              const unlocked = Boolean(unlock?.unlocked);
              const cost = getEffectiveStarterCost(sp.id, unlock);
              const inTeam = team.some((t) => t.speciesId === sp.id);
              const focused = focusedId === sp.id;
              const canAfford = spentPoints + cost <= effectiveMaxBudget && team.length < MAX_PARTY && !partnerSpeciesSet.has(sp.id);

              return (
                <button
                  key={sp.id}
                  onClick={() => {
                    audio.playBlip();
                    setFocusedId(sp.id);
                  }}
                  onDoubleClick={() => handleToggleTeam(sp.id)}
                  className={`relative rounded-lg border-2 p-2 flex flex-col items-center gap-0.5 text-center transition ${
                    inTeam
                      ? 'bg-emerald-950/70 border-emerald-400'
                      : focused
                        ? 'bg-slate-800 border-amber-400'
                        : unlocked
                          ? 'bg-slate-900/90 border-slate-700 hover:border-slate-500'
                          : 'bg-slate-950/80 border-slate-800 opacity-50'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 px-1.5 py-0.5 rounded font-pixel text-[9px] ${
                      inTeam
                        ? 'bg-emerald-400 text-slate-950'
                        : canAfford || !unlocked
                          ? 'bg-slate-800 text-amber-300 border border-slate-600'
                          : 'bg-rose-950 text-rose-300 border border-rose-700'
                    }`}
                  >
                    {cost}pt
                  </span>
                  {unlock?.shinyUnlocked && (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 absolute top-1 right-1" />
                  )}
                  <SpriteImage
                    speciesId={sp.id}
                    shinyTier={getCustom(sp.id).shinyTier}
                    className={`w-12 h-12 sm:w-14 sm:h-14 mt-2 ${!unlocked ? 'brightness-0' : ''}`}
                  />
                  <div className="font-pixel text-[10px] text-white truncate w-full">{sp.name}</div>
                  <div className="text-[9px] text-slate-400">🍬 {unlock?.candies ?? 0}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Focused Starter Inspector & Candy Upgrades */}
        <div className="lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-slate-800 bg-slate-900/95 p-3 overflow-y-auto shrink-0 max-h-[38dvh] lg:max-h-none space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 bg-slate-950 rounded-lg border border-slate-700 flex items-center justify-center shrink-0">
              <SpriteImage
                speciesId={focusedSpecies.id}
                shinyTier={focusedCustom.shinyTier}
                className={`w-14 h-14 ${!focusedUnlock?.unlocked ? 'brightness-0' : ''}`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <h2 className="font-pixel text-sm text-white truncate">{focusedSpecies.name}</h2>
                <span className="font-pixel text-xs text-amber-300">{focusedCost} PTS</span>
              </div>
              <div className="flex gap-1 mt-1">
                {focusedSpecies.types.map((t) => (
                  <TypeBadge key={t} type={t} />
                ))}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Candies: <strong className="text-amber-300">🍬 {focusedUnlock?.candies ?? 0}</strong> · BST{' '}
                {Object.values(focusedSpecies.baseStats).reduce((a, b) => a + b, 0)}
              </div>
            </div>
          </div>

          {focusedUnlock?.unlocked ? (
            <>
              {/* Add / Remove Button */}
              <button
                onClick={() => handleToggleTeam(focusedId)}
                disabled={
                  !isFocusedInTeam &&
                  (spentPoints + focusedCost > effectiveMaxBudget ||
                    team.length >= MAX_PARTY ||
                    partnerSpeciesSet.has(focusedId))
                }
                className={`pixel-btn w-full flex items-center justify-center gap-2 font-pixel text-xs rounded border-2 ${
                  isFocusedInTeam
                    ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-300'
                    : 'bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 border-emerald-200'
                }`}
              >
                {isFocusedInTeam ? (
                  <>
                    <Trash2 className="w-4 h-4" /> Remove from Team
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> Add to Team ({focusedCost} pts)
                  </>
                )}
              </button>

              {/* Customization Controls */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-[10px] font-pixel text-slate-400 mb-1">ABILITY</label>
                  <select
                    value={focusedCustom.abilityId}
                    onChange={(e) => updateCustom(focusedId, { abilityId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-white"
                  >
                    {focusedUnlock.unlockedAbilities.map((abId) => (
                      <option key={abId} value={abId}>
                        {getAbility(abId).name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-pixel text-slate-400 mb-1">NATURE</label>
                  <select
                    value={focusedCustom.natureId}
                    onChange={(e) => updateCustom(focusedId, { natureId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-xs text-white"
                  >
                    {focusedUnlock.unlockedNatures.map((natId) => (
                      <option key={natId} value={natId}>
                        {NATURES[natId]?.name ?? natId}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() =>
                    updateCustom(focusedId, { gender: focusedCustom.gender === 'M' ? 'F' : 'M' })
                  }
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded py-1.5 font-pixel text-[11px]"
                >
                  Gender: {focusedCustom.gender === 'M' ? '♂ Male' : '♀ Female'}
                </button>

                <button
                  onClick={() => {
                    audio.playBlip();
                    const nextTier = ((focusedCustom.shinyTier + 1) % 4) as ShinyTier;
                    updateCustom(focusedId, { shinyTier: nextTier, shiny: nextTier > 0 });
                  }}
                  className={`border rounded py-1.5 font-pixel text-[11px] flex items-center justify-center gap-1 ${
                    focusedCustom.shinyTier === 3
                      ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                      : focusedCustom.shinyTier === 2
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                        : focusedCustom.shinyTier === 1
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {focusedCustom.shinyTier === 0
                    ? 'Shiny: OFF'
                    : focusedCustom.shinyTier === 1
                      ? 'Shiny ★'
                      : focusedCustom.shinyTier === 2
                        ? 'Custom ★★'
                        : 'Epic ★★★'}
                </button>
              </div>

              {/* Inherited Trait Equip (HYP-218) */}
              {(meta.inheritedTraits?.length ?? 0) > 0 && (
                <div className="border-t border-slate-800 pt-2">
                  <label className="block text-[10px] font-pixel text-purple-300 uppercase mb-1">
                    Inherited Trait (1 max · +10% bonus / -5% trade-off)
                  </label>
                  <select
                    value={focusedCustom.inheritedTraitId ?? ''}
                    onChange={(e) =>
                      updateCustom(focusedId, { inheritedTraitId: e.target.value || undefined })
                    }
                    className="w-full bg-slate-950 border border-purple-500/50 rounded px-2 py-1.5 text-xs text-white"
                  >
                    <option value="">None (Standard)</option>
                    {(meta.inheritedTraits ?? []).map((tId) => (
                      <option key={tId} value={tId}>
                        {tId.replace(/_/g, ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Species Candy Meta-Upgrades */}
              <div className="space-y-1.5 border-t border-slate-800 pt-2">
                <div className="text-[10px] font-pixel text-amber-300 uppercase">Species Candy Upgrades</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    disabled={focusedUnlock.costReductions >= 2 || focusedUnlock.candies < costReductionPrice}
                    onClick={handleReduceCost}
                    className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 rounded p-2 text-left text-[11px]"
                  >
                    <div className="font-pixel text-[10px] text-sky-300 flex items-center gap-1">
                      <Zap className="w-3 h-3" /> Cost -1 ({focusedUnlock.costReductions}/2)
                    </div>
                    <div className="text-slate-400 mt-0.5">
                      {focusedUnlock.costReductions >= 2 ? 'MAXED' : `🍬 ${costReductionPrice} Candies`}
                    </div>
                  </button>

                  <button
                    disabled={focusedUnlock.passiveUnlocked || focusedUnlock.candies < 8}
                    onClick={handleUnlockPassive}
                    className="bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600 rounded p-2 text-left text-[11px]"
                  >
                    <div className="font-pixel text-[10px] text-fuchsia-300 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Passive
                    </div>
                    <div className="text-slate-400 mt-0.5 truncate">
                      {focusedUnlock.passiveUnlocked
                        ? getAbility(focusedSpecies.passiveAbility).name
                        : `🍬 8 (${getAbility(focusedSpecies.passiveAbility).name})`}
                    </div>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400 bg-slate-950/70 border border-slate-800 rounded p-3">
              Locked! Catch <strong>{focusedSpecies.name}</strong> in wild waves or hatch it from the{' '}
              <strong>Egg Gacha</strong> to unlock as a starter.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sticky Team Bar & Launch Button */}
      <div className="border-t-2 border-slate-800 bg-slate-900 px-3 py-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          {team.length === 0 ? (
            <span className="text-xs text-slate-400 font-pixel">Select 1–6 starters (up to 10 pts)</span>
          ) : (
            team.map((s) => (
              <button
                key={s.speciesId}
                onClick={() => handleToggleTeam(s.speciesId)}
                title="Tap to remove"
                className="flex items-center gap-1 bg-slate-800 hover:bg-rose-950/70 border border-emerald-500/60 rounded px-2 py-1 shrink-0"
              >
                <SpriteImage speciesId={s.speciesId} variant="icon" shiny={s.shiny} className="w-7 h-7" />
                <span className="font-pixel text-[10px] text-white">{getSpecies(s.speciesId).name}</span>
              </button>
            ))
          )}
        </div>

        <button
          disabled={team.length === 0 || (isJointCoop && !jointCheck.ok)}
          onClick={() => {
            audio.playConfirm();
            const mergedMods = dailyChallenge && !modifiers.includes(dailyInfo.modifier)
              ? [...modifiers, dailyInfo.modifier]
              : modifiers;
            onStartRun(team, mode, {
              difficulty,
              ascensionLevel,
              modifiers: mergedMods,
              corruptedWorld,
              dailyDateKey: dailyChallenge ? dailyInfo.dateKey : undefined,
              randomizer: randomizeWilds ? { wilds: true } : undefined,
            });
          }}
          className="pixel-btn shrink-0 flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 disabled:opacity-40 text-slate-950 font-pixel text-xs sm:text-sm rounded-lg px-4 border-2 border-emerald-200"
        >
          <Play className="w-4 h-4 fill-slate-950" />
          START {mode.toUpperCase()}
        </button>
      </div>
    </div>
  );
};
