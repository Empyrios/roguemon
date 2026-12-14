import { PokemonType } from '../types/pokemon';

export interface RivalProfileDef {
  id: string;
  name: string;
  title: string;
  archetype: 'aggressive' | 'tactical' | 'defensive' | 'speedster' | 'mystic';
  acePool: number[]; // base starter species IDs
  recruitPool: number[]; // thematic recruitment pool
  preferredItems: string[];
  dialogues: {
    firstMeet: string;
    midRun: string;
    afterPlayerWin: string;
    finalShowdown: string;
  };
}

export const RIVAL_PROFILES: RivalProfileDef[] = [
  {
    id: 'kael',
    name: 'Kael',
    title: 'Blazing Rival',
    archetype: 'aggressive',
    acePool: [4, 255, 390, 813, 909],
    recruitPool: [58, 228, 443, 551, 610, 821, 935],
    preferredItems: ['charcoal', 'enchant_berserker', 'scope_lens', 'enchant_solar_ember'],
    dialogues: {
      firstMeet: "Hey! Don't blink — I'm clearing every biome before you even warm up!",
      midRun: "You've gotten sharper! Good — I caught a new partner specifically to break your lineup!",
      afterPlayerWin: "Tch... alright, you earned that one. Next checkpoint, my team will be evolved and ready.",
      finalShowdown: "This is it! Everything we've trained, evolved, and forged — show me your absolute best!",
    },
  },
  {
    id: 'lyra_v',
    name: 'Lyra',
    title: 'Tactician Rival',
    archetype: 'tactical',
    acePool: [7, 258, 393, 656, 912],
    recruitPool: [280, 447, 529, 679, 778, 957],
    preferredItems: ['leftovers', 'enchant_aegis', 'sitrus_berry', 'enchant_frostbite'],
    dialogues: {
      firstMeet: "Let's test our drafts! I've mapped out the type advantages for this entire act.",
      midRun: "I analyzed our last battle and adjusted my squad accordingly. Let's see how you adapt!",
      afterPlayerWin: "Impressive execution. I'm taking notes — you won't catch me off guard twice.",
      finalShowdown: "Our final thesis battle! My perfected team versus yours — let's make history!",
    },
  },
  {
    id: 'orion',
    name: 'Orion',
    title: 'Storm Rival',
    archetype: 'speedster',
    acePool: [25, 252, 656, 816, 906],
    recruitPool: [396, 403, 570, 661, 848, 885, 921],
    preferredItems: ['quick_claw', 'enchant_chrono', 'enchant_storm_coil', 'magnet'],
    dialogues: {
      firstMeet: "Speed wins roguelites! If you can't keep up, you're already swept!",
      midRun: "My team just hit a new gear — faster, stronger, and fully tuned!",
      afterPlayerWin: "Whoa, you actually outpaced me! Give me ten more waves and I'll leave you in the dust.",
      finalShowdown: "Full throttle! No holding back — winner takes the Rogue Crown!",
    },
  },
  {
    id: 'seraphina',
    name: 'Seraphina',
    title: 'Arcane Rival',
    archetype: 'mystic',
    acePool: [280, 133, 653, 722, 728],
    recruitPool: [92, 355, 607, 704, 859, 957, 971],
    preferredItems: ['enchant_arcane_echo', 'twisted_spoon', 'lum_berry', 'enchant_soul_harvest'],
    dialogues: {
      firstMeet: "Fate crossed our routes on this map. Let's see whose bond shines brighter.",
      midRun: "My partners have evolved and attuned to new enchantments since we last met.",
      afterPlayerWin: "A brilliant battle! Every clash teaches my team a new secret.",
      finalShowdown: "All paths converge here. Witness the culmination of our journey!",
    },
  },
  {
    id: 'darius',
    name: 'Darius',
    title: 'Ironclad Rival',
    archetype: 'defensive',
    acePool: [1, 152, 387, 650, 810],
    recruitPool: [304, 436, 524, 624, 679, 932, 996],
    preferredItems: ['enchant_thorns', 'enchant_titan_heart', 'leftovers', 'metal_coat'],
    dialogues: {
      firstMeet: "Endurance wins long runs. Let's see if your offense can even dent my wall.",
      midRun: "Still standing? Good! My squad has grown tougher and picked up new armor.",
      afterPlayerWin: "You cracked my defense! Respect — I'll fortify even harder for our rematch.",
      finalShowdown: "Unstoppable force meets immovable wall. Let's settle this once and for all!",
    },
  },
];

// Counter-type lookup so rivals fairly adapt to player's observed types from previous battles
export const COUNTER_RECRUITS: Partial<Record<PokemonType, number[]>> = {
  fire: [7, 258, 393, 551, 912],
  water: [25, 252, 403, 906, 921],
  grass: [4, 255, 396, 661, 909],
  electric: [50, 328, 443, 529, 551],
  dragon: [280, 361, 698, 957, 996],
  psychic: [92, 215, 570, 624, 859],
  fighting: [63, 280, 396, 661, 778],
  steel: [4, 255, 447, 529, 909],
  fairy: [92, 304, 543, 624, 957],
};

export function getRivalProfile(id: string): RivalProfileDef {
  return RIVAL_PROFILES.find((r) => r.id === id) ?? RIVAL_PROFILES[0];
}
