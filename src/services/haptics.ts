// Optional light haptics for Android touch devices via navigator.vibrate

let hapticsEnabled = true;

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled;
}

function vibrate(pattern: number | number[]): void {
  if (!hapticsEnabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore if blocked
    }
  }
}

export const haptics = {
  tap: () => vibrate(10),
  hit: () => vibrate(22),
  superEffective: () => vibrate([28, 35, 45]),
  ballShake: () => vibrate(18),
  caught: () => vibrate([25, 40, 25, 40, 60]),
  levelUp: () => vibrate([20, 30, 40]),
};
