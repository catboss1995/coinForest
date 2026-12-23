/** Little bursts of joy: floating text, emoji particles, confetti and haptics. No dependencies. */

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function haptic(ms: number | number[] = 12) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}

type Point = { x: number; y: number };

export function centerOf(el: Element | null | undefined): Point {
  if (!el) return { x: innerWidth / 2, y: innerHeight / 2 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function layer() {
  let l = document.getElementById('fx-layer');
  if (!l) {
    l = document.createElement('div');
    l.id = 'fx-layer';
    document.body.appendChild(l);
  }
  return l;
}

function spawn(text: string, p: Point, size = 22) {
  const el = document.createElement('span');
  el.className = 'fx-p';
  el.textContent = text;
  el.style.left = `${p.x}px`;
  el.style.top = `${p.y}px`;
  el.style.fontSize = `${size}px`;
  layer().appendChild(el);
  return el;
}

/** Text that floats up and fades, e.g. "+18 🪙". */
export function floatText(from: Point | Element | null, text: string) {
  const p = from instanceof Element || from === null ? centerOf(from) : from;
  const el = spawn(text, p, 18);
  el.classList.add('fx-text');
  if (reduced()) return setTimeout(() => el.remove(), 900);
  el.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
      { transform: 'translate(-50%, -110%) scale(1.15)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, -260%) scale(1)', opacity: 0 },
    ],
    { duration: 1100, easing: 'cubic-bezier(.2,.8,.2,1)' },
  ).onfinish = () => el.remove();
}

/** Emoji particles flying out of a point. */
export function burst(from: Point | Element | null, emojis: string[], count = 8, spread = 90) {
  if (reduced()) return;
  const p = from instanceof Element || from === null ? centerOf(from) : from;
  for (let i = 0; i < count; i++) {
    const el = spawn(emojis[i % emojis.length], p, 16 + Math.random() * 12);
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const d = spread * (0.6 + Math.random() * 0.6);
    const dx = Math.cos(a) * d;
    const dy = Math.sin(a) * d - 30;
    el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.3) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${Math.random() * 60 - 30}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy + 50}px)) scale(0.8)`, opacity: 0 },
      ],
      { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(.15,.7,.3,1)' },
    ).onfinish = () => el.remove();
  }
}

/** One emoji that flies from a to b, e.g. food into the pet's mouth. */
export function fly(text: string, from: Point | Element | null, to: Point | Element | null, done?: () => void) {
  const a = from instanceof Element || from === null ? centerOf(from) : from;
  const b = to instanceof Element || to === null ? centerOf(to) : to;
  if (reduced()) return done?.();
  const el = spawn(text, a, 34);
  const mid = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 80 };
  el.animate(
    [
      { transform: 'translate(-50%, -50%) scale(1)' },
      { transform: `translate(calc(-50% + ${mid.x - a.x}px), calc(-50% + ${mid.y - a.y}px)) scale(1.2) rotate(-20deg)`, offset: 0.5 },
      { transform: `translate(calc(-50% + ${b.x - a.x}px), calc(-50% + ${b.y - a.y}px)) scale(0.4) rotate(10deg)`, opacity: 0.2 },
    ],
    { duration: 650, easing: 'cubic-bezier(.4,0,.6,1)' },
  ).onfinish = () => {
    el.remove();
    done?.();
  };
}

/** Confetti rain for level-ups and milestones. */
export function confetti(pieces = 36) {
  if (reduced()) return;
  const colors = ['#f2a541', '#3f8f5f', '#e07b9b', '#4a90d9', '#9b6bd9', '#f6d55c'];
  for (let i = 0; i < pieces; i++) {
    const el = document.createElement('i');
    el.className = 'fx-confetti';
    el.style.left = `${Math.random() * 100}vw`;
    el.style.background = colors[i % colors.length];
    layer().appendChild(el);
    const drift = Math.random() * 160 - 80;
    el.animate(
      [
        { transform: 'translate(0, -20px) rotate(0deg)', opacity: 1 },
        { transform: `translate(${drift}px, ${innerHeight * 0.95}px) rotate(${360 + Math.random() * 540}deg)`, opacity: 0.9 },
      ],
      { duration: 1600 + Math.random() * 1200, delay: Math.random() * 300, easing: 'cubic-bezier(.25,.6,.4,1)' },
    ).onfinish = () => el.remove();
  }
}
