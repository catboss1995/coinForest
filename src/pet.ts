import { getState, update, streak, type PetState, type State, budgetStatus, categoryOf } from './store';
import { clamp, pick, today } from './utils';
import type { ArtSlot } from './store';

export const FULL_DECAY_PER_H = 2; // 100 → 0 in ~2 days
export const MOOD_DECAY_PER_H = 1.5;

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
    s.pet.fullness = clamp(s.pet.fullness - hours * FULL_DECAY_PER_H, 0, 100);
    s.pet.mood = clamp(s.pet.mood - hours * MOOD_DECAY_PER_H * (s.pet.fullness < 30 ? 2 : 1), 0, 100);
    s.pet.lastTick = Date.now();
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
}

/** Called inside an update() after transactions are added. */
export function rewardForLogging(s: State, count: number): Reward {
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
  return { coins, firstToday, levelUp, streak: st };
}

/** Mark today as a 無消費日. Returns what the pet says. */
export function markNoSpend(): string {
  const t = today();
  const s = getState();
  const name = s.pet.name;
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
    const parts = [
      pick(['一毛都沒花，好厲害！存錢罐笑開了 🐷', '無消費日達成！省下來的都是未來的自己的 ✨', `今天零支出，${name}幫你在森林種一棵安靜的小樹 🌿`]),
      `這個月第 ${count} 個無消費日。`,
    ];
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
  const m = petMood(p);
  const h = new Date().getHours();
  if (m === 'hungry') return pick(['肚子咕嚕咕嚕叫…可以給我一點堅果嗎？', '好餓喔～記個帳換點吃的吧！']);
  if (m === 'sleepy') return pick(['呼…好睏…', 'Zzz… 明天也要記帳喔…']);
  const st = streak(s);
  if (st >= 3 && Math.random() < 0.4) return `我們已經連續記帳 ${st} 天了！森林越來越茂密 🌳`;
  if (h < 11) return pick(['早安！今天的早餐吃什麼？', '早安～新的一天，一起把錢顧好！']);
  if (h < 14) return pick(['午餐記了嗎？', '中午好！吃飽才有力氣存錢～']);
  if (h < 18) return pick(['下午茶時間？記得記帳喔～', '今天花了什麼呢？']);
  return pick(['今天辛苦了！花了什麼跟我說說？', '晚上好～睡前記一下帳吧！', '你今天花了什麼？']);
}

export function replyForTx(s: State, items: { item: string; amount: number; kind: string; category: string }[], r: Reward): string {
  const p = s.pet;
  const parts: string[] = [];
  const first = items[0];
  const cat = categoryOf(s, first.category);
  if (items.length > 1) parts.push(pick([`一次記了 ${items.length} 筆，好有效率！`, `${items.length} 筆都收好了～`]));
  else if (first.kind === 'income') parts.push(pick([`有收入耶！${cat.icon} 森林要長出新芽了～`, `賺錢辛苦了！我幫你收進「${cat.id}」囉。`]));
  else {
    const lines: Record<string, string[]> = {
      餐飲: ['吃飽飽才有精神！', '好好吃的樣子…可以分我一口嗎？', '記下來了，下次也帶我去吃！'],
      交通: ['出門平安～已放進交通。', '移動也是一筆開銷呢，記好了！'],
      購物: ['買了新東西！是需要還是想要呢？😉', '購物記下來了，記得留點給存錢罐～'],
      娛樂: ['適度娛樂很重要！', '玩得開心最重要～'],
      居家: ['家是最溫暖的地方 🏠', '固定開銷記好了！要不要設成重複交易？'],
    };
    parts.push(pick(lines[first.category] ?? ['記下來了！', '收到～已經幫你分類好。', '好的，記好囉！']));
  }
  if (s.settings.showBudget) {
    const b = s.budgets.find((b) => b.category === first.category) ?? s.budgets.find((b) => b.category === '*');
    if (b && first.kind === 'expense') {
      const st = budgetStatus(s, b);
      const label = b.category === '*' ? '總預算' : `${b.category}預算`;
      if (st.left < 0) parts.push(`⚠️ ${label}已經超出 ${Math.round(-st.left)} 元了…`);
      else if (st.ratio > 0.8) parts.push(`${label}只剩 ${Math.round(st.left)} 元，要省一點喔！`);
      else parts.push(`${label}還剩 ${Math.round(st.left)} 元。`);
    }
  }
  if (r.firstToday) parts.push(`今天第一筆！森林種下一棵新樹 🌱 +${r.coins} 🪙`);
  else parts.push(`+${r.coins} 🪙`);
  if (r.firstToday && r.streak > 0 && r.streak % 7 === 0) parts.push(`連續 ${r.streak} 天！獎勵 50 金幣 🎉`);
  if (r.levelUp) parts.push(`✨ ${p.name}升級了！現在是 Lv.${level(p.xp)}`);
  return parts.join('\n');
}
