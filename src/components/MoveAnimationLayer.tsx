import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getEffectiveMoveAnimMs, getMoveAnimation, MoveAnimationDef } from '../data/moveAnimations';

export interface ActiveMoveAnim {
  key: number;
  moveId: string;
  side: 'player' | 'enemy'; // attacker side
}

export interface ActiveSecondaryFx {
  key: number;
  kind: 'stat_up' | 'stat_down' | 'heal' | 'shield_break' | 'status' | 'recoil';
  side: 'player' | 'enemy';
  color?: string;
  label?: string;
}

interface MoveAnimationLayerProps {
  active: ActiveMoveAnim | null;
  secondaryFx?: ActiveSecondaryFx | null;
  reducedMotion?: boolean;
  screenFlash?: boolean;
  speedMultiplier?: number; // 1, 2, 3, or 4
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'square' | 'diamond' | 'shard';
  gravity?: number;
  drag?: number;
  rot?: number;
  vRot?: number;
}

// Deterministic pseudo-random helper so each move key looks crisp & consistent
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawTaperedArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  startAng: number,
  endAng: number,
  maxWidth: number,
  color: string,
  coreColor: string
) {
  const steps = 18;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const a0 = startAng + (endAng - startAng) * t0;
    const a1 = startAng + (endAng - startAng) * t1;
    const w = Math.sin(t0 * Math.PI) * maxWidth;
    if (w <= 0.4) continue;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = Math.max(1, w * 0.42);
    ctx.stroke();
  }
}

function drawImpactStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  points: number,
  rot: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.24;
    const ang = (i * Math.PI) / points;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawJaggedBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  jitter: number,
  segments: number,
  rng: () => number,
  primary: string,
  secondary: string,
  width: number
) {
  const pts: Array<{ x: number; y: number }> = [{ x: x1, y: y1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const offset = (rng() - 0.5) * 2 * jitter;
    pts.push({
      x: x1 + dx * t + nx * offset,
      y: y1 + dy * t + ny * offset,
    });
  }
  pts.push({ x: x2, y: y2 });

  // Outer glow
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.strokeStyle = primary;
  ctx.lineWidth = width * 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // White-hot core
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, width * 0.85);
  ctx.stroke();

  // Secondary branch fork
  const forkIdx = Math.floor(pts.length * 0.45);
  const forkStart = pts[forkIdx];
  if (forkStart) {
    ctx.beginPath();
    ctx.moveTo(forkStart.x, forkStart.y);
    ctx.lineTo(forkStart.x + (rng() - 0.5) * jitter * 2.4, forkStart.y + dy * 0.22);
    ctx.lineTo(forkStart.x + (rng() - 0.5) * jitter * 3.2, forkStart.y + dy * 0.42);
    ctx.strokeStyle = secondary;
    ctx.lineWidth = Math.max(1.2, width * 0.7);
    ctx.stroke();
  }
}

export const MoveAnimationLayer: React.FC<MoveAnimationLayerProps> = ({
  active,
  secondaryFx = null,
  reducedMotion = false,
  screenFlash = true,
  speedMultiplier = 1,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !active || reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const def: MoveAnimationDef = getMoveAnimation(active.moveId);
    const effectiveSpeed: 1 | 2 | 3 | 4 =
      speedMultiplier === 4 ? 4 : speedMultiplier === 3 ? 3 : speedMultiplier === 2 ? 2 : 1;
    const totalMs = getEffectiveMoveAnimMs(active.moveId, effectiveSpeed, reducedMotion, false);
    const rng = mulberry(active.key * 9973);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: Particle[] = [];
    let impactSpawned = false;
    let raf = 0;
    const startTime = performance.now();

    const isSelfStyle =
      def.style === 'sword_dance' || def.style === 'heal_pulse' || def.style === 'protect_shield';

    const spawnBurst = (
      cx: number,
      cy: number,
      count: number,
      speedMin: number,
      speedMax: number,
      shape: Particle['shape'],
      gravity = 0
    ) => {
      for (let i = 0; i < count; i++) {
        const ang = rng() * Math.PI * 2;
        const spd = speedMin + rng() * (speedMax - speedMin);
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 2.5 + rng() * 5,
          color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? def.primaryColor : def.secondaryColor,
          alpha: 1,
          life: 0,
          maxLife: 0.28 + rng() * 0.32,
          shape,
          gravity,
          drag: 0.94,
          rot: rng() * Math.PI * 2,
          vRot: (rng() - 0.5) * 10,
        });
      }
    };

    const renderFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / Math.max(120, totalMs));
      const dt = 0.016;

      ctx.clearRect(0, 0, W, H);

      const fromPlayer = active.side === 'player';
      const sx = W * (fromPlayer ? 0.24 : 0.76);
      const sy = H * (fromPlayer ? 0.68 : 0.34);
      const tx = W * (fromPlayer ? 0.76 : 0.24);
      const ty = H * (fromPlayer ? 0.34 : 0.68);
      const dx = tx - sx;
      const dy = ty - sy;
      const dist = Math.hypot(dx, dy) || 1;
      const ang = Math.atan2(dy, dx);

      // === BEAT 1: ANTICIPATION CHARGE (p: 0..0.24) ===
      if (p < 0.26) {
        const cp = p / 0.26;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const chargeR = (1 - cp * 0.7) * 42;
        ctx.beginPath();
        ctx.arc(sx, sy, chargeR, 0, Math.PI * 2);
        ctx.strokeStyle = def.secondaryColor;
        ctx.globalAlpha = Math.sin(cp * Math.PI) * 0.8;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Gathering energy motes pulling inward
        for (let i = 0; i < 6; i++) {
          const ma = (i / 6) * Math.PI * 2 + cp * 3;
          const mr = (1 - cp) * 46;
          ctx.fillStyle = i % 2 === 0 ? def.primaryColor : '#ffffff';
          ctx.fillRect(sx + Math.cos(ma) * mr - 2, sy + Math.sin(ma) * mr - 2, 4, 4);
        }
        ctx.restore();
      }

      // === OPTIONAL IMPACT FLASH (Strictly gated by screenFlash) ===
      if (def.flash && screenFlash && p >= 0.48 && p <= 0.66) {
        const fp = Math.sin(((p - 0.48) / 0.18) * Math.PI);
        ctx.save();
        ctx.fillStyle = def.secondaryColor;
        ctx.globalAlpha = fp * 0.24;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // === BEAT 2 & 3: STYLE-SPECIFIC 60FPS GAME VFX ===
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // A. FLAME STREAM / ENERGY BEAM / ICE BEAM
      if (def.style === 'flame_stream' || def.style === 'energy_beam' || def.style === 'ice_beam') {
        const tp = Math.max(0, Math.min(1, (p - 0.14) / 0.62));
        const reach = Math.min(1, tp * 1.45);
        const fade = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
        const ex = sx + dx * reach;
        const ey = sy + dy * reach;

        ctx.globalAlpha = Math.max(0, fade);
        const beamW = def.style === 'energy_beam' ? 22 : 15;
        const pulse = 1 + Math.sin(p * 42) * 0.18;

        // Outer elemental sheath
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = def.primaryColor;
        ctx.lineWidth = beamW * pulse;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Mid aura
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = def.secondaryColor;
        ctx.lineWidth = beamW * 0.55 * pulse;
        ctx.stroke();

        // White-hot core
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = beamW * 0.24;
        ctx.stroke();

        // Continuous traveling particles along beam
        if (tp > 0 && tp < 0.95) {
          const bt = rng();
          particles.push({
            x: sx + dx * bt * reach + (rng() - 0.5) * 16,
            y: sy + dy * bt * reach + (rng() - 0.5) * 16,
            vx: Math.cos(ang) * 90 + (rng() - 0.5) * 45,
            vy: Math.sin(ang) * 90 - (def.style === 'flame_stream' ? 55 : 0) + (rng() - 0.5) * 45,
            size: 3 + rng() * 4,
            color: rng() > 0.4 ? def.primaryColor : def.secondaryColor,
            alpha: 0.95,
            life: 0,
            maxLife: 0.22 + rng() * 0.18,
            shape: def.style === 'ice_beam' ? 'diamond' : 'square',
          });
        }
      }

      // B. LIGHTNING BOLT (Procedural jagged multi-fork bolts from sky)
      if (def.style === 'lightning_bolt' && p >= 0.15 && p <= 0.85) {
        const lp = (p - 0.15) / 0.7;
        const flicker = Math.sin(lp * Math.PI) * (0.65 + 0.35 * Math.sin(p * 65));
        ctx.globalAlpha = Math.max(0, flicker);
        // Re-seed slightly per frame for crackling electricity
        const frameRng = mulberry(active.key + Math.floor(p * 24));
        drawJaggedBolt(ctx, tx - 14, 0, tx, ty, 24, 9, frameRng, def.primaryColor, def.secondaryColor, 4.5);
        drawJaggedBolt(ctx, tx + 18, 0, tx + 4, ty - 6, 18, 8, frameRng, def.secondaryColor, '#ffffff', 2.8);
      }

      // C. CLAW SLASH / BLADE CROSS (Crisp tapered anime crescent slashes)
      if (def.style === 'claw_slash' || def.style === 'blade_cross') {
        const sp = Math.max(0, Math.min(1, (p - 0.18) / 0.55));
        if (sp > 0) {
          ctx.globalAlpha = p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1;
          if (def.style === 'claw_slash') {
            for (let i = 0; i < 3; i++) {
              const offset = (i - 1) * 14;
              const localP = Math.max(0, Math.min(1, sp * 1.4 - i * 0.15));
              if (localP <= 0) continue;
              const startA = -Math.PI * 0.75;
              const endA = startA + localP * Math.PI * 0.95;
              drawTaperedArc(
                ctx,
                tx + offset * 0.7,
                ty + offset * 0.4,
                46,
                startA,
                endA,
                8,
                def.primaryColor,
                '#ffffff'
              );
            }
          } else {
            // Blade Cross X-cleave
            const l1 = Math.min(1, sp * 1.5);
            const l2 = Math.max(0, Math.min(1, (sp - 0.22) * 1.6));
            const r = 56;
            const drawSlashLine = (x1: number, y1: number, x2: number, y2: number, prog: number, col: string) => {
              if (prog <= 0) return;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x1 + (x2 - x1) * prog, y1 + (y2 - y1) * prog);
              ctx.strokeStyle = col;
              ctx.lineWidth = 10 * Math.sin(prog * Math.PI * 0.85 + 0.2);
              ctx.lineCap = 'round';
              ctx.stroke();

              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x1 + (x2 - x1) * prog, y1 + (y2 - y1) * prog);
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 3.5;
              ctx.stroke();
            };
            drawSlashLine(tx - r, ty - r, tx + r, ty + r, l1, def.primaryColor);
            drawSlashLine(tx + r, ty - r, tx - r, ty + r, l2, def.secondaryColor);
          }
        }
      }

      // D. IMPACT RUSH / FIRE BURST / DARK ORB / TOXIC SPLASH
      if (
        def.style === 'impact_rush' ||
        def.style === 'fire_burst' ||
        def.style === 'dark_orb' ||
        def.style === 'toxic_splash'
      ) {
        const tp = Math.max(0, Math.min(1, (p - 0.14) / 0.44));
        const px = sx + dx * tp;
        const py = sy + dy * tp;
        if (tp > 0 && tp < 1) {
          // Speed lines + glowing projectile core
          ctx.globalAlpha = 0.95;
          const orbR = def.style === 'dark_orb' ? 20 : 16;
          const grad = ctx.createRadialGradient(px, py, 2, px, py, orbR * 1.8);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.35, def.secondaryColor);
          grad.addColorStop(0.7, def.primaryColor);
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, orbR * 1.8, 0, Math.PI * 2);
          ctx.fill();

          // Motion trail wake
          particles.push({
            x: px + (rng() - 0.5) * 10,
            y: py + (rng() - 0.5) * 10,
            vx: -Math.cos(ang) * 55 + (rng() - 0.5) * 35,
            vy: -Math.sin(ang) * 55 + (rng() - 0.5) * 35,
            size: 3 + rng() * 4,
            color: rng() > 0.45 ? def.primaryColor : def.secondaryColor,
            alpha: 0.9,
            life: 0,
            maxLife: 0.22,
            shape: def.style === 'toxic_splash' ? 'circle' : 'diamond',
          });
        }
      }

      // E. SWORD DANCE (3D Orbiting Luminous Pixel Blades)
      if (def.style === 'sword_dance') {
        const sp = Math.min(1, p / 0.92);
        const fade = p > 0.75 ? 1 - (p - 0.75) / 0.25 : Math.min(1, p * 4);
        ctx.globalAlpha = Math.max(0, fade);
        for (let i = 0; i < 4; i++) {
          const orbitAng = (i / 4) * Math.PI * 2 + sp * Math.PI * 3.5;
          const rx = Math.cos(orbitAng) * 52;
          const ry = Math.sin(orbitAng) * 18 - sp * 14;
          const bx = sx + rx;
          const by = sy + ry;
          const depthScale = 0.8 + 0.35 * Math.sin(orbitAng);
          ctx.save();
          ctx.translate(bx, by);
          ctx.scale(depthScale, depthScale);
          // Crisp pixel-art sword silhouette
          ctx.fillStyle = def.primaryColor;
          ctx.fillRect(-2, -16, 4, 22);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-1, -15, 2, 18);
          ctx.fillStyle = def.secondaryColor;
          ctx.fillRect(-6, 4, 12, 3);
          ctx.restore();
        }
      }

      // F. HEAL PULSE (Rising emerald pillar & vitality diamonds)
      if (def.style === 'heal_pulse') {
        const fade = Math.sin(p * Math.PI);
        ctx.globalAlpha = fade * 0.45;
        const grad = ctx.createLinearGradient(sx, sy + 20, sx, sy - 70);
        grad.addColorStop(0, def.primaryColor);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(sx - 34, sy - 70, 68, 90);
        if (rng() < 0.55) {
          particles.push({
            x: sx + (rng() - 0.5) * 56,
            y: sy + 18,
            vx: (rng() - 0.5) * 12,
            vy: -75 - rng() * 45,
            size: 3.5 + rng() * 3.5,
            color: rng() > 0.4 ? def.primaryColor : def.secondaryColor,
            alpha: 1,
            life: 0,
            maxLife: 0.45,
            shape: 'diamond',
          });
        }
      }

      // G. PROTECT SHIELD (Hexagonal forcefield dome)
      if (def.style === 'protect_shield') {
        const fade = Math.sin(p * Math.PI);
        const r = 48 * (0.75 + 0.25 * Math.min(1, p * 3));
        ctx.globalAlpha = fade * 0.85;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
          const hx = sx + Math.cos(a) * r;
          const hy = sy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.fillStyle = `${def.primaryColor}33`;
        ctx.fill();
        ctx.strokeStyle = def.secondaryColor;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // H. TIDAL WAVE / WIND GUST / DEBUFF WAVE / PSYCHIC RINGS
      if (
        def.style === 'tidal_wave' ||
        def.style === 'wind_gust' ||
        def.style === 'debuff_wave' ||
        def.style === 'psychic_rings'
      ) {
        for (let i = 0; i < 4; i++) {
          const rp = Math.max(0, Math.min(1, (p - i * 0.08) / 0.68));
          if (rp <= 0 || rp >= 1) continue;
          const rx = sx + dx * rp;
          const ry = sy + dy * rp;
          const r = 14 + rp * 44;
          ctx.globalAlpha = (1 - rp) * 0.9;
          ctx.beginPath();
          ctx.ellipse(rx, ry, r, r * 0.72, ang, 0, Math.PI * 2);
          ctx.strokeStyle = i % 2 === 0 ? def.primaryColor : def.secondaryColor;
          ctx.lineWidth = 4 - rp * 2;
          ctx.stroke();
        }
      }

      // I. METEOR STORM / ROCK BARRAGE (Diagonal falling meteors / boulders)
      if (def.style === 'meteor_storm' || def.style === 'rock_barrage') {
        ctx.globalCompositeOperation = def.style === 'rock_barrage' ? 'source-over' : 'lighter';
        for (let i = 0; i < 4; i++) {
          const mp = Math.max(0, Math.min(1, (p - i * 0.1) / 0.55));
          if (mp <= 0 || mp >= 1) continue;
          const mx0 = tx - 85 + i * 38;
          const my0 = -20;
          const mx1 = tx + (i - 1.5) * 20;
          const my1 = ty + (i % 2) * 10;
          const mx = mx0 + (mx1 - mx0) * mp;
          const my = my0 + (my1 - my0) * mp;

          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.moveTo(mx0 + (mx1 - mx0) * Math.max(0, mp - 0.25), my0 + (my1 - my0) * Math.max(0, mp - 0.25));
          ctx.lineTo(mx, my);
          ctx.strokeStyle = def.primaryColor;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.fillStyle = def.secondaryColor;
          ctx.beginPath();
          ctx.arc(mx, my, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // J. DRAGON SURGE (Twin intertwined serpent helices)
      if (def.style === 'dragon_surge') {
        const tp = Math.max(0, Math.min(1, (p - 0.12) / 0.65));
        const steps = 28;
        const maxStep = Math.floor(tp * steps);
        ctx.globalAlpha = p > 0.78 ? 1 - (p - 0.78) / 0.22 : 0.95;
        for (let strand = -1; strand <= 1; strand += 2) {
          ctx.beginPath();
          for (let i = 0; i <= maxStep; i++) {
            const t = i / steps;
            const wave = Math.sin(t * Math.PI * 5 + p * 12) * 18 * strand;
            const px = sx + dx * t + (-dy / dist) * wave;
            const py = sy + dy * t + (dx / dist) * wave;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = strand > 0 ? def.primaryColor : def.secondaryColor;
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }

      // K. FROST NOVA / QUAKE FISSURE / VENOM FANG
      if (def.style === 'frost_nova') {
        const fp = Math.max(0, Math.min(1, (p - 0.18) / 0.68));
        if (fp > 0) {
          ctx.globalAlpha = 1 - fp * 0.85;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + fp * 0.35;
            const len = fp * 62;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(tx + Math.cos(a) * len, ty + Math.sin(a) * len);
            ctx.strokeStyle = i % 2 === 0 ? def.primaryColor : '#ffffff';
            ctx.lineWidth = 4 * (1 - fp * 0.5);
            ctx.stroke();
          }
        }
      }

      if (def.style === 'quake_fissure') {
        const qp = Math.max(0, Math.min(1, (p - 0.14) / 0.65));
        ctx.globalAlpha = p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1;
        const pts = [
          [W * 0.08, H * 0.76],
          [W * 0.26, H * 0.69],
          [W * 0.46, H * 0.78],
          [W * 0.64, H * 0.68],
          [W * 0.84, H * 0.75],
        ];
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        const segs = Math.max(1, Math.floor(qp * (pts.length - 1)));
        for (let i = 1; i <= segs; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.strokeStyle = def.primaryColor;
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = def.secondaryColor;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      if (def.style === 'venom_fang') {
        const vp = Math.max(0, Math.min(1, (p - 0.18) / 0.55));
        if (vp > 0) {
          const clamp = Math.sin(vp * Math.PI);
          const gap = 36 * (1 - clamp * 0.88);
          ctx.globalAlpha = clamp;
          for (let i = -1; i <= 1; i += 2) {
            // Top fangs
            ctx.beginPath();
            ctx.moveTo(tx + i * 16 - 8, ty - gap - 22);
            ctx.lineTo(tx + i * 16 + 8, ty - gap - 22);
            ctx.lineTo(tx + i * 16, ty - gap + 4);
            ctx.closePath();
            ctx.fillStyle = def.secondaryColor;
            ctx.fill();
            // Bottom fangs
            ctx.beginPath();
            ctx.moveTo(tx + i * 16 - 8, ty + gap + 22);
            ctx.lineTo(tx + i * 16 + 8, ty + gap + 22);
            ctx.lineTo(tx + i * 16, ty + gap - 4);
            ctx.closePath();
            ctx.fillStyle = def.primaryColor;
            ctx.fill();
          }
        }
      }

      // === BEAT 4: IMPACT BURST, SHOCKWAVE RING & ANIME IMPACT STAR ===
      if (!isSelfStyle && p >= 0.5) {
        const ip = (p - 0.5) / 0.5;
        if (!impactSpawned) {
          impactSpawned = true;
          spawnBurst(
            tx,
            ty,
            def.shake ? 22 : 14,
            95,
            260,
            def.style === 'rock_barrage' ? 'shard' : 'diamond',
            def.style === 'rock_barrage' ? 280 : 0
          );
        }

        // Expanding ground shockwave ring
        ctx.globalAlpha = Math.max(0, (1 - ip) * 0.9);
        ctx.beginPath();
        ctx.ellipse(tx, ty, 14 + ip * 66, (14 + ip * 66) * 0.62, 0, 0, Math.PI * 2);
        ctx.strokeStyle = def.secondaryColor;
        ctx.lineWidth = Math.max(1, 5 * (1 - ip));
        ctx.stroke();

        // Crisp impact star flash
        if (ip < 0.45) {
          drawImpactStar(ctx, tx, ty, (1 - ip / 0.45) * 38, 6, ip * 1.4, '#ffffff', 1 - ip / 0.45);
        }
      }

      // === UPDATE & DRAW ALL ACTIVE PARTICLES ===
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.vx *= pt.drag ?? 0.96;
        pt.vy *= pt.drag ?? 0.96;
        pt.vy += (pt.gravity ?? 0) * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.rot = (pt.rot ?? 0) + (pt.vRot ?? 0) * dt;

        const lifePct = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot ?? 0);
        ctx.globalAlpha = pt.alpha * lifePct;
        ctx.fillStyle = pt.color;

        if (pt.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, pt.size * lifePct, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.shape === 'diamond') {
          const s = pt.size * (0.5 + 0.5 * lifePct);
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s, 0);
          ctx.lineTo(0, s);
          ctx.lineTo(-s, 0);
          ctx.closePath();
          ctx.fill();
        } else if (pt.shape === 'shard') {
          const s = pt.size;
          ctx.beginPath();
          ctx.moveTo(-s, -s * 0.5);
          ctx.lineTo(s, 0);
          ctx.lineTo(-s * 0.3, s);
          ctx.closePath();
          ctx.fill();
        } else {
          const s = pt.size * (0.6 + 0.4 * lifePct);
          ctx.fillRect(-s / 2, -s / 2, s, s);
        }
        ctx.restore();
      }

      ctx.restore();

      if (p < 1 || particles.length > 0) {
        raf = requestAnimationFrame(renderFrame);
      }
    };

    raf = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(raf);
  }, [active, reducedMotion, screenFlash, speedMultiplier]);

  if (!active && !secondaryFx) return null;

  const renderSecondaryFx = () => {
    if (!secondaryFx) return null;
    const fxX = secondaryFx.side === 'player' ? 24 : 76;
    const fxY = secondaryFx.side === 'player' ? 68 : 34;

    if (reducedMotion) {
      return (
        <div
          key={`sec-rm-${secondaryFx.key}`}
          className="absolute w-16 h-16 -ml-8 -mt-8 rounded-full border-2 opacity-80"
          style={{
            left: `${fxX}%`,
            top: `${fxY}%`,
            borderColor: secondaryFx.color ?? '#38bdf8',
            backgroundColor: `${secondaryFx.color ?? '#38bdf8'}22`,
          }}
        />
      );
    }

    if (secondaryFx.kind === 'stat_up' || secondaryFx.kind === 'stat_down') {
      const up = secondaryFx.kind === 'stat_up';
      const col = secondaryFx.color ?? (up ? '#38bdf8' : '#fb923c');
      return (
        <div key={`sec-stat-${secondaryFx.key}`} className="absolute inset-0 pointer-events-none">
          {[0, 1, 2, 3].map((i) => (
            <motion.span
              key={i}
              initial={{
                left: `${fxX + (i - 1.5) * 4.5}%`,
                top: `${fxY + (up ? 10 : -10)}%`,
                opacity: 0,
              }}
              animate={{
                top: `${fxY + (up ? -14 : 14)}%`,
                opacity: [0, 1, 0],
              }}
              transition={{ duration: 0.48, delay: i * 0.05 }}
              className="absolute font-pixel text-xs font-bold drop-shadow"
              style={{ color: col }}
            >
              {up ? '▲' : '▼'}
            </motion.span>
          ))}
        </div>
      );
    }

    if (secondaryFx.kind === 'heal') {
      return (
        <div key={`sec-heal-${secondaryFx.key}`} className="absolute inset-0 pointer-events-none">
          <motion.div
            initial={{ left: `${fxX}%`, top: `${fxY}%`, scale: 0.5, opacity: 0 }}
            animate={{ scale: [0.6, 1.35], opacity: [0, 0.75, 0] }}
            transition={{ duration: 0.5 }}
            className="absolute w-24 h-24 -ml-12 -mt-12 rounded-full border-2 border-emerald-300 bg-emerald-400/15"
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <motion.span
              key={i}
              initial={{ left: `${fxX + (i - 2) * 4}%`, top: `${fxY + 8}%`, opacity: 0 }}
              animate={{ top: `${fxY - 16}%`, opacity: [0, 1, 0] }}
              transition={{ duration: 0.52, delay: i * 0.04 }}
              className="absolute font-pixel text-xs text-emerald-300 drop-shadow"
            >
              ✚
            </motion.span>
          ))}
        </div>
      );
    }

    if (secondaryFx.kind === 'shield_break') {
      return (
        <div key={`sec-shd-${secondaryFx.key}`} className="absolute inset-0 pointer-events-none">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ang = (i / 8) * Math.PI * 2;
            return (
              <motion.div
                key={i}
                initial={{ left: `${fxX}%`, top: `${fxY}%`, x: 0, y: 0, opacity: 1, rotate: 0 }}
                animate={{
                  x: Math.cos(ang) * 52,
                  y: Math.sin(ang) * 44,
                  opacity: [1, 1, 0],
                  rotate: i % 2 === 0 ? 140 : -140,
                }}
                transition={{ duration: 0.55 }}
                className="absolute w-3.5 h-3.5 -ml-1.5 -mt-1.5 bg-rose-400 border border-amber-200"
                style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }}
              />
            );
          })}
        </div>
      );
    }

    if (secondaryFx.kind === 'status' || secondaryFx.kind === 'recoil') {
      const col = secondaryFx.color ?? (secondaryFx.kind === 'recoil' ? '#f43f5e' : '#e879f9');
      return (
        <motion.div
          key={`sec-st-${secondaryFx.key}`}
          initial={{ left: `${fxX}%`, top: `${fxY}%`, scale: 0.4, opacity: 0.9 }}
          animate={{ scale: [0.5, 1.5], opacity: [0.9, 0] }}
          transition={{ duration: 0.45 }}
          className="absolute w-20 h-20 -ml-10 -mt-10 rounded-full border-4 border-dashed"
          style={{ borderColor: col }}
        />
      );
    }

    return null;
  };

  // Reduced-motion fallback ring
  if (active && reducedMotion) {
    const def = getMoveAnimation(active.moveId);
    const fromPlayer = active.side === 'player';
    const isSelfStyle =
      def.style === 'sword_dance' || def.style === 'heal_pulse' || def.style === 'protect_shield';
    const cx = isSelfStyle ? (fromPlayer ? 24 : 76) : (fromPlayer ? 76 : 24);
    const cy = isSelfStyle ? (fromPlayer ? 68 : 34) : (fromPlayer ? 34 : 68);
    return (
      <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden" aria-hidden="true">
        <div
          className="absolute w-20 h-20 -ml-10 -mt-10 rounded-full border-4 opacity-85"
          style={{
            left: `${cx}%`,
            top: `${cy}%`,
            borderColor: def.primaryColor,
            backgroundColor: `${def.secondaryColor}26`,
          }}
        />
        {renderSecondaryFx()}
      </div>
    );
  }

  return (
    <AnimatePresence>
      <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden" aria-hidden="true">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        {renderSecondaryFx()}
      </div>
    </AnimatePresence>
  );
};
