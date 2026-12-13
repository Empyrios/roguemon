import { useEffect } from 'react';

export interface KeyboardNavHandlers {
  enabled?: boolean;
  onUp?: () => void;
  onDown?: () => void;
  onLeft?: () => void;
  onRight?: () => void;
  onConfirm?: () => void;
  onBack?: () => void;
}

export function useKeyboardNav({
  enabled = true,
  onUp,
  onDown,
  onLeft,
  onRight,
  onConfirm,
  onBack,
}: KeyboardNavHandlers): void {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not hijack typing in input/textarea fields
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') {
        if (onUp) {
          e.preventDefault();
          onUp();
        }
      } else if (key === 'arrowdown' || key === 's') {
        if (onDown) {
          e.preventDefault();
          onDown();
        }
      } else if (key === 'arrowleft' || key === 'a') {
        if (onLeft) {
          e.preventDefault();
          onLeft();
        }
      } else if (key === 'arrowright' || key === 'd') {
        if (onRight) {
          e.preventDefault();
          onRight();
        }
      } else if (key === 'enter' || key === 'z' || key === ' ') {
        if (onConfirm) {
          e.preventDefault();
          onConfirm();
        }
      } else if (key === 'escape' || key === 'x' || key === 'backspace') {
        if (onBack) {
          e.preventDefault();
          onBack();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onUp, onDown, onLeft, onRight, onConfirm, onBack]);
}
