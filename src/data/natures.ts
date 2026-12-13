import { NatureDef } from '../types/pokemon';

export const NATURES: Record<string, NatureDef> = {
  hardy: { id: 'hardy', name: 'Hardy' },
  lonely: { id: 'lonely', name: 'Lonely', up: 'atk', down: 'def' },
  brave: { id: 'brave', name: 'Brave', up: 'atk', down: 'spe' },
  adamant: { id: 'adamant', name: 'Adamant', up: 'atk', down: 'spa' },
  naughty: { id: 'naughty', name: 'Naughty', up: 'atk', down: 'spd' },
  bold: { id: 'bold', name: 'Bold', up: 'def', down: 'atk' },
  docile: { id: 'docile', name: 'Docile' },
  relaxed: { id: 'relaxed', name: 'Relaxed', up: 'def', down: 'spe' },
  impish: { id: 'impish', name: 'Impish', up: 'def', down: 'spa' },
  lax: { id: 'lax', name: 'Lax', up: 'def', down: 'spd' },
  timid: { id: 'timid', name: 'Timid', up: 'spe', down: 'atk' },
  hasty: { id: 'hasty', name: 'Hasty', up: 'spe', down: 'def' },
  serious: { id: 'serious', name: 'Serious' },
  jolly: { id: 'jolly', name: 'Jolly', up: 'spe', down: 'spa' },
  naive: { id: 'naive', name: 'Naive', up: 'spe', down: 'spd' },
  modest: { id: 'modest', name: 'Modest', up: 'spa', down: 'atk' },
  mild: { id: 'mild', name: 'Mild', up: 'spa', down: 'def' },
  quiet: { id: 'quiet', name: 'Quiet', up: 'spa', down: 'spe' },
  bashful: { id: 'bashful', name: 'Bashful' },
  rash: { id: 'rash', name: 'Rash', up: 'spa', down: 'spd' },
  calm: { id: 'calm', name: 'Calm', up: 'spd', down: 'atk' },
  gentle: { id: 'gentle', name: 'Gentle', up: 'spd', down: 'def' },
  sassy: { id: 'sassy', name: 'Sassy', up: 'spd', down: 'spe' },
  careful: { id: 'careful', name: 'Careful', up: 'spd', down: 'spa' },
  quirky: { id: 'quirky', name: 'Quirky' },
};

export const NATURE_LIST = Object.values(NATURES);

export function getNatureMultiplier(natureId: string, stat: 'atk' | 'def' | 'spa' | 'spd' | 'spe'): number {
  const nat = NATURES[natureId];
  if (!nat) return 1;
  if (nat.up === stat) return 1.1;
  if (nat.down === stat) return 0.9;
  return 1;
}
