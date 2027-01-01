import { useMemo, useRef, useState, type CSSProperties } from 'react';
import Pet from '../components/Pet';
import { Field, Seg, Sheet } from '../components/ui';
import { RecurringEditor } from './Tools';
import { getState, totalBudget, update, useStore, type Recurring, type State } from '../store';
import { money, today, uid } from '../utils';
import { burst, haptic } from '../fx';
import { useCountUp } from '../hooks';
import { isSub, monthStart, perMonth, planFor, recentSpend, runway, savings, simulate } from '../money/plan';
import { CARD_DATES, CARDS, SITUATIONS, bestBase, canGet, cardOf, matches, rateNum, rateText, ranked, type Card } from '../money/cards';
import { SHOPS, SOURCES, shopMatches } from '../money/shops';

type Tab = 'plan' | 'cards' | 'shop';
const DATA_DATE = '2027/1/1';
const ym = (m: string) => `${+m.slice(5, 7)} 月`;
const round = (n: number) => Math.round(n);

export default function Money({ toast }: { toast: (s: string) => void }) {
  const [tab, setTab] = useState<Tab>('plan');
  return (
    <div className="page money">
      <h1>理財本</h1>
      <Seg value={tab} options={[['plan', '每月能花多少'], ['cards', '刷哪張卡'], ['shop', '去哪買']]} onChange={setTab} />
      {tab === 'plan' && <Plan toast={toast} />}
      {tab === 'cards' && <Cards />}
      {tab === 'shop' && <Shops go={() => setTab('cards')} />}
      <details className="mp-src">
        <summary>資料來源與更新日期</summary>
        <p className="muted">信用卡和購物資料整理到 {DATA_DATE}，標「2026 資料」的卡片還沒查到 2027 方案，刷大筆前以銀行公告為準，這裡是一般參考，不是專業理財建議，你的收入和帳都只存在這台手機裡。</p>
        <ul>{SOURCES.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{t}</a></li>)}</ul>
      </details>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 每月能花多少                                                        */
/* ------------------------------------------------------------------ */

function Plan({ toast }: { toast: (s: string) => void }) {
  const s = useStore((s) => s);
  const t0 = today();
  const [mi, setMi] = useState(0);
  const [edit, setEdit] = useState<Recurring | null>(null);
  const [hop, setHop] = useState(0);
  const lastEnded = useRef(0);
  const receipt = useRef<HTMLDivElement>(null);
  const m = monthStart(t0, mi);
  const p = planFor(s, m);
  const m0 = monthStart(t0);
  const p0 = planFor(s, m0);
  /** Items that stop between this month and the month picked (ones already finished are left out). */
  const endedNow = p.ended.filter((r) => r.until! >= m0);
  const shownRoom = useCountUp(round(p.room));
  const hasIncome = s.recurring.some((r) => r.kind === 'income');
  const fixedList = s.recurring.filter((r) => r.kind === 'expense' && (!r.until || r.until >= m0)).sort((a, b) => perMonth(b) - perMonth(a));
  const months = Array.from({ length: 12 }, (_, i) => monthStart(t0, i));

  const onMonth = (v: number) => {
    setMi(v);
    const n = planFor(getState(), monthStart(t0, v)).ended.filter((r) => r.until! >= monthStart(t0)).length;
    if (n > lastEnded.current) {
      haptic([10, 40, 10]);
      setHop((h) => h + 1);
      const el = receipt.current?.querySelector('.mp-row.gone:last-of-type');
      burst(el ?? receipt.current, ['🪙', '✨'], 8, 80);
    }
    lastEnded.current = n;
  };

  if (!hasIncome) return <IncomeSetup toast={toast} />;

  return (
    <>
      <section className="mp-hero">
        <div className="mp-top">
          <div>
            <p className="mp-lead">{ym(m)}扣掉固定支出，每月能花</p>
            <div className={`mp-big ${p.room < 0 ? 'neg' : ''}`}>{money(round(shownRoom))}</div>
          </div>
          <Pet key={hop} mood={p.room < 0 ? 'hungry' : 'happy'} size={74} anim={hop ? 'bounce' : 'none'} />
        </div>
        <p className="mp-note">
          {endedNow.length
            ? `到 ${ym(m)}，${endedNow.map((r) => r.item).join('、')}已經不用再付，比這個月多 ${money(round(p0.fixed - p.fixed))} 可以花或存。`
            : '刷卡加現金都算在內，超過就會動用存款，往右拖月份，看看哪幾筆分期會繳完。'}
        </p>
        <label className="mp-slider">
          <span>看哪個月 <b>{m.slice(0, 4)} 年 {ym(m)}</b></span>
          <input type="range" min={0} max={11} value={mi} onChange={(e) => onMonth(+e.target.value)} aria-label="選月份" />
          <span className="mp-ticks" aria-hidden>{months.map((x, i) => <i key={x} className={i === mi ? 'on' : ''}>{+x.slice(5, 7)}</i>)}</span>
        </label>
      </section>

      <div className="mp-receipt" ref={receipt}>
        <div className="mp-rhead"><b>固定收支明細</b><small>{m.slice(0, 4)} 年 {ym(m)}・點一筆可以修改</small></div>
        {s.recurring.filter((r) => r.kind === 'income').map((r) => (
          <button key={r.id} className="mp-row" onClick={() => setEdit(r)}>
            <span>{r.item}<small>{freqText(r)}</small></span>
            <b className="pos">+{money(round(perMonth(r)))}</b>
          </button>
        ))}
        {fixedList.map((r) => {
          const gone = !!r.until && r.until < m;
          return (
            <button key={r.id} className={`mp-row ${gone ? 'gone' : ''}`} onClick={() => setEdit(r)}>
              <span>{r.item}<small>{freqText(r)}{r.until && `・最後一期 ${r.until.slice(0, 7).replace('-', '/')}`}</small></span>
              <b>−{money(round(perMonth(r)))}</b>
              {r.until && <i className="mp-stamp" aria-hidden>繳清</i>}
            </button>
          );
        })}
        {!fixedList.length && <p className="muted">還沒有固定支出，房租、貸款、保費、訂閱都可以加進來。</p>}
        <button className="btn small ghost mp-add" onClick={() => setEdit(newFixed(s))}>＋ 加固定支出</button>
        <div className="mp-split" aria-hidden>
          <i style={{ width: `${Math.min(100, Math.max(0, (p.fixed / Math.max(1, p.income)) * 100))}%` }} />
        </div>
        <div className="mp-sum">
          <span>固定收入</span><b>{money(round(p.income))}</b>
          <span>固定支出</span><b>−{money(round(p.fixed))}</b>
          <span className="mp-em">每月能花</span><b className={`mp-em ${p.room < 0 ? 'neg' : ''}`}>{money(round(p.room))}</b>
        </div>
      </div>

      <Runway mi={mi} />
      <Tips toast={toast} />
      {edit && <RecurringEditor r={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

const freqText = (r: Recurring) =>
  r.freq === 'monthly' ? '每月' : r.freq === 'yearly' ? `每年 ${money(r.amount)}，這裡算月平均` : r.freq === 'weekly' ? `每週 ${money(r.amount)}` : `每天 ${money(r.amount)}`;

const newFixed = (s: State): Recurring => ({ id: uid(), walletId: s.settings.defaultWallet, kind: 'expense', item: '', amount: 0, category: '居家', freq: 'monthly', next: today() });

function IncomeSetup({ toast }: { toast: (s: string) => void }) {
  const s = useStore((s) => s);
  const [amt, setAmt] = useState('');
  const [day, setDay] = useState('5');
  return (
    <section className="card mp-setup">
      <Pet mood="happy" size={96} lively />
      <h3>先告訴{s.pet.name}你每月實領多少</h3>
      <p className="muted">{s.pet.name}會扣掉房租、貸款、保費和訂閱，算出你每月能花多少，再用你記的帳看存款能撐多久，數字只存在這台手機。</p>
      <div className="row2">
        <Field label="每月實領（NT$）"><input type="number" inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="例如 35000" /></Field>
        <Field label="每月幾號發薪"><input type="number" inputMode="numeric" min={1} max={28} value={day} onChange={(e) => setDay(e.target.value)} /></Field>
      </div>
      <button
        className="btn block"
        onClick={(e) => {
          const v = +amt;
          const d = Math.min(28, Math.max(1, Math.round(+day || 5)));
          if (!(v > 0)) return alert('請輸入每月實領金額');
          const t = today();
          let next = `${t.slice(0, 8)}${String(d).padStart(2, '0')}`;
          if (next <= t) next = monthStart(t, 1).slice(0, 8) + String(d).padStart(2, '0');
          burst(e.currentTarget, ['🪙', '💼', '✨'], 10, 110);
          update((st) => {
            st.recurring.push({ id: uid(), walletId: st.settings.defaultWallet, kind: 'income', item: '薪水', amount: v, category: '薪水', freq: 'monthly', next });
          });
          toast('記下來了，發薪日會自動入帳');
        }}
      >
        開始算
      </button>
      <small className="muted">已經在「工具 → 重複交易」加過薪水的話，這頁會直接顯示。</small>
    </section>
  );
}

function Runway({ mi }: { mi: number }) {
  const s = useStore((s) => s);
  const t0 = today();
  const recent = useMemo(() => recentSpend(s, t0), [s, t0]);
  const budget = totalBudget(s, 'month');
  const room = round(planFor(s, monthStart(t0)).room);
  const def = s.money.spend || round(recent.avg / 500) * 500 || (budget ? budget.amount : Math.max(0, room));
  const spend = s.money.spend || def;
  const [start, setStart] = useState<string>('');
  const have = start === '' ? round(savings(s)) : +start || 0;
  const sim = simulate(s, spend, have, t0);
  const run = runway(sim, have);
  const end = sim[11].balance;
  const cur = sim[mi];
  const mx = Math.max(1, ...sim.map((x) => Math.abs(x.net)));
  const max = Math.max(30000, round((Math.max(room, recent.avg) * 2) / 1000) * 1000);
  const setSpend = (v: number) => update((st) => { st.money.spend = v; });
  const presets: [number, string][] = [[Math.max(0, room), '收支打平']];
  if (recent.avg > 0) presets.push([round(recent.avg / 500) * 500, '最近的花法']);
  if (budget) presets.push([budget.amount, '我的預算']);

  return (
    <section className="card mp-run">
      <h3>照這樣花，存款撐得住嗎</h3>
      <label className="mp-slider">
        <span>每月變動支出（刷卡加現金）<b>{money(spend)}</b></span>
        <input type="range" min={0} max={max} step={500} value={spend} onChange={(e) => setSpend(+e.target.value)} />
      </label>
      <div className="chips">
        {presets.map(([v, l]) => <button key={l} className={v === spend ? 'on' : ''} onClick={() => setSpend(v)}>{l} {money(v)}</button>)}
      </div>
      <div className="mp-kpi">
        <div><b className={cur.net < 0 ? 'neg' : 'pos'}>{money(round(cur.net))}</b><small>{ym(cur.month)}{cur.net < 0 ? '透支' : '存下'}</small></div>
        <div><b className={end < 0 ? 'neg' : ''}>{money(round(end))}</b><small>一年後存款</small></div>
        <div><b className={run === null ? 'pos' : 'neg'}>{run === null ? '不會用到' : run >= 120 ? '10 年以上' : run < 1 ? '不到 1 個月' : `約 ${Math.floor(run)} 個月`}</b><small>{run === null ? '每月都有剩' : '存款撐多久'}</small></div>
      </div>
      <div className="mp-chart" aria-hidden>
        {sim.map((x, i) => (
          <i key={x.month} className={`${x.net < 0 ? 'n' : ''} ${i === mi ? 'on' : ''}`} style={{ '--h': `${Math.max(4, (Math.abs(x.net) / mx) * 100)}%` } as CSSProperties} />
        ))}
      </div>
      <div className="mp-cl" aria-hidden>{sim.map((x) => <span key={x.month}>{+x.month.slice(5, 7)}</span>)}</div>
      <small className="muted">綠色是有存到錢的月份，紅色是透支。{recent.avg > 0 ? `「最近的花法」是你近 ${Math.min(90, recent.days)} 天自己記的支出換算成一個月。` : '多記幾天帳，就能看到你最近的花法。'}</small>
      <Field label={`目前存款（預設是錢包合計 ${money(round(savings(s)))}）`}>
        <input type="number" inputMode="numeric" value={start} placeholder={String(round(savings(s)))} onChange={(e) => setStart(e.target.value)} />
      </Field>
    </section>
  );
}

function Tips({ toast }: { toast: (s: string) => void }) {
  const s = useStore((s) => s);
  const t0 = today();
  const p = planFor(s, monthStart(t0));
  const recent = recentSpend(s, t0);
  const tips: { h: string; p: string; act?: [string, () => void] }[] = [];

  if (recent.avg > 0 && recent.avg > p.room) {
    tips.push({ h: '差距在日常花費，不在卡片回饋', p: `你最近每月自己記的支出約 ${money(round(recent.avg))}，比能花的 ${money(round(Math.max(0, p.room)))} 多 ${money(round(recent.avg - Math.max(0, p.room)))}，換到回饋最好的卡大約只多 1～2%，先把日常花費拉近能花的數字，效果大很多。` });
  }
  const soon = s.recurring
    .filter((r) => r.kind === 'expense' && r.until && r.until >= t0 && r.until < monthStart(t0, 12))
    .sort((a, b) => a.until!.localeCompare(b.until!));
  if (soon.length) {
    const sum = soon.reduce((a, r) => a + perMonth(r), 0);
    const last = soon[soon.length - 1].until!;
    tips.push({ h: `${ym(monthStart(last, 1))}起每月會多出 ${money(round(sum))}`, p: `${soon.map((r) => r.item).join('、')}會在一年內繳完，我建議到時候生活費維持原樣，把多出來的錢直接存進存錢目標，這樣不用省也能每月存到錢。` });
  }
  const subs = s.recurring.filter(isSub);
  if (subs.length) {
    const sum = subs.reduce((a, r) => a + perMonth(r), 0);
    tips.push({ h: `訂閱一個月約 ${money(round(sum))}`, p: `${subs.map((r) => r.item).join('、')}，每半年看一次還有沒有在用，AI 和串流訂閱可以改刷國泰 CUBE「玩數位」拿回饋。` });
  }
  const safety = s.goals.find((g) => !g.done && (g.icon === '🛟' || /預備|緊急/.test(g.name)));
  if (!safety && p.fixed > 0) {
    const target = round((p.fixed * 3) / 10000) * 10000 || 30000;
    tips.push({
      h: '先存一筆緊急預備金',
      p: `一般建議至少存 3 個月的固定支出，以你的數字大約 ${money(target)}，放在不綁卡的帳戶，跟日常花的錢分開。`,
      act: ['建立這個存錢目標', () => { update((st) => { st.goals.push({ id: uid(), name: '緊急預備金', icon: '🛟', target, saved: 0 }); }); toast('加好了，在「工具 → 存錢目標」'); }],
    });
  }
  const owe = s.loans.filter((l) => !l.settled && l.direction === 'borrow');
  if (owe.length) {
    tips.push({ h: `還在還的借款共 ${money(owe.reduce((a, l) => a + l.amount, 0))}`, p: '有利息的先還，利率高的優先，保單借款沒有強制還款，利息會滾進本金，最好自己設一筆固定還款的重複交易。' });
  }
  tips.push({ h: '卡費每期全額繳清', p: '循環利息和違約金一次就可能吃掉好幾個月的回饋，能設自動扣繳就設，很多卡的加碼也要自動扣繳才有。' });
  if (!s.money.cards.length) tips.push({ h: '告訴墨墨你有哪幾張卡', p: '到「刷哪張卡」點你有的卡，打店名就只推薦你手上的卡。' });

  return (
    <>
      <h3 className="section-title">{s.pet.name}幫你整理的重點</h3>
      <div className="mp-tips">
        {tips.map((t) => (
          <div key={t.h} className="mp-tip">
            <b>{t.h}</b>
            <p>{t.p}</p>
            {t.act && <button className="btn small ghost" onClick={t.act[1]}>{t.act[0]}</button>}
          </div>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 刷哪張卡                                                            */
/* ------------------------------------------------------------------ */

function MiniCard({ c, on, onClick }: { c: Card; on?: boolean; onClick?: () => void }) {
  return (
    <button className={`mp-card ${on ? 'on' : ''}`} style={{ '--cb': c.bg, '--cf': c.fg } as CSSProperties} onClick={onClick} aria-pressed={on} type="button">
      <small>{c.bank}</small>
      <b>{c.name}</b>
      {on && <i aria-hidden>✓</i>}
    </button>
  );
}

function Cards() {
  const money_ = useStore((s) => s.money);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('全部');
  const [info, setInfo] = useState<Card | null>(null);
  const mine = money_.cards;
  const lv = money_.cubeLevel;
  const has = mine.length > 0;
  const cats = ['全部', ...new Set(SITUATIONS.map((x) => x.cat))];
  const list = SITUATIONS.filter((x) => (q ? matches(x, q) : cat === '全部' || x.cat === cat));
  const toggle = (id: string) => update((st) => {
    st.money.cards = st.money.cards.includes(id) ? st.money.cards.filter((x) => x !== id) : [...st.money.cards, id];
  });
  const steps = CARDS.filter((c) => mine.includes(c.id)).flatMap((c) => c.setup.map((t, i) => ({ k: `${c.id}:${i}`, c, t })));
  const t0 = today();
  const dates = CARD_DATES.filter((d) => mine.includes(d.card) && d.date >= t0);

  return (
    <>
      <p className="muted">{has ? `你有 ${mine.length} 張卡，打店名就只推薦這幾張。` : '先點你有的卡，打店名就只推薦你手上的卡，沒點的話會列出所有卡。'}</p>
      <div className="mp-cards">
        {CARDS.map((c) => <MiniCard key={c.id} c={c} on={mine.includes(c.id)} onClick={() => { haptic(8); toggle(c.id); }} />)}
      </div>
      {(!has || mine.includes('cube')) && (
        <div className="mp-lv">
          <span>CUBE 等級</span>
          <Seg value={String(lv) as '1' | '2' | '3'} options={[['1', 'Level 1'], ['2', 'Level 2'], ['3', 'Level 3']]} onChange={(v) => update((st) => { st.money.cubeLevel = +v as 1 | 2 | 3; })} />
        </div>
      )}
      <input type="search" className="mp-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="打店名，例如：全聯、蝦皮、日本" aria-label="搜尋店家" />
      {!q && <div className="chips">{cats.map((c) => <button key={c} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>}
      <div className="mp-list">
        {list.map((x) => {
          const best = ranked(x, lv, has ? mine : undefined)[0];
          const top = ranked(x, lv)[0];
          const card = best && cardOf(best.card);
          const fallback = has ? bestBase(mine) : undefined;
          const mineRate = best ? rateNum(best.rate, lv) : !x.abroad && fallback ? fallback.base! : 0;
          const better = has && top && rateNum(top.rate, lv) > mineRate ? top : null;
          return (
            <div key={x.name} className="mp-item">
              <div className="mp-ih"><b>{x.name}</b>{best ? <strong>{rateText(best, lv)}</strong> : fallback && !x.abroad && <strong>{fallback.base}%</strong>}</div>
              {card ? (
                <p><button className="mp-link" onClick={() => setInfo(card)}>{card.bank} {card.name}</button>{best.how && `｜${best.how}`}{card.y === 2026 && <em className="mp-old">2026 資料</em>}</p>
              ) : fallback && !x.abroad ? (
                <p>你的卡在這裡沒有加碼，刷一般消費回饋最高的<button className="mp-link" onClick={() => setInfo(fallback)}>{fallback.bank} {fallback.name}</button></p>
              ) : (
                <p className="muted">你的卡在這裡都沒有加碼，刷海外回饋最高的那張就好。</p>
              )}
              {better && <small className="muted">沒有的卡裡，{cardOf(better.card)?.bank} {cardOf(better.card)?.name}{canGet(better, lv)}。</small>}
            </div>
          );
        })}
        {!list.length && <p className="empty">還沒整理到這家店，國內一般消費刷你回饋最高的那張就好。</p>}
      </div>

      {(steps.length > 0 || dates.length > 0) && (
        <>
          <h3 className="section-title">你的卡要先做的事</h3>
          <div className="card">
            {steps.map(({ k, c, t }) => (
              <label key={k} className="mp-do">
                <input type="checkbox" checked={money_.done.includes(k)} onChange={(e) => update((st) => { st.money.done = e.target.checked ? [...st.money.done, k] : st.money.done.filter((x) => x !== k); })} />
                <span>{t}<small>{c.bank} {c.name}</small></span>
              </label>
            ))}
            {dates.map((d) => (
              <div key={d.card + d.date} className="mp-do"><span className="mp-date">{d.date.slice(5).replace('-', '/')}</span><span>{d.text}</span></div>
            ))}
          </div>
        </>
      )}
      {info && (
        <Sheet title={`${info.bank} ${info.name}`} onClose={() => setInfo(null)}>
          <ul className="mp-points">{info.points.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="muted">{info.src}</p>
          <button className="btn block ghost" onClick={() => toggle(info.id)}>{mine.includes(info.id) ? '我沒有這張卡' : '我有這張卡'}</button>
        </Sheet>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 去哪買                                                              */
/* ------------------------------------------------------------------ */

function Shops({ go }: { go: () => void }) {
  const mine = useStore((s) => s.money.cards);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('全部');
  const cats = ['全部', ...new Set(SHOPS.map((x) => x.cat))];
  const list = SHOPS.filter((x) => (q ? shopMatches(x, q) : cat === '全部' || x.cat === cat));
  return (
    <>
      <p className="muted">常買的東西去哪買比較省，每一條都寫了查到的日期。</p>
      <input type="search" className="mp-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="要買什麼？例如：水、衣服、外送" aria-label="搜尋要買的東西" />
      {!q && <div className="chips">{cats.map((c) => <button key={c} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>}
      <div className="mp-list">
        {list.map((x) => {
          const c = x.card ? cardOf(x.card) : undefined;
          return (
            <div key={x.what} className="mp-item">
              <div className="mp-ih"><b>{x.what}</b><span className="mp-where">{x.where}</span></div>
              <p>{x.tip}。</p>
              {c && <small className={mine.includes(c.id) ? 'mp-have' : 'muted'}>{mine.includes(c.id) ? '✓ 你有的卡：' : '適合的卡：'}{c.bank} {c.name}，{x.cardHow}</small>}
              <small className="muted">查到：{x.src}</small>
            </div>
          );
        })}
        {!list.length && <p className="empty">這個還沒整理到，買之前可以先用 BigGo 比價，網購從回饋網點進去再結帳。</p>}
      </div>
      {!mine.length && <button className="btn block ghost" onClick={go}>到「刷哪張卡」點你有的卡</button>}
    </>
  );
}
