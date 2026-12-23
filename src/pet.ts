import { getState, update, streak, loggedDates, type PetState, type State, budgetStatus, categoryOf } from './store';
import { clamp, pick, today } from './utils';
import type { ArtSlot } from './store';
import { daysBetween, makeAdventure, shouldLeave } from './adventure';
import { say, voice } from './voice';

export const FULL_DECAY_PER_H = 2;
export const MOOD_DECAY_PER_H = 1.5;
/** Time alone never makes 墨墨 hungry or sad: it stops here and goes on an adventure instead. */
export const FULL_FLOOR = 45;
export const MOOD_FLOOR = 50;

export function level(xp: number) {
  return Math.floor(Math.sqrt(xp / 25)) + 1;
}
export function xpForLevel(lv: number) {
  return (lv - 1) * (lv - 1) * 25;
}
export function stage(lv: number) {
  if (lv >= 10) return { id: 2, name: '大大' };
  if (lv >= 5) return { id: 1, name: '少年' };
  return { id: 0, name: '寶寶' };
}

export function petMood(p: PetState, now = new Date()): ArtSlot {
  const h = now.getHours();
  if (p.fullness < 30) return 'hungry';
  if (h >= 23 || h < 6) return 'sleepy';
  if (p.mood >= 70) return 'happy';
  return 'normal';
}

/** Apply time-based decay. Call on app open and periodically. */
export function tickPet() {
  const p = getState().pet;
  const hours = (Date.now() - p.lastTick) / 3.6e6;
  if (hours < 0.05) return;
  update((s) => {
    const f = s.pet.fullness;
    const m = s.pet.mood;
    s.pet.fullness = clamp(f - hours * FULL_DECAY_PER_H, Math.min(f, FULL_FLOOR), 100);
    s.pet.mood = clamp(m - hours * MOOD_DECAY_PER_H, Math.min(m, MOOD_FLOOR), 100);
    s.pet.lastTick = Date.now();
    const leave = shouldLeave(s, loggedDates(s));
    if (leave) s.pet.away = leave;
  });
}

export function gainXp(s: State, n: number): boolean {
  const before = level(s.pet.xp);
  s.pet.xp += n;
  return level(s.pet.xp) > before;
}

export interface Reward {
  coins: number;
  firstToday: boolean;
  levelUp: boolean;
  streak: number;
  /** Set when 墨墨 just came home from an adventure. */
  back?: { text: string; icon: string };
}

/** Logging brings 墨墨 home with a story and a souvenir. Call inside update(). */
function comeHome(s: State): Reward['back'] {
  if (!s.pet.away) return undefined;
  const days = Math.max(1, daysBetween(s.pet.away, today()));
  const f = makeAdventure(s.pet.name, days);
  s.finds.push(f);
  if (s.finds.length > 500) s.finds = s.finds.slice(-500);
  s.pet.away = null;
  s.pet.newFind = f.id;
  s.pet.mood = clamp(s.pet.mood + 10, 0, 100);
  const v = voice(s.settings.personality);
  return { text: `${say(v.back(s.pet.name))}\n🎒 ${f.story}`, icon: f.icon };
}

/** Called inside an update() after transactions are added. */
export function rewardForLogging(s: State, count: number): Reward {
  const back = comeHome(s);
  const t = today();
  const firstToday = !s.pet.rewardDates.includes(t);
  let coins = Math.min(count, 5) * 3;
  if (firstToday) {
    s.pet.rewardDates.push(t);
    if (s.pet.rewardDates.length > 400) s.pet.rewardDates = s.pet.rewardDates.slice(-400);
    coins += 15;
  }
  const st = streak(s);
  if (firstToday && st > 0 && st % 7 === 0) coins += 50;
  s.pet.coins += coins;
  s.pet.mood = clamp(s.pet.mood + 4 * count, 0, 100);
  const levelUp = gainXp(s, 10 * Math.min(count, 5));
  return { coins, firstToday, levelUp, streak: st, back };
}

/** Mark today as a 無消費日. Returns what the pet says. */
export function markNoSpend(): string {
  const t = today();
  const s = getState();
  const name = s.pet.name;
  const v = voice(s.settings.personality);
  const spentToday = s.txs.some((x) => x.kind === 'expense' && x.date === t && !x.auto);
  if (spentToday) return `今天已經有記到支出了喔～如果是記錯，可以到明細刪掉再按一次 🌿`;
  if (s.noSpend.includes(t)) return `今天已經是無消費日了，${name}都記得 🌿`;
  let reply = '';
  update((d) => {
    d.noSpend.push(t);
    if (d.noSpend.length > 800) d.noSpend = d.noSpend.slice(-800);
    const r = rewardForLogging(d, 0);
    d.pet.mood = clamp(d.pet.mood + 8, 0, 100);
    const levelUp = gainXp(d, 10);
    const monthKey = t.slice(0, 7);
    const count = d.noSpend.filter((x) => x.startsWith(monthKey)).length;
    const parts: string[] = [];
    if (r.back) parts.push(r.back.text);
    parts.push(say(v.noSpend(name)), `這個月第 ${count} 個無消費日。`);
    if (r.coins) parts.push(r.firstToday ? `森林種下一棵新樹 🌱 +${r.coins} 🪙` : `+${r.coins} 🪙`);
    if (r.firstToday && r.streak > 0 && r.streak % 7 === 0) parts.push(`連續 ${r.streak} 天！獎勵 50 金幣 🎉`);
    if (levelUp || r.levelUp) parts.push(`✨ ${name}升級了！現在是 Lv.${level(d.pet.xp)}`);
    reply = parts.join('\n');
  });
  return reply;
}

export const FOODS = [
  { id: 'nuts', name: '堅果', icon: '🥜', price: 5, full: 15, mood: 2 },
  { id: 'berry', name: '藍莓', icon: '🫐', price: 12, full: 30, mood: 6 },
  { id: 'fries', name: '薯條', icon: '🍟', price: 25, full: 45, mood: 15 },
  { id: 'cake', name: '森林蛋糕', icon: '🍰', price: 40, full: 60, mood: 30 },
];

export function feed(foodId: string): string | null {
  const f = FOODS.find((x) => x.id === foodId)!;
  const s = getState();
  if (s.pet.coins < f.price) return '金幣不夠喔，去記帳或玩小遊戲賺一點吧！';
  if (s.pet.fullness >= 98) return `${s.pet.name}已經吃不下了～`;
  update((d) => {
    d.pet.coins -= f.price;
    d.pet.fullness = clamp(d.pet.fullness + f.full, 0, 100);
    d.pet.mood = clamp(d.pet.mood + f.mood, 0, 100);
    gainXp(d, 2);
  });
  return null;
}

/** Tapping the pet: small mood boost, rate-limited. */
export function petThePet(): boolean {
  const s = getState();
  if (Date.now() - s.pet.lastPet < 60_000) return false;
  update((d) => {
    d.pet.mood = clamp(d.pet.mood + 3, 0, 100);
    d.pet.lastPet = Date.now();
  });
  return true;
}

export const MAX_REWARDED_GAMES = 5;

export function gameReward(coins: number): { coins: number; capped: boolean } {
  const t = today();
  const s = getState();
  const played = s.pet.gamesDate === t ? s.pet.gamesPlayed : 0;
  const capped = played >= MAX_REWARDED_GAMES;
  const got = capped ? 0 : Math.max(0, Math.round(coins));
  update((d) => {
    d.pet.gamesDate = t;
    d.pet.gamesPlayed = played + 1;
    d.pet.coins += got;
    d.pet.mood = clamp(d.pet.mood + 12, 0, 100);
    d.pet.fullness = clamp(d.pet.fullness - 5, 0, 100);
    gainXp(d, 5);
  });
  return { coins: got, capped };
}

// ---------- what the pet says ----------

export function greeting(s: State): string {
  const p = s.pet;
  const v = voice(s.settings.personality).hello;
  const m = petMood(p);
  const h = new Date().getHours();
  if (m === 'hungry') return pick(v.hungry);
  if (m === 'sleepy') return pick(v.sleepy);
  const st = streak(s);
  if (st >= 3 && Math.random() < 0.4) return v.streak(st);
  if (h < 11) return pick(v.morning);
  if (h < 14) return pick(v.noon);
  if (h < 18) return pick(v.afternoon);
  return pick(v.evening);
}

export function replyForTx(s: State, items: { item: string; amount: number; kind: string; category: string }[], r: Reward): string {
  const p = s.pet;
  const v = voice(s.settings.personality);
  const parts: string[] = [];
  if (r.back) parts.push(r.back.text);
  const first = items[0];
  const cat = categoryOf(s, first.category);
  if (items.length > 1) parts.push(pick(v.many(items.length)));
  else if (first.kind === 'income') parts.push(pick(v.income(cat.id, cat.icon)));
  else parts.push(pick(v.cat[first.category] ?? v.catDefault));
  if (s.settings.showBudget) {
    const b = s.budgets.find((b) => b.category === first.category) ?? s.budgets.find((b) => b.category === '*');
    if (b && first.kind === 'expense') {
      const st = budgetStatus(s, b);
      const label = b.category === '*' ? '總預算' : `${b.category}預算`;
      if (st.left < 0) parts.push(`⚠️ ${v.budgetOver(label, Math.round(-st.left))}`);
      else if (st.ratio > 0.8) parts.push(v.budgetLow(label, Math.round(st.left)));
      else parts.push(v.budgetOk(label, Math.round(st.left)));
    }
  }
  if (r.firstToday) parts.push(`今天第一筆！森林種下一棵新樹 🌱 +${r.coins} 🪙`);
  else parts.push(`+${r.coins} 🪙`);
  if (r.firstToday && r.streak > 0 && r.streak % 7 === 0) parts.push(`連續 ${r.streak} 天！獎勵 50 金幣 🎉`);
  if (r.levelUp) parts.push(`✨ ${p.name}升級了！現在是 Lv.${level(p.xp)}`);
  return parts.join('\n');
}
