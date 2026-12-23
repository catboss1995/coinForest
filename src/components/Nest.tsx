import { useRef, useState } from 'react';
import { Field, Sheet } from './ui';
import { loggedDates, update, useStore } from '../store';
import { addWish, buyWish, daysLeft, monthResisted, NEST_DAYS, patchYesterday, removeWish, skipWish } from '../savings';
import { canPatchYesterday, FEATHER_PRICE } from '../adventure';
import { voice } from '../voice';
import { money } from '../utils';
import { burst, confetti, haptic } from '../fx';

/** 願望鳥巢: wishes 墨墨 guards for 7 days. */
export function NestCard({ toast }: { toast: (s: string) => void }) {
  const nest = useStore((s) => s.nest);
  const name = useStore((s) => s.pet.name);
  const personality = useStore((s) => s.settings.personality);
  const [adding, setAdding] = useState(false);
  const [item, setItem] = useState('');
  const [amt, setAmt] = useState('');
  const [history, setHistory] = useState(false);
  const [result, setResult] = useState<{ title: string; text: string; icon?: string } | null>(null);
  const card = useRef<HTMLElement>(null);
  const open = nest.filter((w) => !w.decided);
  const done = nest.filter((w) => w.decided);
  const skipped = done.filter((w) => w.decided === 'skip');
  const v = voice(personality);

  const skip = (id: string, el: Element) => {
    const r = skipWish(id);
    haptic([10, 40, 10]);
    burst(el, ['💎', '✨', r.icon ?? '🌟'], 14, 120);
    if (r.icon) confetti();
    if (r.text) setResult({ title: r.icon ? '獲得稀有寶物！' : '放下了，存起來', text: r.text, icon: r.icon ?? '💎' });
  };
  const buy = (id: string, el: Element) => {
    const t = buyWish(id);
    haptic(12);
    burst(el, ['💕', '✨', '🎁'], 8, 80);
    if (t) setResult({ title: '祝你買得開心', text: t, icon: '🎁' });
  };

  return (
    <section className="card nest" ref={card}>
      <div className="review-head">
        <h3>🪺 願望鳥巢</h3>
        <button className="btn small ghost" onClick={() => { setAdding(true); setItem(''); setAmt(''); }}>＋ 想買</button>
      </div>
      {open.length === 0 && (
        <p className="muted">看到想買的東西，先放進鳥巢，{name}幫你守 {NEST_DAYS} 天，到時候還想要再買。</p>
      )}
      {open.map((w) => {
        const left = daysLeft(w.added);
        const ready = left === 0;
        return (
          <div key={w.id} className={`wish ${ready ? 'ready' : ''}`}>
            <div className="wish-row">
              <span className="wish-egg" aria-hidden>{ready ? '🐣' : '🥚'}</span>
              <div className="wish-main">
                <b>{w.item}</b>
                <small className="muted">{money(w.amount)}・{ready ? '守滿 7 天了' : `還要守 ${left} 天`}</small>
                <div className="wish-bar"><i style={{ width: `${((NEST_DAYS - left) / NEST_DAYS) * 100}%` }} /></div>
              </div>
            </div>
            {ready ? (
              <>
                <p className="wish-q">{v.wishDay7(w.item)}</p>
                <div className="btn-row">
                  <button className="btn" onClick={(e) => skip(w.id, e.currentTarget)}>不要了，存起來</button>
                  <button className="btn ghost" onClick={(e) => buy(w.id, e.currentTarget)}>還想要</button>
                </div>
              </>
            ) : (
              <div className="wish-actions">
                <button className="link" onClick={(e) => skip(w.id, e.currentTarget)}>不想要了</button>
                <button className="link" onClick={(e) => { if (confirm(`還有 ${left} 天，現在就要買「${w.item}」嗎？`)) buy(w.id, e.currentTarget); }}>等不及了</button>
                <button className="link muted" onClick={() => { if (confirm(`把「${w.item}」從鳥巢拿掉？（不算放棄，也沒有獎勵）`)) removeWish(w.id); }}>刪除</button>
              </div>
            )}
          </div>
        );
      })}
      {done.length > 0 && (
        <button className="link muted" onClick={() => setHistory(!history)}>
          {history ? '收起紀錄' : `已決定 ${done.length} 個，放下了 ${skipped.length} 個，省下 ${money(skipped.reduce((a, w) => a + w.amount, 0))}`}
        </button>
      )}
      {history && (
        <ul className="review-list">
          {[...done].reverse().slice(0, 20).map((w) => (
            <li key={w.id}>
              <span>{w.decided === 'skip' ? '💎' : '🎁'} {w.item}</span>
              <b className={w.decided === 'skip' ? 'pos' : ''}>{w.decided === 'skip' ? `省 ${money(w.amount)}` : '買了'}</b>
            </li>
          ))}
        </ul>
      )}
      {result && (
        <Sheet title={result.title} onClose={() => setResult(null)}>
          <div className="nest-result">
            <span className="big-icon pop" aria-hidden>{result.icon}</span>
            <p>{result.text}</p>
          </div>
          <button className="btn block" onClick={() => setResult(null)}>好</button>
        </Sheet>
      )}
      {adding && (
        <Sheet title="放進願望鳥巢" onClose={() => setAdding(false)}>
          <p className="muted">{name}會守 {NEST_DAYS} 天，第 7 天問你還想不想要。放下的話，錢會存進存錢目標，還會得到一個稀有寶物。</p>
          <Field label="想買什麼"><input value={item} onChange={(e) => setItem(e.target.value)} placeholder="例如：降噪耳機" autoFocus /></Field>
          <Field label="大概多少錢"><input type="number" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} /></Field>
          <button
            className="btn block"
            onClick={() => {
              const a = +amt;
              if (!item.trim() || !(a > 0)) return alert('請填想買的東西和金額');
              const t = addWish(item.trim(), a);
              setAdding(false);
              haptic(10);
              burst(card.current, ['🪺', '🪶', '✨'], 8, 80);
              toast(t);
            }}
          >
            放進鳥巢
          </button>
        </Sheet>
      )}
    </section>
  );
}

/** The story 墨墨 brings home after an adventure. */
export function StoryCard() {
  const finds = useStore((s) => s.finds);
  const id = useStore((s) => s.pet.newFind);
  const name = useStore((s) => s.pet.name);
  const f = id ? finds.find((x) => x.id === id) : null;
  if (!f) return null;
  return (
    <section className="card story">
      <div className="story-icon" aria-hidden>{f.icon}</div>
      <div>
        <h3>🗺️ {name}的冒險故事</h3>
        <p>{f.story}</p>
        <button className="btn small" onClick={() => update((d) => { d.pet.newFind = null; })}>收進冒險收藏</button>
      </div>
    </section>
  );
}

/** 用羽毛補上昨天: only when exactly yesterday was missed. */
export function FeatherOffer({ toast }: { toast: (s: string) => void }) {
  const s = useStore((s) => s);
  if (!canPatchYesterday(loggedDates(s))) return null;
  return (
    <section className="card feather">
      <span className="story-icon" aria-hidden>🪶</span>
      <div>
        <b>昨天忘了記帳？</b>
        <p className="muted">用 {FEATHER_PRICE} 🪙 買一根羽毛，就能補上昨天，連續天數不會中斷。</p>
        <button
          className="btn small"
          disabled={s.pet.coins < FEATHER_PRICE}
          onClick={(e) => {
            const err = patchYesterday();
            if (err) return toast(err);
            haptic(12);
            burst(e.currentTarget, ['🪶', '✨', '🔥'], 10, 90);
            toast(`補上昨天了！連續天數保住了 🔥`);
          }}
        >
          {s.pet.coins < FEATHER_PRICE ? `金幣不夠（要 ${FEATHER_PRICE} 🪙）` : `🪶 用羽毛補上昨天`}
        </button>
      </div>
    </section>
  );
}

/** One line on the home summary: how many times you held back this month. */
export function ResistedLine() {
  const s = useStore((s) => s);
  const m = monthResisted(s);
  if (!m.count) return null;
  return (
    <div className="full resisted-line">
      <small>✋ 本月忍住 <b>{m.count}</b> 次・省下 <b className="pos">{money(m.total)}</b></small>
    </div>
  );
}
