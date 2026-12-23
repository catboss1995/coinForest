import { useMemo, useRef, useState } from 'react';
import Pet from '../components/Pet';
import ReviewCard from '../components/Review';
import { BackupNudge } from '../components/Backup';
import { FeatherOffer, NestCard, ResistedLine, StoryCard } from '../components/Nest';
import { voice } from '../voice';
import { Bar, Sheet, WalletEditor } from '../components/ui';
import { budgetStatus, getState, periodRange, streak, update, useStore, walletBalance, type Wallet } from '../store';
import { FOODS, feed, greeting, level, petMood, petThePet, stage, xpForLevel } from '../pet';
import { SHOP } from '../shop';
import { money, today } from '../utils';
import { burst, confetti, fly, haptic } from '../fx';
import { useCountUp } from '../hooks';

export default function Home({ go, toast }: { go: (t: string) => void; toast: (s: string) => void }) {
  const s = useStore((s) => s);
  const p = s.pet;
  const lv = level(p.xp);
  const st = stage(lv);
  const [anim, setAnim] = useState<'idle' | 'bounce' | 'eat'>('idle');
  const [bubble, setBubble] = useState(() => greeting(getState()));
  const [sheet, setSheet] = useState<null | 'feed' | 'shop' | 'wallet'>(null);
  const [editWallet, setEditWallet] = useState<Wallet | undefined>();
  const mood = anim === 'eat' ? 'eating' : petMood(p);
  const days = streak(s);

  const [from, to] = periodRange('month');
  const month = useMemo(() => {
    let exp = 0,
      inc = 0;
    for (const t of s.txs) {
      if (t.date < from || t.date > to) continue;
      if (t.kind === 'expense') exp += t.amount;
      if (t.kind === 'income') inc += t.amount;
    }
    return { exp, inc };
  }, [s.txs, from, to]);
  const todaySpent = s.txs.filter((t) => t.date === today() && t.kind === 'expense').reduce((a, t) => a + t.amount, 0);
  const total = s.budgets.find((b) => b.category === '*');
  const petRef = useRef<HTMLDivElement>(null);
  const coins = useCountUp(Math.floor(p.coins));
  const todayN = useCountUp(todaySpent);
  const expN = useCountUp(month.exp);
  const incN = useCountUp(month.inc);

  const tapPet = () => {
    setAnim('bounce');
    setTimeout(() => setAnim('idle'), 600);
    burst(petRef.current, ['💕', '✨', '💗'], 6, 70);
    const lines = voice(getState().settings.personality).pet;
    if (petThePet()) setBubble(lines[Math.floor(Math.random() * lines.length)]);
    else setBubble(greeting(getState()));
  };

  const doFeed = (id: string, from?: Element) => {
    const food = FOODS.find((f) => f.id === id);
    const lvBefore = level(getState().pet.xp);
    const err = feed(id);
    if (err) return toast(err);
    setSheet(null);
    haptic(15);
    fly(food?.icon ?? '🍎', from ?? null, petRef.current, () => {
      setAnim('eat');
      burst(petRef.current, ['✨', '😋', '💛'], 6, 60);
      if (level(getState().pet.xp) > lvBefore) confetti();
    });
    setBubble(voice(getState().settings.personality).fed[0]);
    setTimeout(() => setAnim('idle'), 2400);
  };

  const buy = (id: string) => {
    const item = SHOP.find((x) => x.id === id)!;
    const s = getState();
    if (s.pet.owned.includes(id) && item.type === 'acc') {
      update((d) => {
        d.pet.accessory = d.pet.accessory === item.icon ? null : item.icon;
      });
      return;
    }
    if (item.minLevel && lv < item.minLevel) return toast(`需要 Lv.${item.minLevel} 才能購買`);
    if (s.pet.coins < item.price) return toast('金幣不夠喔！');
    update((d) => {
      d.pet.coins -= item.price;
      if (item.type === 'acc') {
        d.pet.owned.push(id);
        d.pet.accessory = item.icon;
      } else {
        d.pet.owned.push(id); // decorations can be bought multiple times; placed in the forest
      }
    });
    haptic(15);
    burst(null, ['✨', '🪙', item.icon], 10, 110);
    toast(item.type === 'deco' ? `買了${item.name}！到森林裡擺放它吧 🌲` : `戴上${item.name}了！`);
  };

  return (
    <div className="page home">
      <header className="topbar">
        <div className="chip coin"><span key={Math.floor(p.coins)} className="pop">🪙</span> {Math.round(coins)}</div>
        <button className="chip streak" onClick={() => go('forest')}>🔥 {days} 天</button>
        <button className="icon-btn" onClick={() => go('settings')} aria-label="設定">⚙️</button>
      </header>

      <section className="pet-stage">
        {p.away ? (
          <>
            <div className="bubble">{voice(s.settings.personality).away(p.name)[0]}</div>
            <div ref={petRef} className="pet-holder away-scene" aria-label={`${p.name}出門冒險中`}>
              <span className="away-sign">🪧</span>
              <span className="away-steps">🐾 🐾 🐾</span>
              <button className="btn small" onClick={() => go('chat')}>去記一筆</button>
            </div>
          </>
        ) : (
          <>
            <div className="bubble" key={bubble}>{bubble}</div>
            <div ref={petRef} className="pet-holder">
              <Pet mood={mood} size={190} stageId={st.id} accessory={p.accessory} anim={anim} onClick={tapPet} lively />
            </div>
          </>
        )}
        <div className="pet-name">
          {p.name} <span className="lv">Lv.{lv} · {st.name}</span>
        </div>
        <div className="stats">
          <div><span>🍖 飽足</span><Bar value={p.fullness} color={p.fullness < 30 ? '#e05d5d' : '#f2a541'} /></div>
          <div><span>💗 心情</span><Bar value={p.mood} color="#e07b9b" /></div>
          <div><span>⭐ 經驗</span><Bar value={((p.xp - xpForLevel(lv)) / (xpForLevel(lv + 1) - xpForLevel(lv))) * 100} color="#6bbf59" /></div>
        </div>
        <div className="actions">
          <button onClick={() => setSheet('feed')}><span>🍎</span>餵食</button>
          <button onClick={() => go('games')}><span>🎮</span>小遊戲</button>
          <button onClick={() => setSheet('shop')}><span>🛍️</span>商店</button>
          <button onClick={() => go('chat')}><span>✏️</span>記帳</button>
        </div>
      </section>

      <section className="card summary">
        <div>
          <small>今天支出</small>
          <b>{money(Math.round(todayN))}</b>
        </div>
        <div>
          <small>本月支出</small>
          <b className="neg">{money(Math.round(expN))}</b>
        </div>
        <div>
          <small>本月收入</small>
          <b className="pos">{money(Math.round(incN))}</b>
        </div>
        {total && (
          <div className="full">
            {(() => {
              const b = budgetStatus(s, total);
              return (
                <>
                  <small>
                    {total.period === 'month' ? '本月' : '本週'}預算剩 <b className={b.left < 0 ? 'neg' : ''}>{money(b.left)}</b> / {money(total.amount)}
                  </small>
                  <Bar value={b.ratio * 100} color={b.ratio > 1 ? '#e05d5d' : b.ratio > 0.8 ? '#f2a541' : '#3f8f5f'} />
                </>
              );
            })()}
          </div>
        )}
        <ResistedLine />
      </section>

      <StoryCard />
      <FeatherOffer toast={toast} />
      <ReviewCard go={go} />
      <NestCard toast={toast} />
      <BackupNudge toast={toast} />

      <h3 className="section-title">錢包</h3>
      <div className="wallets">
        {s.wallets.map((w) => (
          <button key={w.id} className={`wallet ${w.type}`} onClick={() => { setEditWallet(w); setSheet('wallet'); }}>
            <small>{w.type === 'credit' ? '💳' : w.type === 'bank' ? '🏦' : '💵'} {w.name}</small>
            <b>{money(walletBalance(s, w.id), w.currency)}</b>
          </button>
        ))}
        <button className="wallet add" onClick={() => { setEditWallet(undefined); setSheet('wallet'); }}>＋ 新錢包</button>
      </div>

      {sheet === 'wallet' && <WalletEditor wallet={editWallet} onClose={() => setSheet(null)} />}

      {sheet === 'feed' && (
        <Sheet title={`餵${p.name}吃東西`} onClose={() => setSheet(null)}>
          <p className="muted">目前有 🪙 {Math.floor(p.coins)} 金幣・飽足度 {Math.round(p.fullness)}%</p>
          <div className="grid2">
            {FOODS.map((f) => (
              <button key={f.id} className="shop-item" onClick={(e) => doFeed(f.id, e.currentTarget)} disabled={p.coins < f.price}>
                <span className="big">{f.icon}</span>
                <b>{f.name}</b>
                <small>飽足 +{f.full}　心情 +{f.mood}</small>
                <em>🪙 {f.price}</em>
              </button>
            ))}
          </div>
        </Sheet>
      )}

      {sheet === 'shop' && (
        <Sheet title="森林商店" onClose={() => setSheet(null)}>
          <p className="muted">🪙 {Math.floor(p.coins)}・配件買了可以隨時換戴；裝飾會放進森林的背包。</p>
          <h4>配件</h4>
          <div className="grid3">
            {SHOP.filter((i) => i.type === 'acc').map((i) => {
              const owned = p.owned.includes(i.id);
              const locked = !!i.minLevel && lv < i.minLevel;
              return (
                <button key={i.id} className={`shop-item ${p.accessory === i.icon ? 'on' : ''}`} onClick={() => buy(i.id)} disabled={locked && !owned}>
                  <span className="big">{i.icon}</span>
                  <b>{i.name}</b>
                  <em>{owned ? (p.accessory === i.icon ? '穿戴中' : '穿戴') : locked ? `🔒 Lv.${i.minLevel}` : `🪙 ${i.price}`}</em>
                </button>
              );
            })}
          </div>
          <h4>森林裝飾</h4>
          <div className="grid3">
            {SHOP.filter((i) => i.type === 'deco').map((i) => {
              const locked = !!i.minLevel && lv < i.minLevel;
              return (
                <button key={i.id} className="shop-item" onClick={() => buy(i.id)} disabled={locked}>
                  <span className="big">{i.icon}</span>
                  <b>{i.name}</b>
                  <em>{locked ? `🔒 Lv.${i.minLevel}` : `🪙 ${i.price}`}</em>
                </button>
              );
            })}
          </div>
        </Sheet>
      )}
    </div>
  );
}
