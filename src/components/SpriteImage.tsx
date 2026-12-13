import React, { useEffect, useState } from 'react';
import { CustomFormId } from '../types/pokemon';
import { getBattleSpriteChain, getPartyIconChain } from '../data/sprites';
import { getSpecies } from '../data/species';
import { getCustomForm } from '../data/customForms';

interface SpriteImageProps {
  speciesId: number;
  variant?: 'front' | 'back' | 'icon';
  shiny?: boolean;
  customFormId?: CustomFormId;
  className?: string;
  alt?: string;
}

export const SpriteImage: React.FC<SpriteImageProps> = ({
  speciesId,
  variant = 'front',
  shiny = false,
  customFormId,
  className = 'w-24 h-24',
  alt,
}) => {
  const sp = getSpecies(speciesId);
  const form = getCustomForm(customFormId);
  const chain =
    variant === 'icon'
      ? getPartyIconChain(sp.id, sp.slug, shiny)
      : getBattleSpriteChain(sp.id, sp.slug, variant, shiny);

  const allUrls = [chain.primary, ...chain.fallbacks];
  const [urlIndex, setUrlIndex] = useState(0);

  useEffect(() => {
    setUrlIndex(0);
  }, [speciesId, variant, shiny]);

  const currentUrl = allUrls[Math.min(urlIndex, allUrls.length - 1)];

  const formStyle: React.CSSProperties | undefined = form
    ? {
        filter: `${form.spriteFilter} drop-shadow(0 0 8px ${form.auraColor})`,
      }
    : undefined;

  return (
    <img
      src={currentUrl}
      alt={alt ?? (form ? `${form.name} ${sp.name}` : sp.name)}
      draggable={false}
      style={formStyle}
      onError={() => {
        if (urlIndex < allUrls.length - 1) {
          setUrlIndex((idx) => idx + 1);
        }
      }}
      className={`pixelated object-contain select-none ${className}`}
    />
  );
};
