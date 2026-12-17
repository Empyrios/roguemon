export type PokemonType =
  | 'normal'
  | 'fire'
  | 'water'
  | 'electric'
  | 'grass'
  | 'ice'
  | 'fighting'
  | 'poison'
  | 'ground'
  | 'flying'
  | 'psychic'
  | 'bug'
  | 'rock'
  | 'ghost'
  | 'dragon'
  | 'dark'
  | 'steel'
  | 'fairy';

export type MoveCategory = 'physical' | 'special' | 'status';

export type PrimaryStatus = 'BRN' | 'PSN' | 'TOX' | 'PAR' | 'SLP' | 'FRZ' | null;

export type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export type BattleStatKey = 'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'acc' | 'eva';

export interface BaseStats {
  hp: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
}

export interface StatStages {
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  acc: number;
  eva: number;
}

export interface NatureDef {
  id: string;
  name: string;
  up?: Exclude<StatKey, 'hp'>;
  down?: Exclude<StatKey, 'hp'>;
}

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
}

export interface MoveSecondaryEffect {
  chance: number; // 0-100
  status?: Exclude<PrimaryStatus, null>;
  volatile?: 'confusion' | 'flinch' | 'leech_seed';
  statChanges?: Partial<Record<BattleStatKey, number>>;
  target?: 'self' | 'opponent';
}

export interface MoveDef {
  id: string;
  name: string;
  type: PokemonType;
  category: MoveCategory;
  power: number; // 0 for status
  accuracy: number; // 0 means always hits
  pp: number;
  priority?: number;
  critRatio?: number; // 1 = normal, 2 = high crit
  drainRatio?: number; // e.g., 0.5 heals 50% of damage dealt
  recoilRatio?: number; // e.g., 0.25 takes 25% of damage dealt
  multiHit?: [number, number]; // e.g., [2, 5] or [2, 2]
  protect?: boolean;
  healRatio?: number; // e.g., 0.5 heals 50% max HP
  secondary?: MoveSecondaryEffect;
  statChanges?: {
    target: 'self' | 'opponent';
    stages: Partial<Record<BattleStatKey, number>>;
  };
  statusEffect?: Exclude<PrimaryStatus, null>;
  volatileEffect?: 'confusion' | 'leech_seed';
  description: string;
}

export type MoveUpgradeKind = 'pp_boost' | 'multi_strike' | 'siphon_heal' | 'spread_arc';

export interface MoveSlot {
  moveId: string;
  pp: number;
  maxPp: number;
  upgrade?: {
    kind: MoveUpgradeKind;
    level: number;
    label: string;
  };
}

export interface EvolutionDef {
  targetId: number;
  level?: number;
  item?: string;
}

export interface LearnsetEntry {
  level: number;
  moveId: string;
}

export type CustomFormId =
  | 'shadow'
  | 'radiant'
  | 'crystal'
  | 'volcanic'
  | 'abyssal'
  | 'cyber'
  | 'ancient'
  | 'frostborn'
  | 'stormforged'
  | 'venomous'
  | 'astral'
  | 'gilded'
  | 'bloodmoon'
  | 'prismatic';

export interface CustomFormDef {
  id: CustomFormId;
  name: string;
  badgeText: string;
  rarityWeight: number; // relative weight among forms
  description: string;
  addedType: PokemonType;
  statMults: {
    hp: number;
    atk: number;
    def: number;
    spa: number;
    spd: number;
    spe: number;
  };
  bonusMoveId: string;
  bonusAbilityId?: string;
  goldMultiplier?: number;
  spriteFilter: string; // CSS filter applied to sprite
  auraColor: string;    // CSS glow/ring color
  badgeClass: string;   // Tailwind badge styling
}

export interface SpeciesDef {
  id: number; // National Dex number
  slug: string; // Showdown sprite slug (e.g., "charizard", "mr-mime", "nidoranm")
  name: string;
  generation: number; // 1 - 9
  types: [PokemonType] | [PokemonType, PokemonType];
  baseStats: BaseStats;
  catchRate: number; // 3 - 255
  baseExp: number;
  starterCost: number; // 1 - 8
  isStarterEligible?: boolean; // base form of evolution line
  abilities: string[];
  passiveAbility: string;
  learnset: LearnsetEntry[];
  evolution?: EvolutionDef;
  biomes: BiomeId[];
  eggTier?: EggTier;
}

export type Gender = 'M' | 'F' | 'N';
export type ShinyTier = 0 | 1 | 2 | 3;

export interface VolatileState {
  confusionTurns: number;
  flinched: boolean;
  leechSeed: boolean;
  protected: boolean;
  protectStreak: number;
  toxicCounter: number;
}

export interface HeldItemStack {
  itemId: string;
  count: number;
}

export interface PokemonInstance {
  uid: string;
  speciesId: number;
  nickname?: string;
  level: number;
  exp: number;
  nextLevelExp: number;
  hp: number;
  maxHp: number;
  stats: BaseStats;
  ivs: BaseStats;
  natureId: string;
  abilityId: string;
  passiveUnlocked: boolean;
  gender: Gender;
  shiny: boolean;
  shinyTier?: ShinyTier;
  customFormId?: CustomFormId;
  typeOverrides?: PokemonType[];
  statMultipliers?: Partial<Record<StatKey, number>>;
  status: PrimaryStatus;
  sleepTurns: number;
  moves: MoveSlot[];
  heldItems: HeldItemStack[];
  statStages: StatStages;
  volatiles: VolatileState;
  // Fusion & Transformation state (optional for 100% save backwards compatibility)
  fusion?: FusionData;
  teraType?: PokemonType;
  activeTransform?: ActiveTransformation;
  hasUsedZMove?: boolean;
  // Boss properties
  isBoss?: boolean;
  bossShields?: number; // current remaining shield segments
  bossMaxShields?: number;
  // Exceptional creature, Awakening, Bond Transformation & Inherited Trait state (HYP-212..218)
  exceptionalTrait?: 'alpha' | 'perfect' | 'awakened' | 'ancient';
  ancientAbilityId?: string;
  awakenedPassiveId?: string;
  runMilestones?: {
    kos: number;
    bossKos: number;
    superEffectiveKos: number;
    lowHpSurvivals: number;
  };
  bondPoints?: number; // 0..100 within-run individual bond (HYP-213)
  bondTransformUnlocked?: boolean;
  inheritedTraitId?: string;
}

export type BiomeId =
  | 'town'
  | 'plains'
  | 'forest'
  | 'lake'
  | 'beach'
  | 'desert'
  | 'cave'
  | 'swamp'
  | 'dojo'
  | 'snowfield'
  | 'volcano'
  | 'power_plant'
  | 'graveyard'
  | 'fairy_glade'
  | 'abyss'
  | 'space';

export interface BiomeDef {
  id: BiomeId;
  name: string;
  description: string;
  order: number;
  themeGradient: string;
  groundColor: string;
  accentColor: string;
  wildPool: number[]; // species IDs
  bossPool: number[]; // species IDs
  trainerName: string;
  trainerTitle: string;
  trainerTeam: number[];
}

export type LootRarity = 'poke' | 'great' | 'ultra' | 'rogue' | 'master';

export type ItemCategory =
  | 'healing'
  | 'status'
  | 'revive'
  | 'pp'
  | 'ball'
  | 'lure'
  | 'held_berry'
  | 'held_type'
  | 'held_utility'
  | 'enchant'
  | 'x_item'
  | 'meta'
  | 'candy'
  | 'transform';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: LootRarity;
  shopPrice?: number; // if available in guaranteed top shop
  description: string;
  icon: string; // emoji or short code
  spriteUrl?: string; // real official item sprite (e.g. Pokéballs)
  color: string;
  // Enchantment visual aura metadata
  enchantAuraColor?: string;
  enchantShortTag?: string;
  // Functional metadata
  healAmount?: number; // flat HP or 9999 for full
  healPercent?: number;
  revivePercent?: number;
  ppAmount?: number;
  ballMultiplier?: number;
  boostType?: PokemonType;
  xStat?: BattleStatKey;
  maxStack?: number;
  voucherCount?: number;
  // Custom transformation item metadata
  transformKind?:
    | 'mint'
    | 'type_core'
    | 'ability_capsule'
    | 'ability_patch'
    | 'chaos_orb'
    | 'form_catalyst'
    | 'stat_elixir'
    | 'tm_move'
    | 'shiny_mirror';
  mintNatureId?: string;
  coreType?: PokemonType;
  elixirMults?: Partial<Record<StatKey, number>>;
  tmMoveId?: string;
}

export interface LootOption {
  id: string;
  itemId: string;
  rarity: LootRarity;
  quantity: number;
}

export type RunMode = 'classic' | 'endless' | 'adventure' | 'coop' | 'versus' | 'boss_rush';
export type ProgressionMode = 'classic' | 'endless';
export type PlayerMode = 'solo' | 'coop' | 'versus';
export type DifficultyId = 'story' | 'standard' | 'veteran' | 'master';
export type ChallengeModifierId = 'glass_cannon' | 'no_shop_heal' | 'nuzlocke' | 'monotype' | 'boss_gauntlet';

export interface RunConfigOptions {
  difficulty?: DifficultyId;
  ascensionLevel?: number;
  modifiers?: ChallengeModifierId[];
  corruptedWorld?: boolean;
  dailyDateKey?: string;
  randomizer?: {
    wilds?: boolean;
    abilities?: boolean;
  };
}

export interface AchievementUnlock {
  id: string;
  unlockedAt: number;
}

export interface SpeciesMasteryEntry {
  speciesId: number;
  xp: number;
  rank: number; // 0..5
  wins: number;
}

export interface RunHistoryEntry {
  runId: string;
  outcome: 'victory' | 'defeat';
  endedAt: number;
  durationMs: number;
  progressionMode: ProgressionMode;
  playerMode: PlayerMode;
  waveReached: number;
  biomeId: BiomeId;
  seed: number;
  pokemonCaught: number;
  goldFinal: number;
  difficulty: DifficultyId;
  ascensionLevel: number;
  corruptedWorld: boolean;
  dailyDateKey?: string;
  modifiers: ChallengeModifierId[];
  partySpeciesIds: number[];
}

export interface RelicStack {
  relicId: string;
  count: number;
}

export interface ChampionPokemonSnapshot {
  speciesId: number;
  nickname?: string;
  level: number;
  maxHp: number;
  stats: BaseStats;
  ivs: BaseStats;
  natureId: string;
  abilityId: string;
  passiveUnlocked: boolean;
  gender: Gender;
  shiny: boolean;
  shinyTier?: ShinyTier;
  customFormId?: CustomFormId;
  typeOverrides?: PokemonType[];
  statMultipliers?: Partial<Record<StatKey, number>>;
  moves: string[];
  heldItems: HeldItemStack[];
  fusion?: FusionData;
  teraType?: PokemonType;
}

export interface HallOfFameEntry {
  id: string;
  runId: string;
  completedAt: number;
  progressionMode: ProgressionMode;
  playerMode: PlayerMode;
  seed: number;
  wavesCleared: number;
  pokemonCaught: number;
  goldFinal: number;
  durationMs: number;
  partnerName?: string;
  defeatedEcho?: boolean;
  relics: RelicStack[];
  team: ChampionPokemonSnapshot[];
}

export type TransformationType =
  | 'mega'
  | 'gigantamax'
  | 'dynamax'
  | 'tera'
  | 'z_move'
  | 'primal'
  | 'ultra_burst'
  | 'species_form'
  | 'bond_surge';

export interface ActiveTransformation {
  type: TransformationType;
  formName: string;
  teraType?: PokemonType;
  turnsRemaining?: number; // 3 for Dynamax/G-Max, undefined for battle-long Mega/Primal/Ultra/Tera
  statMults: Partial<Record<StatKey, number>>;
  overrideTypes?: PokemonType[];
  auraColor: string;
  spriteFilter?: string;
}

export interface FusionData {
  secondarySpeciesId: number;
  secondaryName: string;
  secondaryShiny: boolean;
  secondaryShinyTier?: ShinyTier;
  secondaryCustomFormId?: CustomFormId;
  secondaryAbilityId: string;
  secondaryTypes: PokemonType[];
  fusedName: string;
  originalPrimaryMoves: string[];
  originalSecondaryMoves: string[];
}

export type MapNodeType =
  | 'wild'
  | 'trainer'
  | 'elite'
  | 'boss'
  | 'pokecenter'
  | 'shop'
  | 'treasure'
  | 'mystery'
  | 'secret'
  | 'rival'
  | 'biome_fork'
  | 'rest_camp'
  | 'black_market'
  | 'ancient_vault'
  | 'observatory'
  | 'auction_house'
  | 'battle_arena'
  | 'research_facility';

export interface RunQuestState {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  progress: number;
  rewardGold: number;
  rewardRelicId?: string;
  completed: boolean;
}

export interface AdventureMapNode {
  id: string;
  row: number; // 0..9 within current act/biome
  col: number; // 0..3 lane
  type: MapNodeType;
  biomeId: BiomeId;
  nextBiomeId?: BiomeId; // for biome_fork / boss transition
  connections: string[]; // node IDs in row + 1
  visited: boolean;
  label: string;
}

export interface AdventureMapState {
  act: number; // 1, 2, 3...
  biomeId: BiomeId;
  nodes: AdventureMapNode[];
  currentNodeId: string | null;
  completedNodeIds: string[];
}

export interface PersistentRivalState {
  rivalId: string;
  name: string;
  title: string;
  archetype: 'aggressive' | 'tactical' | 'defensive' | 'speedster' | 'mystic';
  encountersCompleted: number;
  winsAgainstPlayer: number;
  lossesToPlayer: number;
  observedPlayerTypes: PokemonType[];
  team: PokemonInstance[];
  dialogueIndex: number;
}

export interface ActiveEventState {
  eventId: string;
  resolvedMessage?: string;
  resolvedRewards?: string[];
}

export type EncounterType = 'wild' | 'boss' | 'trainer';

export interface ActiveEncounter {
  type: EncounterType;
  trainerName?: string;
  trainerTitle?: string;
  enemies: PokemonInstance[];
  activeEnemyIndex: number;
  canCatch: boolean;
  lureActive?: boolean;
  turnCount?: number;
}

export type RunPhase =
  | 'map'
  | 'event'
  | 'battle'
  | 'shop'
  | 'move_learn'
  | 'evolve'
  | 'biome_transition'
  | 'pvp_checkpoint'
  | 'victory'
  | 'gameover';

export interface PendingMoveLearn {
  pokemonUid: string;
  moveId: string;
}

export interface EvolutionBranchOption {
  targetSpeciesId: number;
  label: string;
  requirement: string;
  consumeItemId?: string;
  bonusDesc?: string;
  customFormId?: CustomFormId;
}

export interface PendingEvolution {
  pokemonUid: string;
  fromSpeciesId: number;
  toSpeciesId: number;
  branches?: EvolutionBranchOption[];
}

export interface RunState {
  runId: string;
  mode: RunMode;
  seed: number;
  rngState: number;
  wave: number;
  biomeId: BiomeId;
  biomeWave: number; // 1..10
  levelCap: number;
  gold: number;
  rerollCount: number;
  party: PokemonInstance[];
  activePartyIndex: number;
  bag: Record<string, number>; // balls & consumables
  xItemStages: Partial<Record<BattleStatKey, number>>; // persists within biome
  encounter: ActiveEncounter;
  phase: RunPhase;
  lootOptions: LootOption[];
  pendingMoveLearns: PendingMoveLearn[];
  pendingEvolutions: PendingEvolution[];
  lureWavesRemaining: number;
  wavesCleared: number;
  pokemonCaught: number;
  startedAt: number;
  updatedAt: number;
  // Major Expansion optional state (preserves 100% backwards compatibility with v1 saves)
  progressionMode?: ProgressionMode;
  playerMode?: PlayerMode;
  adventureMap?: AdventureMapState;
  activeEvent?: ActiveEventState | null;
  seenEventIds?: string[];
  rival?: PersistentRivalState;
  unlockedTransforms?: TransformationType[];
  transformUsedThisBattle?: boolean;
  dnaSplicers?: number;
  pvpWins?: number;
  pvpLosses?: number;
  pvpStreak?: number;
  multiplayerRoomId?: string;
  multiplayerRole?: 'host' | 'guest';
  // P1/P2 systems: team relics, full-party catch replacement, Echo finale snapshot, team synergy
  relics?: RelicStack[];
  pendingCatch?: PokemonInstance | null;
  echoTeamSnapshot?: ChampionPokemonSnapshot[];
  echoSourceHallId?: string;
  echoSourceLabel?: string;
  completedRewardWaves?: number[];
  hallOfFameRecorded?: boolean;
  switchCountThisBattle?: number;
  participantsThisBattle?: string[];
  // v1.3.0 Meta & Replayability options
  runConfig?: RunConfigOptions;
  activeQuest?: RunQuestState | null;
  treasureCluesFound?: number;
  wanderingCompanionUid?: string | null;
  metaBonuses?: {
    offenseMult: number;
    defenseMult: number;
    bossMult: number;
    expMult: number;
    goldMult: number;
    catchMult: number;
    shinyMult: number;
    shardMult: number;
  };
  // Boss Rush, Asymmetric Co-op, Curated Echo & Versus Lifecycle state
  bossRush?: boolean;
  bossRushMaxActs?: number;
  asymmetricRole?: 'vanguard' | 'tactician';
  activeAsymmetricEncounter?: {
    id: string;
    title: string;
    vanguardTask: string;
    tacticianTask: string;
    completed: boolean;
  } | null;
  curatedChallengeId?: string;
  versusCompletedCheckpoints?: number[];
  versusFinalDone?: boolean;
}

export type EggTier = 'common' | 'rare' | 'epic' | 'legendary' | 'manaphy';

export interface IncubatorEgg {
  id: string;
  tier: EggTier;
  speciesId: number;
  wavesRemaining: number;
  totalWaves: number;
  shiny: boolean;
}

export interface StarterUnlock {
  speciesId: number;
  unlocked: boolean;
  shinyUnlocked: boolean;
  unlockedShinyTiers?: ShinyTier[];
  candies: number;
  costReductions: number; // 0, 1, or 2
  passiveUnlocked: boolean;
  seen: boolean;
  caughtCount: number;
  unlockedAbilities: string[];
  unlockedNatures: string[];
}

export interface MetaSave {
  version: number;
  starters: Record<number, StarterUnlock>;
  vouchers: number;
  eggs: IncubatorEgg[];
  highestWaveClassic: number;
  highestWaveEndless: number;
  classicClears: number;
  totalRuns: number;
  totalCaught: number;
  hallOfFame?: HallOfFameEntry[];
  // v1.3.0 Permanent Meta-Progression, Achievements, Mastery, Ascension & Run History
  metaShards?: number;
  skillTree?: Record<string, number>;
  achievements?: Record<string, AchievementUnlock>;
  speciesMastery?: Record<number, SpeciesMasteryEntry>;
  runHistory?: RunHistoryEntry[];
  maxAscensionUnlocked?: number;
  dailyCompletions?: string[];
  // Inherited Traits from defeated exceptional foes (HYP-218) & Curated Echo completions (HYP-207)
  inheritedTraits?: string[];
  completedCuratedChallenges?: string[];
  settings: {
    muted: boolean;
    volume: number;
    lowHpBeep: boolean;
    haptics: boolean;
    battleSpeed: 1 | 2 | 3 | 4;
    reducedMotion?: boolean;
    skipAnimations?: boolean;
    screenShake?: boolean;
    screenFlash?: boolean;
    textScale?: 'normal' | 'large';
  };
}

export interface SaveBundle {
  version: number;
  exportedAt: number;
  meta: MetaSave;
  activeRun: RunState | null;
}

// Headless Battle Events for sequential React animation queue
export type BattleEvent =
  | { type: 'TURN_START'; turn: number }
  | { type: 'MESSAGE'; text: string }
  | { type: 'SWITCH_IN'; side: 'player' | 'enemy'; pokemonUid: string; name: string }
  | {
      type: 'MOVE_USED';
      side: 'player' | 'enemy';
      attackerUid: string;
      moveId: string;
      moveName: string;
      moveType: PokemonType;
    }
  | {
      type: 'DAMAGE';
      targetSide: 'player' | 'enemy';
      targetUid: string;
      amount: number;
      newHp: number;
      maxHp: number;
      isCrit: boolean;
      effectiveness: number;
      shieldBroken?: boolean;
      remainingShields?: number;
    }
  | { type: 'EFFECTIVENESS'; multiplier: number }
  | { type: 'HEAL'; targetSide: 'player' | 'enemy'; targetUid: string; amount: number; newHp: number; maxHp: number; reason: string }
  | {
      type: 'STAT_STAGE';
      targetSide: 'player' | 'enemy';
      targetUid: string;
      stat: BattleStatKey;
      delta: number;
      newStage: number;
    }
  | {
      type: 'STATUS_APPLIED';
      targetSide: 'player' | 'enemy';
      targetUid: string;
      status: Exclude<PrimaryStatus, null> | 'confusion' | 'flinch' | 'leech_seed';
    }
  | { type: 'STATUS_CLEARED'; targetSide: 'player' | 'enemy'; targetUid: string; reason: string }
  | { type: 'MISS'; side: 'player' | 'enemy'; moveName: string }
  | { type: 'BALL_THROW'; ballId: string; ballName: string }
  | { type: 'BALL_SHAKE'; shakeNumber: number }
  | { type: 'CAUGHT'; speciesId: number; name: string; shiny: boolean; shinyTier?: ShinyTier; customFormId?: CustomFormId; candiesAwarded: number }
  | { type: 'BALL_BROKE_FREE'; name: string }
  | { type: 'FAINT'; side: 'player' | 'enemy'; pokemonUid: string; name: string }
  | { type: 'EXP_GAIN'; pokemonUid: string; name: string; amount: number; newExp: number; nextLevelExp: number }
  | { type: 'LEVEL_UP'; pokemonUid: string; name: string; newLevel: number; maxHp: number; hp: number }
  | { type: 'EVOLVE'; pokemonUid: string; fromName: string; toName: string; toSpeciesId: number }
  | { type: 'ITEM_TRIGGER'; side: 'player' | 'enemy'; pokemonUid: string; itemName: string; text: string }
  | {
      type: 'TRANSFORM';
      side: 'player' | 'enemy';
      pokemonUid: string;
      transformType: TransformationType;
      formName: string;
      auraColor: string;
    }
  | { type: 'AWAKENED'; pokemonUid: string; name: string; passiveName: string; description: string }
  | { type: 'BOND_UNLOCKED'; pokemonUid: string; name: string }
  | {
      type: 'EXCEPTIONAL_REVEAL';
      side: 'enemy';
      pokemonUid: string;
      trait: 'alpha' | 'perfect' | 'awakened' | 'ancient';
      label: string;
    }
  | { type: 'VICTORY'; goldEarned: number }
  | { type: 'DEFEAT' }
  | { type: 'FLED' };

export type BattleAction =
  | { type: 'MOVE'; moveIndex: number }
  | { type: 'SWITCH'; partyIndex: number }
  | { type: 'BALL'; ballId: string }
  | { type: 'RUN' };
