import { useEffect, useRef } from 'react';
import { useArt, useStore, type ArtSlot } from '../store';
import { haptic } from '../fx';

/**
 * Built-in character art (the crow, drawn in Canva). Files live in public/pet/.
 * Any expression the user uploads in Settings overrides the built-in one.
 */
export const DEFAULT_ART: Record<ArtSlot, string> = {
  normal: './pet/crow-normal.png',
  happy: './pet/crow-happy.png',
  hungry: './pet/crow-hungry.png',
  sleepy: './pet/crow-sleepy.png',
  eating: './pet/crow-eating.png',
};

/** Resolve the image for a mood: user upload → built-in for that mood. */
export function artFor(mood: ArtSlot, art: Partial<Record<ArtSlot, string>>): { src: string; custom: boolean } {
  const custom = art[mood] ?? (mood === 'eating' ? art.happy : undefined) ?? art.normal;
  if (custom) return { src: custom, custom: true };
  return { src: DEFAULT_ART[mood], custom: false };
}

/** How jelly-like the pet feels. Stiffness pulls it back, damping calms the wobble, amount scales the squish. */
export const BOUNCE = {
  soft: { k: 140, d: 15, amt: 0.7, label: '軟軟' },
  normal: { k: 230, d: 10, amt: 1, label: 'Q彈' },
  super: { k: 320, d: 5.5, amt: 1.35, label: '超彈' },
} as const;
export type Bounce = keyof typeof BOUNCE;

interface Props {
  mood: ArtSlot;
  size?: number;
  stageId?: number;
  accessory?: string | null;
  anim?: 'idle' | 'bounce' | 'eat' | 'none';
  onClick?: () => void;
  /** Hop around by itself now and then (home screen only). */
  lively?: boolean;
}

type S = { sx: number; sy: number; ty: number; rot: number; vsx: number; vsy: number; vty: number; vrot: number };

export default function Pet({ mood, size = 160, stageId = 0, accessory, anim = 'idle', onClick, lively = false }: Props) {
  const art = useArt();
  const bounce = useStore((s) => s.settings.bounce ?? 'normal');
  const { src } = artFor(mood, art);
  // babies are a bit smaller, grown-ups a bit bigger
  const scale = [0.86, 0.95, 1.05][stageId] ?? 1;

  const body = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const st = useRef<S>({ sx: 1, sy: 1, ty: 0, rot: 0, vsx: 0, vsy: 0, vty: 0, vrot: 0 });
  const target = useRef({ sx: 1, sy: 1, ty: 0, rot: 0 });
  const raf = useRef(0);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const cfg = BOUNCE[bounce] ?? BOUNCE.normal;
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;

  const paint = () => {
    const s = st.current;
    if (body.current) body.current.style.transform = `translateY(${s.ty}px) rotate(${s.rot}deg) scale(${s.sx}, ${s.sy})`;
    if (shadow.current) {
      const lift = Math.min(1, Math.max(0, -s.ty / (size * 0.5)));
      shadow.current.style.transform = `translateX(-50%) scale(${(1 - lift * 0.45) * s.sx}, ${1 - lift * 0.45})`;
      shadow.current.style.opacity = String(0.28 - lift * 0.14);
    }
  };

  const run = () => {
    if (raf.current) return;
    let last = performance.now();
    const step = (t: number) => {
      const dt = Math.min(0.032, (t - last) / 1000);
      last = t;
      const s = st.current;
      const g = target.current;
      const k: number = cfgRef.current.k;
      const d: number = cfgRef.current.d;
      const spring = (x: number, v: number, to: number, kk = k, dd = d) => {
        const a = -kk * (x - to) - dd * v;
        v += a * dt;
        return [x + v * dt, v];
      };
      [s.sx, s.vsx] = spring(s.sx, s.vsx, g.sx);
      [s.sy, s.vsy] = spring(s.sy, s.vsy, g.sy);
      [s.rot, s.vrot] = spring(s.rot, s.vrot, g.rot, k * 0.6, d);
      // vertical: gravity-like pull back to the ground
      [s.ty, s.vty] = spring(s.ty, s.vty, g.ty, k * 0.45, d * 0.9);
      if (s.ty > 0 && !drag.current) {
        // landing: squash on impact
        if (s.vty > 120) {
          s.vsx += s.vty * 0.004 * cfgRef.current.amt;
          s.vsy -= s.vty * 0.005 * cfgRef.current.amt;
        }
        s.ty = 0;
        s.vty = Math.min(0, s.vty);
      }
      paint();
      const still =
        Math.abs(s.sx - g.sx) + Math.abs(s.sy - g.sy) + Math.abs(s.ty - g.ty) + Math.abs(s.rot - g.rot) < 0.001 &&
        Math.abs(s.vsx) + Math.abs(s.vsy) + Math.abs(s.vty) + Math.abs(s.vrot) < 0.01;
      if (still && !drag.current) {
        raf.current = 0;
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  const kick = (vsx: number, vsy: number, vty = 0, vrot = 0) => {
    const a = cfgRef.current.amt;
    const s = st.current;
    s.vsx += vsx * a;
    s.vsy += vsy * a;
    s.vty += vty;
    s.vrot += vrot * a;
    run();
  };

  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // bounce when the parent asks for it (e.g. after logging)
  useEffect(() => {
    if (anim === 'bounce' && !reduced()) kick(-2.2, 2.8, -size * 4.2, (Math.random() - 0.5) * 60);
  }, [anim]); // eslint-disable-line react-hooks/exhaustive-deps

  // occasional happy hop on its own
  useEffect(() => {
    if (!lively || reduced()) return;
    let t: number;
    const next = () => {
      t = window.setTimeout(() => {
        if (!drag.current && document.visibilityState === 'visible') {
          const big = Math.random() < 0.35;
          kick(-1.2, 1.6, -size * (big ? 4.5 : 2.6), (Math.random() - 0.5) * (big ? 90 : 30));
        }
        next();
      }, 4500 + Math.random() * 5000);
    };
    next();
    return () => clearTimeout(t);
  }, [lively, size]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onDown = (e: React.PointerEvent) => {
    if (reduced()) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
    const a = cfgRef.current.amt;
    target.current = { sx: 1 + 0.16 * a, sy: 1 - 0.2 * a, ty: 0, rot: 0 };
    haptic(8);
    run();
  };
  const onMove = (e: React.PointerEvent) => {
    const dr = drag.current;
    if (!dr) return;
    const dx = e.clientX - dr.x;
    const dy = e.clientY - dr.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) dr.moved = true;
    if (!dr.moved) return;
    const a = cfgRef.current.amt;
    // pull up = stretch tall, push down = squash, sideways = lean
    const sy = Math.max(0.7, Math.min(1.45, 1 - (dy / size) * 0.9 * a));
    target.current = { sx: 1 / Math.sqrt(sy), sy, ty: Math.min(0, dy * 0.25), rot: Math.max(-22, Math.min(22, dx * 0.18 * a)) };
    run();
  };
  const onUp = () => {
    const dr = drag.current;
    drag.current = null;
    target.current = { sx: 1, sy: 1, ty: 0, rot: 0 };
    if (!dr) return onClick?.();
    // let go: boing!
    kick(-3, 3.6, dr.moved ? -size * 3 : -size * 1.4);
    onClick?.();
  };

  return (
    <div
      className={`pet anim-${anim}`}
      style={{ width: size, height: size }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      role="button"
      aria-label="小動物"
    >
      <div className="pet-shadow" ref={shadow} />
      <div className="pet-body" ref={body}>
        <img
          src={src}
          alt=""
          draggable={false}
          style={{ transform: `scale(${scale})` }}
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.src.endsWith(DEFAULT_ART.normal.slice(1))) img.src = DEFAULT_ART.normal;
          }}
        />
        {accessory && <span className="pet-acc" style={{ fontSize: size * 0.24 }}>{accessory}</span>}
        {stageId >= 2 && !accessory && <span className="pet-acc" style={{ fontSize: size * 0.2 }}>👑</span>}
      </div>
    </div>
  );
}
