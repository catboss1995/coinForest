import { AI_SUB, budgetStatus, categoryOf, periodRange, update, useStore, type State } from '../store';
import { addDays, addMonths, money, today, toDate } from '../utils';

type Review = { key: string; kind: 'week' | 'month'; from: string; to: string; title: string };

/** Which review card (if any) to show today: weekly on Sun/Mon, monthly on the last day and the 1st–3rd. */
export function currentReview(ref = today()): Review | null {
  const d = toDate(ref);
  const tomorrow = addDays(ref, 1);
  if (tomorrow.slice(8) === '01') {
    const [from, to] = periodRange('month', ref);
    return { key: `month:${from}`, kind: 'month', from, to, title: `${d.getMonth() + 1} 月結算` };
  }
  if (d.getDate() <= 3) {
    const prev = addMonths(ref.slice(0, 8) + '01', -1);
    const [from, to] = periodRange('month', prev);
    return { key: `month:${from}`, kind: 'month', from, to, title: `${toDate(prev).getMonth() + 1} 月結算` };
  }
  if (d.getDay() === 0) {
    const [from, to] = periodRange('week', ref);
    return { key: `week:${from}`, kind: 'week', from, to, title: '本週回顧' };
  }
  if (d.getDay() === 1) {
    const [from, to] = periodRange('week', addDays(ref, -1));
    return { key: `week:${from}`, kind: 'week', from, to, title: '上週回顧' };
  }
  return null;
}

function sums(s: State, from: string, to: string) {
  let exp = 0,
    inc = 0;
  const byCat = new Map<string, number>();
  for (const t of s.txs) {
    if (t.date < from || t.date > to) continue;
    if (t.kind === 'income') inc += t.amount;
    if (t.kind === 'expense') {
      exp += t.amount;
      byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount);
    }
  }
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const noSpend = s.noSpend.filter((x) => x >= from && x <= to).length;
  const held = (s.resisted ?? []).filter((r) => r.date >= from && r.date <= to);
  const skipped = (s.nest ?? []).filter((w) => w.decided === 'skip' && w.decidedOn && w.decidedOn >= from && w.decidedOn <= to);
  return {
    exp,
    inc,
    cats,
    noSpend,
    held: held.length,
    heldTotal: held.reduce((a, r) => a + r.amount, 0),
    skipped: skipped.length,
    skippedTotal: skipped.reduce((a, w) => a + w.amount, 0),
  };
}

export default function ReviewCard({ go }: { go: (t: string) => void }) {
  const s = useStore((s) => s);
  const r = currentReview();
  if (!r || s.settings.dismissed.includes(r.key)) return null;
  const cur = sums(s, r.from, r.to);
  const close = () =>
    update((d) => {
      d.settings.dismissed = [...d.settings.dismissed.slice(-30), r.key];
    });
  const top = cur.cats.slice(0, 3);

  let compare: string | null = null;
  let extra: JSX.Element | null = null;
  if (r.kind === 'week') {
    const prev = sums(s, addDays(r.from, -7), addDays(r.to, -7));
    if (prev.exp > 0) {
      const diff = cur.exp - prev.exp;
      compare = diff > 0 ? `比前一週多花 ${money(diff)}` : diff < 0 ? `比前一週少花 ${money(-diff)} 👏` : '和前一週差不多';
    }
  } else {
    const rate = cur.inc > 0 ? Math.round(((cur.inc - cur.exp) / cur.inc) * 100) : null;
    const total = s.budgets.find((b) => b.category === '*' && b.period === 'month');
    const subs = new Map<string, number>();
    for (const t of s.txs) if (t.kind === 'expense' && t.category === AI_SUB && t.date >= r.from && t.date <= r.to) subs.set(t.item, (subs.get(t.item) ?? 0) + t.amount);
    for (const rc of s.recurring) if (rc.category === AI_SUB && !subs.has(rc.item)) subs.set(rc.item, rc.amount);
    const subTotal = [...subs.values()].reduce((a, b) => a + b, 0);
    extra = (
      <>
        <p>
          收入 <b className="pos">{money(cur.inc)}</b>・支出 <b className="neg">{money(cur.exp)}</b>
          {rate !== null && <>・儲蓄率 <b className={rate < 0 ? 'neg' : 'pos'}>{rate}%</b></>}
        </p>
        {total && r.to >= today() && (() => {
          const b = budgetStatus(s, total);
          return <p className="muted">{b.left >= 0 ? `月預算還剩 ${money(b.left)}` : `月預算超出 ${money(-b.left)}`}</p>;
        })()}
        {s.goals.filter((g) => !g.done).length > 0 && (
          <p className="muted">存錢目標：{s.goals.filter((g) => !g.done).map((g) => `${g.icon} ${g.name} ${Math.round((g.saved / g.target) * 100)}%`).join('、')}</p>
        )}
        <h4>🤖 訂閱健檢</h4>
        {subs.size === 0 ? (
          <p className="muted">這個月沒有記到「{AI_SUB}」的支出，把訂閱設成重複交易，月底就能一起檢查。</p>
        ) : (
          <>
            <ul className="review-list">
              {[...subs.entries()].map(([item, amt]) => (
                <li key={item}>
                  <span>{item}</span>
                  <b>{money(amt)}</b>
                </li>
              ))}
            </ul>
            <p className="muted">共 {money(subTotal)}。哪一個這個月很少打開？功能重疊或少用的可以考慮降級或退訂。</p>
          </>
        )}
      </>
    );
  }

  return (
    <section className="card review">
      <div className="review-head">
        <h3>{r.kind === 'week' ? '📅' : '📊'} {r.title}</h3>
        <button className="icon-btn" onClick={close} aria-label="關閉">✕</button>
      </div>
      {r.kind === 'week' && (
        <p>
          支出 <b className="neg">{money(cur.exp)}</b>
          {compare && <span className="muted">（{compare}）</span>}
        </p>
      )}
      {extra}
      {top.length > 0 && (
        <ul className="review-list">
          {top.map(([id, amt]) => {
            const c = categoryOf(s, id);
            return (
              <li key={id}>
                <span>{c.icon} {c.id}</span>
                <b>{Math.round((amt / cur.exp) * 100)}%</b>
              </li>
            );
          })}
        </ul>
      )}
      {cur.noSpend > 0 && <p className="muted">🌿 有 {cur.noSpend} 個無消費日</p>}
      {cur.held > 0 && <p>✋ 忍住 <b>{cur.held}</b> 次，省下 <b className="pos">{money(cur.heldTotal)}</b></p>}
      {cur.skipped > 0 && <p>🪺 從鳥巢放下 <b>{cur.skipped}</b> 個願望，省下 <b className="pos">{money(cur.skippedTotal)}</b></p>}
      {r.kind === 'week' && top[0] && <p className="muted">下週可以先從「{top[0][0]}」留意一下，這是花最多的類別。</p>}
      {cur.exp === 0 && cur.inc === 0 && <p className="muted">這段時間還沒有紀錄，從今天開始記吧！</p>}
      <button className="btn small ghost" onClick={() => go('ledger')}>看明細</button>
    </section>
  );
}
