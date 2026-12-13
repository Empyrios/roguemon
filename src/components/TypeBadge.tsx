import React from 'react';
import { PokemonType } from '../types/pokemon';
import { TYPE_COLORS } from '../data/typesChart';

interface TypeBadgeProps {
  type: PokemonType;
  size?: 'xs' | 'sm';
}

export const TypeBadge: React.FC<TypeBadgeProps> = ({ type, size = 'xs' }) => {
  const c = TYPE_COLORS[type];
  return (
    <span
      className={`inline-flex items-center justify-center font-pixel uppercase tracking-wider border rounded-sm ${c.bg} ${c.border} ${c.text} ${
        size === 'xs' ? 'px-1.5 py-0.5 text-[9px] leading-none' : 'px-2 py-0.5 text-[10px] leading-none'
      }`}
    >
      {type}
    </span>
  );
};
