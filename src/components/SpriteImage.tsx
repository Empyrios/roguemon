import React, { useEffect, useState } from 'react';
import { ActiveTransformation, CustomFormId, FusionData, ShinyTier } from '../types/pokemon';
import {
  getBattleSpriteChain,
  getCustomShinyStyle,
  getPartyIconChain,
  getSpeciesVisualScale,
} from '../data/sprites';
import { getSpecies } from '../data/species';
import { getCustomForm } from '../data/customForms';

interface SpriteImageProps {
  speciesId: number;
  variant?: 'front' | 'back' | 'icon';
  shiny?: boolean;
  shinyTier?: ShinyTier;
  customFormId?: CustomFormId;
  activeTransform?: ActiveTransformation;
  fusion?: FusionData;
  reducedMotion?: boolean;
  className?: string;
  alt?: string;
}

export const SpriteImage: React.FC<SpriteImageProps> = ({
  speciesId,
  variant = 'front',
  shiny = false,
  shinyTier,
  customFormId,
  activeTransform,
  fusion,
  reducedMotion = false,
  className = 'w-24 h-24',
  alt,
}) => {
  const sp = getSpecies(speciesId);
  const form = getCustomForm(customFormId);
  const effectiveTier: ShinyTier = shinyTier ?? (shiny ? 1 : 0);
  const useShinyBase = effectiveTier >= 1;
  const shinyStyle = getCustomShinyStyle(speciesId, effectiveTier);

  const chain =
    variant === 'icon'
      ? getPartyIconChain(sp.id, sp.slug, useShinyBase, activeTransform)
      : getBattleSpriteChain(sp.id, sp.slug, variant, useShinyBase, activeTransform);

  const allUrls = [chain.primary, ...chain.fallbacks];
  const [urlIndex, setUrlIndex] = useState(0);
  const [naturalScaleBoost, setNaturalScaleBoost] = useState(1);

  useEffect(() => {
    setUrlIndex(0);
    setNaturalScaleBoost(1);
  }, [speciesId, variant, useShinyBase, activeTransform?.type, activeTransform?.formName, activeTransform?.teraType]);

  const currentUrl = allUrls[Math.min(urlIndex, allUrls.length - 1)];

  const filters: string[] = [];
  if (shinyStyle && effectiveTier >= 2) {
    filters.push(shinyStyle.filter);
  } else if (shinyStyle && !form && !activeTransform) {
    filters.push(shinyStyle.filter);
  }
  if (form) {
    filters.push(`${form.spriteFilter} drop-shadow(0 0 8px ${form.auraColor})`);
  }
  if (activeTransform) {
    if (activeTransform.spriteFilter) {
      filters.push(activeTransform.spriteFilter);
    }
    filters.push(`drop-shadow(0 0 10px ${activeTransform.auraColor})`);
  }

  const isNativeGif = currentUrl.endsWith('.gif');
  const isSmoothAnimated =
    variant !== 'icon' && (currentUrl.includes('/ani') || currentUrl.includes('/other/showdown/'));
  const alignClass = variant === 'icon' ? 'object-contain' : 'object-contain object-bottom';

  // Normalized visual scale for battle sprites (HYP-159)
  const bst =
    sp.baseStats.hp +
    sp.baseStats.atk +
    sp.baseStats.def +
    sp.baseStats.spa +
    sp.baseStats.spd +
    sp.baseStats.spe;
  const speciesScale =
    variant === 'icon' ? 1 : getSpeciesVisualScale(bst, sp.isStarterEligible, Boolean(sp.evolution));
  const combinedScale =
    variant === 'icon' ? 1 : Math.min(1.22, Math.max(0.78, speciesScale * naturalScaleBoost));
  const shouldIdleBob = variant !== 'icon' && !isNativeGif && !reducedMotion;

  const imgStyle: React.CSSProperties = {};
  if (filters.length > 0) imgStyle.filter = filters.join(' ');
  if (variant !== 'icon' && Math.abs(combinedScale - 1) > 0.01) {
    imgStyle.transform = `scale(${combinedScale.toFixed(3)})`;
    imgStyle.transformOrigin = 'bottom center';
  }

  const imgEl = (
    <img
      src={currentUrl}
      alt={alt ?? (fusion ? fusion.fusedName : activeTransform ? activeTransform.formName : form ? `${form.name} ${sp.name}` : sp.name)}
      draggable={false}
      style={Object.keys(imgStyle).length > 0 ? imgStyle : undefined}
      onLoad={(e) => {
        if (variant === 'icon') return;
        const img = e.currentTarget;
        const maxDim = Math.max(img.naturalWidth || 0, img.naturalHeight || 0);
        if (maxDim > 0 && maxDim < 58) {
          // Small Gen 5 animated GIFs (e.g. 40-54px) get a modest boost so they aren't microscopic
          setNaturalScaleBoost(1.1);
        } else if (maxDim > 110) {
          // Oversized Showdown canvases get reigned in so they don't clip HUDs
          setNaturalScaleBoost(0.88);
        } else {
          setNaturalScaleBoost(1);
        }
      }}
      onError={() => {
        if (urlIndex < allUrls.length - 1) {
          setUrlIndex((idx) => idx + 1);
        }
      }}
      className={`${isSmoothAnimated ? '' : 'pixelated'} ${alignClass} ${shouldIdleBob ? 'sprite-idle-bob' : ''} select-none ${className}`}
    />
  );

  // Distinct composite visual representation for Fused Creatures (HYP-151)
  if (fusion && variant !== 'icon') {
    const secSp = getSpecies(fusion.secondarySpeciesId);
    const secChain = getPartyIconChain(secSp.id, secSp.slug, fusion.secondaryShiny);
    return (
      <div className="relative inline-flex items-end justify-center">
        {imgEl}
        <img
          src={secChain.primary}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="w-10 h-10 sm:w-12 sm:h-12 pixelated absolute -top-2 -right-2 drop-shadow-[0_0_8px_rgba(217,70,239,0.95)] opacity-90 pointer-events-none select-none"
        />
      </div>
    );
  }

  return imgEl;
};
