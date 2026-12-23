import { useMemo, useState } from 'react';
import { loggedDates, streak, update, useStore } from '../store';
import { RARES, SHOP } from '../shop';
import { FeatherOffer } from '../components/Nest';
import { addDays, addMonths, hash, today, toDate, uid } from '../utils';

const COLS = 6;
const TREES = ['🌳', '🌲', '🌳', '🌲', '🌴', '🌳', '🍎'];

function bestStreak(days: Set<string>) {
  const sorted = [...days].sort();
  let best = 0,
    cur = 0,
    prev = '';
  for (const d of sorted) {
    cur = prev && addDays(prev, 1) === d ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}

export default function Forest({ toast }: { toast: (s: string) => void }) {
  const s = useStore((s) => s);
  const days = useMemo(() => loggedDates(s), [s]);
  const cur = streak(s);
  const best = bestStreak(days);
  const [placing, setPlacing] = useState<string | null>(null);
  const [month, setMonth] = useState(today().slice(0, 8) + '01');

  const dayList = [...days].sort();
  const placed = s.forest;
  const inventory: Record<string, number> = {};
  for (const id of s.pet.owned) if (SHOP.find((x) => x.id === id)?.type === 'deco') inventory[id] = (inventory[id] ?? 0) + 1;
  for (const p of placed) inventory[p.item] = (inventory[p.item] ?? 0) - 1;
  const rares = RARES.filter((r) => best >= r.streak);

  const used = new Set(placed.map((p) => p.cell));
  const total = Math.max(36, Math.ceil((dayList.length + placed.length + rares.length + 8) / COLS) * COLS);
  const cells: { tree?: { date: string; icon: string; age: number }; deco?: { id: string; icon: string }; rare?: string }[] = Array.from({ length: total }, () => ({}));
  for (const p of placed) {
    const it = SHOP.find((x) => x.id === p.item);
    if (it && p.cell < total) cells[p.cell].deco = { id: p.id, icon: it.icon };
  }
  // trees fill free cells from a spiral-ish order (centre rows first) so the forest grows outward
  const order = [...Array(total).keys()].sort((a, b) => {
    const rows = total / COLS;
    const da = Math.abs(Math.floor(a / COLS) - rows / 2) + Math.abs((a % COLS) - COLS / 2 + 0.5);
    const db = Math.abs(Math.floor(b / COLS) - rows / 2) + Math.abs((b % COLS) - COLS / 2 + 0.5);
    return da - db || a - b;
  });
  let k = 0;
  const t = today();
  const free = order.filter((i) => !used.has(i));
  dayList.forEach((d, i) => {
    const age = Math.round((toDate(t).getTime() - toDate(d).getTime()) / 864e5);
    // every 7th day in the history becomes a golden tree
    const icon = (i + 1) % 7 === 0 ? '🌟' : TREES[hash(d) % TREES.length];
    cells[free[k++]].tree = { date: d, icon, age };
  });
  rares.forEach((r) => {
    if (k < free.length) cells[free[k++]].rare = r.icon;
  });

  const tapCell = (i: number) => {
    const c = cells[i];
    if (placing) {
      if (c.tree || c.deco || c.rare) return toast('這格已經有東西了，換一格吧');
      update((d) => {
        d.forest.push({ id: uid(), item: placing, cell: i });
      });
      if ((inventory[placing] ?? 0) <= 1) setPlacing(null);
      return;
    }
    if (c.deco) {
      if (confirm('收回這個裝飾？')) update((d) => { d.forest = d.forest.filter((p) => p.id !== c.deco!.id); });
    } else if (c.tree) toast(`${c.tree.date} 記帳種下的樹 🌳`);
    else if (c.rare) toast(`稀有訪客：${RARES.find((r) => r.icon === c.rare)!.name}`);
  };

  // calendar
  const first = toDate(month);
  const lead = (first.getDay() + 6) % 7;
  const nDays = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();

  return (
    <div className="page forest">
      <h1>我的森林</h1>
      <section className="card streak-card">
        <div className="streak-big">
          <b>{cur}</b>
          <span>天連續記帳 🔥</span>
        </div>
        <div className="streak-meta">
          <div>🌳 {dayList.length} 棵樹</div>
          <div>🏆 最長 {best} 天</div>
          <div>✨ 稀有 {rares.length}/{RARES.length}</div>
        </div>
      </section>
      <FeatherOffer toast={toast} />

      <div className={`grove ${placing ? 'placing' : ''}`} style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {cells.map((c, i) => (
          <button key={i} className="cell" onClick={() => tapCell(i)} aria-label={c.tree ? `樹 ${c.tree.date}` : c.deco ? '裝飾' : '空地'}>
            {c.tree && <span className={c.tree.age === 0 ? 'sprout' : ''}>{c.tree.age === 0 ? '🌱' : c.tree.age < 2 ? '🌿' : c.tree.icon}</span>}
            {c.deco && <span>{c.deco.icon}</span>}
            {c.rare && <span className="rare">{c.rare}</span>}
          </button>
        ))}
      </div>
      {dayList.length === 0 && <p className="muted center">今天記下第一筆帳，就會種下第一棵樹 🌱</p>}

      <h3 className="section-title">裝飾背包 {placing && <em>— 點空地放下（再點一次物品取消）</em>}</h3>
      <div className="chips">
        {Object.entries(inventory).filter(([, n]) => n > 0).length === 0 && <span className="muted">到首頁商店買裝飾吧！點已放好的裝飾可以收回。</span>}
        {Object.entries(inventory)
          .filter(([, n]) => n > 0)
          .map(([id, n]) => {
            const it = SHOP.find((x) => x.id === id)!;
            return (
              <button key={id} className={placing === id ? 'on' : ''} onClick={() => setPlacing(placing === id ? null : id)}>
                {it.icon} {it.name} ×{n}
              </button>
            );
          })}
      </div>

      <h3 className="section-title">稀有訪客</h3>
      <div className="rares">
        {RARES.map((r) => (
          <div key={r.streak} className={best >= r.streak ? 'got' : ''}>
            <span>{best >= r.streak ? r.icon : '❔'}</span>
            <small>{best >= r.streak ? r.name : `連續 ${r.streak} 天`}</small>
          </div>
        ))}
      </div>

      <h3 className="section-title">冒險收藏 <em>{s.finds.length ? `${s.finds.length} 件` : ''}</em></h3>
      {s.finds.length === 0 ? (
        <p className="muted">哪天沒記帳，{s.pet.name}會出門冒險，回來時帶一段故事和一個小東西；從願望鳥巢放下願望，還會得到稀有寶物 💎</p>
      ) : (
        <div className="finds">
          {[...s.finds].reverse().map((f) => (
            <button key={f.id} className={f.rare ? 'rare-find' : ''} onClick={() => toast(`${f.icon} ${f.name}｜${f.story}`)}>
              <span>{f.icon}</span>
              <small>{f.name}</small>
            </button>
          ))}
        </div>
      )}

      <section className="card cal">
        <div className="period-nav">
          <button className="icon-btn" onClick={() => setMonth(addMonths(month, -1))} aria-label="上個月">◀</button>
          <b>{first.getFullYear()}年{first.getMonth() + 1}月</b>
          <button className="icon-btn" onClick={() => setMonth(addMonths(month, 1))} disabled={month >= today().slice(0, 8) + '01'} aria-label="下個月">▶</button>
        </div>
        <div className="cal-grid">
          {['一', '二', '三', '四', '五', '六', '日'].map((w) => (
            <small key={w}>{w}</small>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={'b' + i} />
          ))}
          {Array.from({ length: nDays }, (_, i) => {
            const d = month.slice(0, 8) + String(i + 1).padStart(2, '0');
            return (
              <span key={d} className={`${days.has(d) ? 'done' : ''} ${d === t ? 'today' : ''}`}>
                {days.has(d) ? '🌱' : i + 1}
              </span>
            );
          })}
        </div>
      </section>
    </div>
  );
}
