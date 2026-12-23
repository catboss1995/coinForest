import { getState, loggedDates, update, type State } from './store';
import { canPatchYesterday, FEATHER_PRICE, makeTreasure } from './adventure';
import { gainXp, rewardForLogging, type Reward } from './pet';
import { addDays, clamp, money, today, uid } from './utils';
import { say, voice } from './voice';

export const NEST_DAYS = 7;

/** Put saved money into the first unfinished savings goal, or the 亮晶晶存錢罐 when there is none. */
export function addToSavings(d: State, amount: number): { to: string; label: string; reached: boolean } {
  const g = d.goals.find((x) => !x.done);
  if (!g) {
    d.stash = (d.stash ?? 0) + amount;
    return { to: 'stash', label: '亮晶晶存錢罐', reached: false };
  }
  g.saved += amount;
  let reached = false;
  if (g.saved >= g.target) {
    g.done = true;
    reached = true;
    d.pet.coins += 100;
    d.pet.mood = 100;
  }
  return { to: g.id, label: `${g.icon} ${g.name}`, reached };
}

/** Take money back out when a 忍住了 entry or a nest decision is undone. */
export function takeFromSavings(d: State, to: string | undefined, amount: number) {
  if (!to) return;
  if (to === 'stash') {
    d.stash = Math.max(0, (d.stash ?? 0) - amount);
    return;
  }
  const g = d.goals.find((x) => x.id === to);
  if (g) g.saved = Math.max(0, g.saved - amount);
}

export function monthResisted(s: State, month = today().slice(0, 7)) {
  const list = (s.resisted ?? []).filter((r) => r.date.startsWith(month));
  return { count: list.length, total: list.reduce((a, r) => a + r.amount, 0) };
}

export interface ResistResult {
  reply: string;
  gained: number;
  leveled: boolean;
  back: Reward['back'];
}

/** 「忍住 手搖 60」: record what you didn't buy and save the money. */
export function resist(items: { item: string; amount: number; category: string }[]): ResistResult {
  let out: ResistResult = { reply: '', gained: 0, leveled: false, back: undefined };
  update((d) => {
    const v = voice(d.settings.personality);
    const total = items.reduce((a, i) => a + i.amount, 0);
    const where = addToSavings(d, total);
    for (const it of items) {
      d.resisted.push({ id: uid(), item: it.item, amount: it.amount, category: it.category, date: today(), createdAt: Date.now(), to: where.to });
    }
    if (d.resisted.length > 2000) d.resisted = d.resisted.slice(-2000);
    const r = rewardForLogging(d, items.length);
    d.pet.mood = clamp(d.pet.mood + 6, 0, 100);
    const bonus = 5 * items.length;
    d.pet.coins += bonus;
    const lv = gainXp(d, 5 * items.length);
    const m = monthResisted(d);
    const parts: string[] = [];
    if (r.back) parts.push(r.back.text);
    parts.push(say(v.resisted(money(total))));
    parts.push(`💎 已放進「${where.label}」`);
    if (where.reached) parts.push('🎉 存錢目標達成！獲得 100 金幣');
    parts.push(v.resistedCount(m.count, money(m.total)));
    parts.push(r.firstToday ? `森林種下一棵新樹 🌱 +${r.coins + bonus} 🪙` : `+${r.coins + bonus} 🪙`);
    if (r.firstToday && r.streak > 0 && r.streak % 7 === 0) parts.push(`連續 ${r.streak} 天！獎勵 50 金幣 🎉`);
    if (r.levelUp || lv) parts.push(`✨ ${d.pet.name}升級了！`);
    out = { reply: parts.join('\n'), gained: r.coins + bonus + (where.reached ? 100 : 0), leveled: r.levelUp || lv, back: r.back };
  });
  return out;
}

export function undoResist(id: string) {
  update((d) => {
    const r = d.resisted.find((x) => x.id === id);
    if (!r) return;
    takeFromSavings(d, r.to, r.amount);
    d.resisted = d.resisted.filter((x) => x.id !== id);
  });
}

// ---------- 願望鳥巢 ----------

export function addWish(item: string, amount: number): string {
  let reply = '';
  update((d) => {
    d.nest.push({ id: uid(), item, amount, added: today() });
    reply = say(voice(d.settings.personality).wishAdd(item));
  });
  return reply;
}

export function wishReadyOn(added: string) {
  return addDays(added, NEST_DAYS);
}

export function daysLeft(added: string) {
  const ready = wishReadyOn(added);
  const t = today();
  if (t >= ready) return 0;
  let n = 0;
  for (let d = t; d < ready; d = addDays(d, 1)) n++;
  return n;
}

/** 不要了: the money goes to savings and the nest gives a rare treasure. */
export function skipWish(id: string): { text: string; icon?: string } {
  let res: { text: string; icon?: string } = { text: '' };
  update((d) => {
    const w = d.nest.find((x) => x.id === id);
    if (!w || w.decided) return;
    const v = voice(d.settings.personality);
    const where = addToSavings(d, w.amount);
    w.decided = 'skip';
    w.decidedOn = today();
    w.to = where.to;
    const full = daysLeft(w.added) === 0;
    const parts = [say(v.wishSkip(w.item, money(w.amount)))];
    parts.push(`💎 ${money(w.amount)} 放進「${where.label}」`);
    if (where.reached) parts.push('🎉 存錢目標達成！獲得 100 金幣');
    if (full) {
      const t = makeTreasure(w.item);
      d.finds.push(t);
      parts.push(`獲得稀有寶物：${t.icon} ${t.name}`);
      res.icon = t.icon;
    } else {
      parts.push('（守滿 7 天再放下，還會得到稀有寶物）');
    }
    d.pet.coins += full ? 30 : 10;
    d.pet.mood = clamp(d.pet.mood + 15, 0, 100);
    gainXp(d, full ? 20 : 8);
    parts.push(`+${full ? 30 : 10} 🪙`);
    res.text = parts.join('\n');
  });
  return res;
}

export function buyWish(id: string): string {
  let text = '';
  update((d) => {
    const w = d.nest.find((x) => x.id === id);
    if (!w || w.decided) return;
    const v = voice(d.settings.personality);
    const left = daysLeft(w.added);
    w.decided = 'buy';
    w.decidedOn = today();
    text = left > 0 ? say(v.wishEarly(w.item, left)) : say(v.wishBuy(w.item));
  });
  return text;
}

export function removeWish(id: string) {
  update((d) => {
    d.nest = d.nest.filter((x) => x.id !== id);
  });
}

// ---------- 羽毛 ----------

/** Spend coins on a 羽毛 to keep yesterday in the streak. */
export function patchYesterday(): string | null {
  const s = getState();
  if (!canPatchYesterday(loggedDates(s))) return '昨天不需要補喔';
  if (s.pet.coins < FEATHER_PRICE) return `金幣不夠，羽毛要 ${FEATHER_PRICE} 🪙`;
  update((d) => {
    d.pet.coins -= FEATHER_PRICE;
    d.patched.push(addDays(today(), -1));
    if (d.patched.length > 400) d.patched = d.patched.slice(-400);
  });
  return null;
}
