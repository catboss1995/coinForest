import { useEffect, useRef, useState } from 'react';
import Pet from '../components/Pet';
import { TransferForm, TxEditor, TxRow, WalletSelect } from '../components/ui';
import { getState, update, useStore, type ChatMsg, type Tx } from '../store';
import { parseEntry, parseRule } from '../parser';
import { level, markNoSpend, petMood, replyForTx, rewardForLogging, stage } from '../pet';
import { dateStr, pick, prettyDate, uid } from '../utils';
import { burst, confetti, floatText, haptic } from '../fx';
import { addWish, resist } from '../savings';
import { say, voice } from '../voice';

const HINTS = ['晚餐 300, 購物 1000', '昨天 加油 240', '薪水 42000', '咖啡 85、早餐 60', 'Claude 訂閱 20 USD', '無消費', '忍住 手搖 60', '想買 耳機 3000'];
/** 「忍住 手搖 60」「忍住了 雞排 80」「沒買 外套 1200」 */
const RESIST = /^(忍住了?|忍下來了?|沒買|不買了?)[\s:：,，]*/;
/** 「想買 耳機 3000」「願望 包包 2000」 */
const WISH = /^(想買|好想買|願望|鳥巢|放進鳥巢)[\s:：,，]*/;
const NO_SPEND = /^(今天)?(無消費|沒消費|沒花錢|沒有花錢|零消費|今天沒花|無支出)[!！。.~～]*$/;

export default function Chat({ go }: { go: (t: string) => void }) {
  const chat = useStore((s) => s.chat);
  const txs = useStore((s) => s.txs);
  const pet = useStore((s) => s.pet);
  const settings = useStore((s) => s.settings);
  const [text, setText] = useState('');
  const [edit, setEdit] = useState<Tx | null>(null);
  const [transfer, setTransfer] = useState(false);
  const [wallet, setWallet] = useState(settings.defaultWallet);
  const [hint] = useState(() => pick(HINTS));
  const endRef = useRef<HTMLDivElement>(null);
  const [anim, setAnim] = useState<'idle' | 'bounce'>('idle');
  const sendRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const headPet = useRef<HTMLDivElement>(null);
  const hop = () => {
    setAnim('bounce');
    setTimeout(() => setAnim('idle'), 700);
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
    window.scrollTo(0, document.documentElement.scrollHeight);
  }, [chat.length]);

  const push = (msgs: Omit<ChatMsg, 'id' | 'ts'>[]) =>
    update((s) => {
      for (const m of msgs) s.chat.push({ ...m, id: uid(), ts: Date.now() });
      if (s.chat.length > 300) s.chat = s.chat.slice(-300);
    });

  const noSpend = (said: string) => {
    const before = getState();
    const lvBefore = level(before.pet.xp);
    const coinsBefore = before.pet.coins;
    const reply = markNoSpend();
    push([
      { from: 'me', text: said },
      { from: 'pet', text: reply },
    ]);
    const after = getState();
    if (after.noSpend.length !== before.noSpend.length) {
      haptic([10, 40, 10]);
      burst(headPet.current, ['🍃', '🌿', '✨', '🌱'], 12, 120);
      const gained = Math.round(after.pet.coins - coinsBefore);
      if (gained > 0) floatText(headPet.current, `+${gained} 🪙`);
      if (level(after.pet.xp) > lvBefore) confetti();
    }
    hop();
  };

  const send = () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    const s = getState();
    const name = s.pet.name;

    if (NO_SPEND.test(t.replace(/\s+/g, ''))) return noSpend(t);

    const v = voice(s.settings.personality);
    if (RESIST.test(t) || WISH.test(t)) {
      const isWish = WISH.test(t);
      const rest = t.replace(isWish ? WISH : RESIST, '');
      const found = parseEntry(rest, s, 'TWD').map((it) => ({ ...it, item: it.item === '支出' || it.item === '收入' ? (isWish ? '想要的東西' : '沒買的東西') : it.item }));
      if (!found.length) {
        push([
          { from: 'me', text: t },
          { from: 'pet', text: isWish ? '想買什麼、大概多少錢呢？例如「想買 耳機 3000」🪺' : '忍住了什麼、省下多少呢？例如「忍住 手搖 60」✨' },
        ]);
        return;
      }
      if (isWish) {
        const replies = found.map((it) => addWish(it.item, it.amount));
        push([
          { from: 'me', text: t },
          { from: 'pet', text: `${replies.join('\n')}\n到「家」的願望鳥巢可以看倒數。` },
        ]);
        haptic(10);
        burst(headPet.current, ['🪺', '🪶', '✨'], 8, 80);
        hop();
        return;
      }
      const lvBefore = level(s.pet.xp);
      const res = resist(found.map((it) => ({ item: it.item, amount: it.amount, category: it.category })));
      push([
        { from: 'me', text: t },
        { from: 'pet', text: res.reply },
      ]);
      haptic([10, 30, 10]);
      hop();
      if (res.gained) floatText(sendRef.current, `+${res.gained} 🪙`);
      burst(headPet.current, ['💎', '✨', '🌟', res.back?.icon ?? '✨'], 12, 110);
      if (level(getState().pet.xp) > lvBefore) confetti();
      return;
    }

    // teaching a rule?
    const rule = !/\d/.test(t) ? parseRule(t, s.categories) : null;
    if (rule) {
      update((d) => {
        d.rules = d.rules.filter((r) => r.keyword !== rule.keyword);
        d.rules.push({ id: uid(), ...rule });
      });
      push([
        { from: 'me', text: t },
        { from: 'pet', text: `記住了！以後「${rule.keyword}」都會放進「${rule.category}」🧠` },
      ]);
      return;
    }

    const walletCur = s.wallets.find((w) => w.id === wallet)?.currency ?? 'TWD';
    const items = parseEntry(t, s, walletCur);
    if (!items.length) {
      push([
        { from: 'me', text: t },
        { from: 'pet', text: say(v.noAmount(name)) },
      ]);
      return;
    }

    const ids: string[] = [];
    let reply = '';
    let gained = 0;
    let leveled = false;
    update((d) => {
      for (const it of items) {
        const id = uid();
        ids.push(id);
        d.txs.push({ id, walletId: wallet, kind: it.kind, item: it.item, amount: it.amount, date: it.date, note: it.note ?? '', category: it.category, createdAt: Date.now() });
      }
      // spending logged for a day that was marked 無消費日 un-marks it
      d.noSpend = d.noSpend.filter((day) => !items.some((it) => it.kind === 'expense' && it.date === day));
      const r = rewardForLogging(d, items.length);
      gained = r.coins;
      leveled = r.levelUp;
      reply = replyForTx(d, items, r);
      const fx = items.filter((it) => it.note);
      if (fx.length) reply += `\n💱 外幣已換算：${fx.map((it) => `${it.item}（${it.note}）`).join('、')}`;
    });
    push([
      { from: 'me', text: t },
      { from: 'pet', text: settings.petReplies ? reply : reply.split('\n').filter((l) => /🪙|升級|預算|💱|🎒/.test(l)).join('\n') || '記好了！', txIds: ids },
    ]);
    haptic(12);
    hop();
    if (gained) floatText(sendRef.current, `+${gained} 🪙`);
    burst(headPet.current, items.some((i) => i.kind === 'income') ? ['💰', '✨', '🌱'] : ['🪙', '✨'], 7, 70);
    if (leveled) confetti();
  };

  const lv = level(pet.xp);
  let lastDay = '';
  return (
    <div className="page chat">
      <header className="chat-head">
        <div ref={headPet}>
          {pet.away ? (
            <div className="away-mini" aria-label={`${pet.name}出門冒險中`}>🎒</div>
          ) : (
            <Pet mood={petMood(pet)} size={72} stageId={stage(lv).id} accessory={pet.accessory} anim={anim} />
          )}
        </div>
        <div>
          <b>{pet.name}</b>
          <small>{pet.away ? '出門冒險中，記一筆就會回來' : '告訴我你今天花了什麼？'}</small>
        </div>
        <WalletSelect value={wallet} onChange={setWallet} />
      </header>

      <div className="chat-log">
        {chat.length === 0 && (
          <div className="msg pet">
            哈囉！我是{pet.name} 👋{'\n'}直接打「晚餐 300, 購物 1000」我就會幫你分好類。{'\n'}也可以教我：「星巴克歸類為餐飲」。
          </div>
        )}
        {chat.map((m) => {
          const day = prettyDate(dateStr(new Date(m.ts)));
          const sep = day !== lastDay ? (lastDay = day) : null;
          const mTx = m.txIds?.map((id) => txs.find((t) => t.id === id)).filter(Boolean) as Tx[] | undefined;
          return (
            <div key={m.id}>
              {sep && <div className="day-sep">{sep}</div>}
              <div className={`msg ${m.from}`}>{m.text}</div>
              {mTx && mTx.length > 0 && (
                <div className="tx-card">
                  {mTx.map((t) => (
                    <TxRow key={t.id} tx={t} onClick={() => setEdit(t)} />
                  ))}
                  <small className="muted">點一下可以修改 ✏️</small>
                </div>
              )}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="quick">
        <button onClick={() => noSpend('今天無消費')}>🌿 今天沒花錢</button>
        <button onClick={() => { setText('忍住 '); inputRef.current?.focus(); }}>✋ 忍住了</button>
        <button onClick={() => { setText('想買 '); inputRef.current?.focus(); }}>🪺 想買</button>
        <button onClick={() => setTransfer(true)}>🔁 轉帳</button>
        <button onClick={() => go('tools')}>🔄 重複交易</button>
        <button onClick={() => go('memory')}>🧠 {pet.name}的記憶</button>
      </div>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} placeholder={hint} enterKeyHint="send" aria-label="記帳輸入" />
        <button ref={sendRef} className="send" type="submit" aria-label="送出" disabled={!text.trim()}>➤</button>
      </form>

      {edit && <TxEditor tx={edit} onClose={() => setEdit(null)} />}
      {transfer && <TransferForm onClose={() => setTransfer(false)} />}
    </div>
  );
}
