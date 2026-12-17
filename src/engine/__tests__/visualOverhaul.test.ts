import { describe, expect, it } from 'vitest';
import { ApprovedRarityTier, RARITY_VISUALS, resolveRarityTier } from '../../components/ui/VisualPrimitives';
import { MOVE_LIST } from '../../data/moves';
import { getEffectiveMoveAnimMs, MOVE_ANIMATIONS } from '../../data/moveAnimations';
import { createDefaultMetaSave } from '../../services/storage';
import { safeParseJson } from '../../services/saveValidator';

describe('Visual, UI/UX & Animation Overhaul verification (#126-#135)', () => {
  it('defines all 8 approved rarity tiers with distinct non-colour symbols and ascending reveal timings', () => {
    const ordered: ApprovedRarityTier[] = [
      'normal',
      'common',
      'uncommon',
      'rare',
      'epic',
      'legendary',
      'mythic',
      'primordial',
    ];
    const symbols = new Set<string>();
    let prevDuration = 0;

    ordered.forEach((tier, idx) => {
      const spec = RARITY_VISUALS[tier];
      expect(spec).toBeDefined();
      expect(spec.tierRank).toBe(idx + 1);
      expect(spec.label.length).toBeGreaterThan(0);
      expect(spec.symbol.length).toBeGreaterThan(0);
      symbols.add(spec.symbol);
      expect(spec.revealDurationMs).toBeGreaterThan(prevDuration);
      prevDuration = spec.revealDurationMs;
    });

    // Every tier has a unique non-colour symbol
    expect(symbols.size).toBe(ordered.length);

    // LootRarity values cleanly resolve into the 8-tier visual system
    expect(resolveRarityTier('poke')).toBe('common');
    expect(resolveRarityTier('master')).toBe('primordial');
  });

  it('maintains 100% move animation coverage and valid Normal / Fast / Reduced Motion timings', () => {
    for (const mv of MOVE_LIST) {
      expect(MOVE_ANIMATIONS[mv.id]).toBeDefined();
      const normalMs = getEffectiveMoveAnimMs(mv.id, 1, false, false);
      const fastMs = getEffectiveMoveAnimMs(mv.id, 4, false, false);
      const reducedMs = getEffectiveMoveAnimMs(mv.id, 1, true, false);
      const skipMs = getEffectiveMoveAnimMs(mv.id, 1, false, true);

      expect(normalMs).toBeGreaterThanOrEqual(240);
      expect(fastMs).toBeGreaterThan(0);
      expect(fastMs).toBeLessThanOrEqual(normalMs);
      expect(reducedMs).toBeGreaterThan(0);
      expect(reducedMs).toBeLessThanOrEqual(normalMs);
      expect(skipMs).toBeGreaterThan(0);
      expect(skipMs).toBeLessThanOrEqual(120);
    }
  });

  it('preserves full save compatibility with new optional accessibility settings', () => {
    const meta = createDefaultMetaSave();
    const enhancedMeta = {
      ...meta,
      settings: {
        ...meta.settings,
        reducedMotion: true,
        screenShake: false,
        screenFlash: false,
        textScale: 'large' as const,
      },
    };
    const serialized = JSON.stringify({
      version: 1,
      exportedAt: Date.now(),
      meta: enhancedMeta,
      activeRun: null,
    });
    const parsed = safeParseJson(serialized);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const bundle = parsed.data as { meta: typeof enhancedMeta };
      expect(bundle.meta.settings.screenShake).toBe(false);
      expect(bundle.meta.settings.screenFlash).toBe(false);
      expect(bundle.meta.settings.textScale).toBe('large');
    }
  });
});
