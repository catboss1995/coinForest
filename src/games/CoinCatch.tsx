import { useEffect, useRef, useState } from 'react';
import { getArt } from '../store';
import { squirrelSvg, svgDataUrl } from '../components/Pet';

interface Drop {
  x: number;
  y: number;
  vy: number;
  kind: 'acorn' | 'gold' | 'bill';
}

const DURATION = 40;

/** Catch falling acorns with your pet; avoid bills. */
export default function CoinCatch({ onEnd }: { onEnd: (score: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState({ score: 0, lives: 3, time: DURATION });
  const [over, setOver] = useState(false);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    const W = c.clientWidth,
      H = c.clientHeight;
    c.width = W * dpr;
    c.height = H * dpr;
    ctx.scale(dpr, dpr);

    const img = new Image();
    img.src = getArt().normal ?? svgDataUrl(squirrelSvg('happy'));
    const P = Math.min(84, W * 0.22);
    let px = W / 2;
    let target = W / 2;
    let drops: Drop[] = [];
    let score = 0,
      lives = 3,
      t0 = performance.now(),
      last = t0,
      spawn = 0,
      raf = 0,
      done = false,
      flash = 0;

    const move = (clientX: number) => {
      const r = c.getBoundingClientRect();
      target = Math.max(P / 2, Math.min(W - P / 2, clientX - r.left));
    };
    const onPointer = (e: PointerEvent) => move(e.clientX);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') target = Math.max(P / 2, target - 40);
      if (e.key === 'ArrowRight') target = Math.min(W - P / 2, target + 40);
    };
    c.addEventListener('pointerdown', onPointer);
    c.addEventListener('pointermove', onPointer);
    window.addEventListener('keydown', onKey);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const elapsed = (now - t0) / 1000;
      const left = Math.max(0, DURATION - elapsed);
      const speedUp = 1 + elapsed / 25;

      spawn -= dt;
      if (spawn <= 0) {
        spawn = 0.55 / speedUp;
        const r = Math.random();
        drops.push({ x: 20 + Math.random() * (W - 40), y: -20, vy: (140 + Math.random() * 80) * speedUp, kind: r < 0.08 ? 'gold' : r < 0.3 ? 'bill' : 'acorn' });
      }
      px += (target - px) * Math.min(1, dt * 14);

      const catchY = H - P * 0.75;
      drops = drops.filter((d) => {
        d.y += d.vy * dt;
        if (d.y > catchY - 10 && d.y < catchY + 24 && Math.abs(d.x - px) < P * 0.55) {
          if (d.kind === 'bill') {
            lives--;
            flash = 0.3;
            navigator.vibrate?.(80);
          } else score += d.kind === 'gold' ? 5 : 1;
          return false;
        }
        return d.y < H + 30;
      });

      // background
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#cfeccf');
      g.addColorStop(1, '#9fd39a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#7cbf6f';
      ctx.fillRect(0, H - 18, W, 18);
      if (flash > 0) {
        flash -= dt;
        ctx.fillStyle = 'rgba(224,93,93,.25)';
        ctx.fillRect(0, 0, W, H);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const d of drops) {
        ctx.font = `${d.kind === 'gold' ? 34 : 30}px sans-serif`;
        ctx.fillText(d.kind === 'acorn' ? '🌰' : d.kind === 'gold' ? '🌟' : '🧾', d.x, d.y);
      }
      if (img.complete) ctx.drawImage(img, px - P / 2, H - P - 10, P, P);

      setHud({ score, lives, time: Math.ceil(left) });
      if ((left <= 0 || lives <= 0) && !done) {
        done = true;
        setOver(true);
        setTimeout(() => onEnd(score), 900);
        return;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      c.removeEventListener('pointerdown', onPointer);
      c.removeEventListener('pointermove', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onEnd]);

  return (
    <div className="game">
      <div className="hud">
        <span>🌰 {hud.score}</span>
        <span>{'❤️'.repeat(Math.max(0, hud.lives))}{'🤍'.repeat(3 - Math.max(0, hud.lives))}</span>
        <span>⏱ {hud.time}</span>
      </div>
      <canvas ref={canvas} className="game-canvas" />
      <p className="muted center">左右滑動接住橡果 🌰、金星 🌟 算 5 分，躲開帳單 🧾！</p>
      {over && <div className="game-over">結束！{hud.score} 分</div>}
    </div>
  );
}
