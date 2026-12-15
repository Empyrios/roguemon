import React, { useEffect, useState } from 'react';
import { ActiveTransformation, CustomFormId, ShinyTier } from '../types/pokemon';
import { getBattleSpriteChain, getCustomShinyStyle, getPartyIconChain } from '../data/sprites';
import { getSpecies } from '../data/species';
import { getCustomForm } from '../data/customForms';

interface SpriteImageProps {
  speciesId: number;
  variant?: 'front' | 'back' | 'icon';
  shiny?: boolean;
  shinyTier?: ShinyTier;
  customFormId?: CustomFormId;
  activeTransform?: ActiveTransformation;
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

  useEffect(() => {
    setUrlIndex(0);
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

  const isSmoothAnimated =
    variant !== 'icon' && (currentUrl.includes('/ani') || currentUrl.includes('/other/showdown/'));
  const alignClass = variant === 'icon' ? 'object-contain' : 'object-contain object-bottom';

  return (
    <img
      src={currentUrl}
      alt={alt ?? (activeTransform ? activeTransform.formName : form ? `${form.name} ${sp.name}` : sp.name)}
      draggable={false}
      style={filters.length > 0 ? { filter: filters.join(' ') } : undefined}
      onError={() => {
        if (urlIndex < allUrls.length - 1) {
          setUrlIndex((idx) => idx + 1);
        }
      }}
      className={`${isSmoothAnimated ? '' : 'pixelated'} ${alignClass} select-none ${className}`}
    />
  );
};
