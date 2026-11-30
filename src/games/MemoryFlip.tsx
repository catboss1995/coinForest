import { useEffect, useState } from 'react';

const ICONS = ['🍱', '🚗', '🛍️', '🎮', '🏠', '💊', '📚', '🎁'];

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Flip cards to find matching category pairs. Fewer moves = more acorns. */
export default function MemoryFlip({ onEnd }: { onEnd: (score: number) => void }) {
  const [cards] = useState(() => shuffle([...ICONS, ...ICONS]).map((icon, i) => ({ icon, i })));
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    if (open.length !== 2) return;
    const [a, b] = open;
    const t = setTimeout(() => {
      if (cards[a].icon === cards[b].icon) setFound((f) => new Set(f).add(cards[a].icon));
      setOpen([]);
    }, cards[a].icon === cards[b].icon ? 250 : 750);
    return () => clearTimeout(t);
  }, [open, cards]);

  useEffect(() => {
    if (found.size === ICONS.length) {
      const score = Math.max(6, 40 - Math.max(0, moves - 8) * 2);
      const t = setTimeout(() => onEnd(score), 700);
      return () => clearTimeout(t);
    }
  }, [found, moves, onEnd]);

  const flip = (i: number) => {
    if (open.length >= 2 || open.includes(i) || found.has(cards[i].icon)) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length === 2) setMoves((m) => m + 1);
  };

  return (
    <div className="game">
      <div className="hud">
        <span>步數 {moves}</span>
        <span>配對 {found.size}/{ICONS.length}</span>
      </div>
      <div className="flip-grid">
        {cards.map((c, i) => {
          const shown = open.includes(i) || found.has(c.icon);
          return (
            <button key={i} className={`flip ${shown ? 'shown' : ''} ${found.has(c.icon) ? 'found' : ''}`} onClick={() => flip(i)} aria-label={shown ? c.icon : '卡片'}>
              <span>{shown ? c.icon : '🌰'}</span>
            </button>
          );
        })}
      </div>
      <p className="muted center">翻出兩張一樣的類別卡！越少步數橡果越多。</p>
    </div>
  );
}
