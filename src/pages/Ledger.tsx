import { useMemo, useState } from 'react';
import { Seg, TxEditor, TxRow } from '../components/ui';
import { categoryOf, getState, useStore, type Tx } from '../store';
import { addDays, addMonths, money, prettyDate, today, toDate } from '../utils';

type Period = 'day' | 'week' | 'month' | 'year' | 'all' | 'custom';

function range(p: Period, ref: string, custom: [string, string]): [string, string] {
  switch (p) {
    case 'day':
      return [ref, ref];
    case 'week': {
      const dow = (toDate(ref).getDay() + 6) % 7;
      const s = addDays(ref, -dow);
      return [s, addDays(s, 6)];
    }
    case 'month': {
      const s = ref.slice(0, 8) + '01';
      return [s, addDays(addMonths(s, 1), -1)];
    }
    case 'year':
      return [ref.slice(0, 4) + '-01-01', ref.slice(0, 4) + '-12-31'];
    case 'all':
      return ['0000-01-01', '9999-12-31'];
    case 'custom':
      return custom;
  }
}

function label(p: Period, [a, b]: [string, string]) {
  if (p === 'day') return prettyDate(a);
  if (p === 'month') return `${a.slice(0, 4)}年${+a.slice(5, 7)}月`;
  if (p === 'year') return `${a.slice(0, 4)}年`;
  if (p === 'all') return '所有時間';
  return `${+a.slice(5, 7)}/${+a.slice(8)} – ${+b.slice(5, 7)}/${+b.slice(8)}`;
}

function Donut({ data }: { data: { id: string; value: number; color: string; icon: string }[] }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  if (!total) return null;
  const R = 54,
    C = 2 * Math.PI * R;
  let off = 0;
  return (
    <svg viewBox="0 0 140 140" className="donut" role="img" aria-label="類別比例">
      <circle cx="70" cy="70" r={R} fill="none" stroke="var(--line)" strokeWidth="20" />
      {data.map((d) => {
        const len = (d.value / total) * C;
        const el = (
          <circle
            key={d.id}
            cx="70"
            cy="70"
            r={R}
            fill="none"
            stroke={d.color}
            strokeWidth="20"
            strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`}
            strokeDashoffset={-off}
            transform="rotate(-90 70 70)"
          />
        );
        off += len;
        return el;
      })}
      <text x="70" y="66" textAnchor="middle" className="donut-t">支出</text>
      <text x="70" y="86" textAnchor="middle" className="donut-v">{money(total)}</text>
    </svg>
  );
}

export default function Ledger() {
  const txs = useStore((s) => s.txs);
  const wallets = useStore((s) => s.wallets);
  const [period, setPeriod] = useState<Period>('month');
  const [ref, setRef] = useState(today());
  const [custom, setCustom] = useState<[string, string]>([addDays(today(), -29), today()]);
  const [wallet, setWallet] = useState('all');
  const [edit, setEdit] = useState<Tx | null>(null);
  const [catFilter, setCatFilter] = useState<string | null>(null);

  const [from, to] = range(period, ref, custom);
  const list = useMemo(
    () =>
      txs
        .filter((t) => t.date >= from && t.date <= to && (wallet === 'all' || t.walletId === wallet || t.toWalletId === wallet))
        .sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1)),
    [txs, from, to, wallet],
  );
  const s = getState();
  const exp = list.filter((t) => t.kind === 'expense');
  const inc = list.filter((t) => t.kind === 'income').reduce((a, t) => a + t.amount, 0);
  const expTotal = exp.reduce((a, t) => a + t.amount, 0);
  const byCat = Object.values(
    exp.reduce<Record<string, { id: string; value: number; color: string; icon: string }>>((acc, t) => {
      const c = categoryOf(s, t.category);
      acc[c.id] ??= { id: c.id, value: 0, color: c.color, icon: c.icon };
      acc[c.id].value += t.amount;
      return acc;
    }, {}),
  ).sort((a, b) => b.value - a.value);

  const step = (n: number) => {
    if (period === 'day') setRef(addDays(ref, n));
    if (period === 'week') setRef(addDays(ref, 7 * n));
    if (period === 'month') setRef(addMonths(ref, n));
    if (period === 'year') setRef(addMonths(ref, 12 * n));
  };

  const shown = catFilter ? list.filter((t) => t.category === catFilter) : list;
  const groups: [string, Tx[]][] = [];
  for (const t of shown) {
    const g = groups[groups.length - 1];
    if (g && g[0] === t.date) g[1].push(t);
    else groups.push([t.date, [t]]);
  }

  return (
    <div className="page ledger">
      <h1>明細</h1>
      <Seg
        value={period}
        options={[
          ['day', '天'],
          ['week', '週'],
          ['month', '月'],
          ['year', '年'],
          ['all', '全部'],
          ['custom', '自訂'],
        ]}
        onChange={(p) => { setPeriod(p); setRef(today()); }}
      />
      {period === 'custom' ? (
        <div className="row2">
          <input type="date" value={custom[0]} onChange={(e) => setCustom([e.target.value, custom[1]])} aria-label="開始日期" />
          <input type="date" value={custom[1]} onChange={(e) => setCustom([custom[0], e.target.value])} aria-label="結束日期" />
        </div>
      ) : (
        <div className="period-nav">
          <button className="icon-btn" onClick={() => step(-1)} disabled={period === 'all'} aria-label="上一段">◀</button>
          <b>{label(period, [from, to])}</b>
          <button className="icon-btn" onClick={() => step(1)} disabled={period === 'all' || to >= today()} aria-label="下一段">▶</button>
        </div>
      )}
      {wallets.length > 1 && (
        <div className="chips">
          <button className={wallet === 'all' ? 'on' : ''} onClick={() => setWallet('all')}>全部錢包</button>
          {wallets.map((w) => (
            <button key={w.id} className={wallet === w.id ? 'on' : ''} onClick={() => setWallet(w.id)}>{w.name}</button>
          ))}
        </div>
      )}

      <section className="card totals">
        <div><small>支出</small><b className="neg">{money(expTotal)}</b></div>
        <div><small>收入</small><b className="pos">{money(inc)}</b></div>
        <div><small>結餘</small><b>{money(inc - expTotal)}</b></div>
      </section>

      {byCat.length > 0 && (
        <section className="card breakdown">
          <Donut data={byCat} />
          <ul>
            {byCat.map((c) => (
              <li key={c.id}>
                <button className={catFilter === c.id ? 'on' : ''} onClick={() => setCatFilter(catFilter === c.id ? null : c.id)}>
                  <i style={{ background: c.color }} />
                  {c.icon} {c.id}
                  <span>{Math.round((c.value / expTotal) * 100)}%</span>
                  <b>{money(c.value)}</b>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {catFilter && (
        <button className="chip-clear" onClick={() => setCatFilter(null)}>只看「{catFilter}」 ✕</button>
      )}
      {groups.length === 0 && <p className="empty">這段時間還沒有紀錄 🍃</p>}
      {groups.map(([d, items]) => (
        <section key={d} className="day-group">
          <h4>
            {prettyDate(d)}
            <span>-{money(items.filter((t) => t.kind === 'expense').reduce((a, t) => a + t.amount, 0))}</span>
          </h4>
          {items.map((t) => (
            <TxRow key={t.id} tx={t} onClick={() => setEdit(t)} />
          ))}
        </section>
      ))}
      {edit && <TxEditor tx={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
