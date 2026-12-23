import { useSyncExternalStore } from 'react';
import { addDays, addMonths, toDate, today, uid } from './utils';

export type Kind = 'expense' | 'income' | 'transfer';

export interface Category {
  id: string; // also its display name
  icon: string;
  color: string;
  kind: 'expense' | 'income';
  keywords: string[];
}

export interface Wallet {
  id: string;
  name: string;
  type: 'cash' | 'credit' | 'bank';
  currency: string;
  initial: number;
}

export interface Tx {
  id: string;
  walletId: string;
  kind: Kind;
  item: string;
  amount: number;
  date: string;
  note: string;
  category: string;
  toWalletId?: string;
  createdAt: number;
  auto?: boolean; // created by a recurring rule; does not count toward streaks
}

export interface Rule {
  id: string;
  keyword: string;
  category: string;
  learned?: boolean;
}

export interface Recurring {
  id: string;
  walletId: string;
  kind: 'expense' | 'income';
  item: string;
  amount: number;
  category: string;
  freq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  next: string;
}

export interface Budget {
  id: string;
  category: string; // '*' = all expenses
  period: 'week' | 'month';
  amount: number;
}

export interface Goal {
  id: string;
  name: string;
  icon: string;
  target: number;
  saved: number;
  done?: boolean;
}

export interface Loan {
  id: string;
  person: string;
  direction: 'lend' | 'borrow';
  amount: number;
  date: string;
  note: string;
  settled: boolean;
}

export interface ChatMsg {
  id: string;
  from: 'me' | 'pet' | 'system';
  text: string;
  txIds?: string[];
  ts: number;
}

export interface PetState {
  name: string;
  fullness: number; // 0..100
  mood: number; // 0..100
  xp: number;
  coins: number;
  lastTick: number;
  accessory: string | null;
  owned: string[]; // shop item ids
  lastPet: number;
  gamesDate: string;
  gamesPlayed: number;
  rewardDates: string[]; // days that already gave the first-log bonus
  /** The day 墨墨 left on an adventure (no entries for a whole day), or null when home. */
  away: string | null;
  /** A find brought home that the user hasn't opened yet. */
  newFind: string | null;
}

/** 「忍住了」: something the user wanted but didn't buy. */
export interface Resisted {
  id: string;
  item: string;
  amount: number;
  category: string;
  date: string;
  createdAt: number;
  /** Where the money went: a goal id, or 'stash' for the 亮晶晶存錢罐. */
  to: string;
}

/** 願望鳥巢: a wish 墨墨 guards for 7 days before you decide. */
export interface Wish {
  id: string;
  item: string;
  amount: number;
  added: string; // YYYY-MM-DD
  decided?: 'skip' | 'buy';
  decidedOn?: string;
  /** Where the money went when skipped. */
  to?: string;
}

/** Something 墨墨 brought home from an adventure, or a treasure from the nest. */
export interface Find {
  id: string;
  icon: string;
  name: string;
  story: string;
  date: string;
  rare?: boolean;
}

export interface Placement {
  id: string;
  item: string;
  cell: number;
}

export interface Settings {
  autoLearn: boolean;
  petReplies: boolean;
  showBudget: boolean;
  defaultWallet: string;
  /** TWD per 1 unit of each foreign currency, used to convert foreign spending typed in chat. */
  fxRates: Record<string, number>;
  /** Overseas card fee added on top of converted foreign spending, in percent. */
  fxFee: number;
  /** Review cards (weekly / monthly) the user has closed, e.g. "week:2026-12-21". */
  dismissed: string[];
  /** How jelly-like the pet is: soft / normal / super. */
  bounce: 'soft' | 'normal' | 'super';
  /** How 墨墨 talks: 溫柔打氣 / 嘴砲吐槽 / 台式碎碎念. */
  personality: 'gentle' | 'roast' | 'nag';
  /** When the last backup file was made (ms), 0 = never. */
  lastBackup: number;
  /** When the backup reminder was last closed (ms). */
  backupNag: number;
}

export interface State {
  version: 1;
  onboarded: boolean;
  wallets: Wallet[];
  txs: Tx[];
  categories: Category[];
  rules: Rule[];
  recurring: Recurring[];
  budgets: Budget[];
  goals: Goal[];
  loans: Loan[];
  chat: ChatMsg[];
  pet: PetState;
  forest: Placement[];
  /** Days marked as 無消費日 (no spending), YYYY-MM-DD. */
  noSpend: string[];
  /** 「忍住了」 entries. */
  resisted: Resisted[];
  /** 願望鳥巢. */
  nest: Wish[];
  /** 冒險收藏 and nest treasures. */
  finds: Find[];
  /** 亮晶晶存錢罐: saved money waiting for a savings goal. */
  stash: number;
  /** Days kept in the streak with a 羽毛. */
  patched: string[];
  settings: Settings;
}

const C = (id: string, icon: string, color: string, keywords: string, kind: 'expense' | 'income' = 'expense'): Category => ({
  id,
  icon,
  color,
  kind,
  keywords: keywords.split(' ').filter(Boolean),
});

export const AI_SUB = 'AI 與數位訂閱';
const AI_SUB_KEYWORDS =
  '訂閱 月費 年費 claude chatgpt openai gemini copilot cursor midjourney perplexity api 儲值 token github vercel netlify 網域 主機 雲端 icloud google one dropbox notion canva adobe figma netflix spotify youtube premium disney kkbox apple music';

export const DEFAULT_FX: Record<string, number> = { USD: 32, JPY: 0.21, EUR: 34, HKD: 4.1, CNY: 4.4, KRW: 0.023, GBP: 41 };

export const DEFAULT_CATEGORIES: Category[] = [
  C('餐飲', '🍱', '#f28c38', '早餐 午餐 晚餐 宵夜 早午餐 點心 下午茶 飯 麵 便當 咖啡 飲料 奶茶 手搖 茶 餐 吃 食 火鍋 燒肉 拉麵 壽司 披薩 漢堡 麥當勞 肯德基 摩斯 星巴克 小吃 水果 零食 甜點 蛋糕 麵包 外送 ubereats foodpanda 超商'),
  C('交通', '🚗', '#4a90d9', '加油 油錢 捷運 公車 客運 高鐵 台鐵 火車 計程車 小黃 uber 停車 機票 悠遊卡 一卡通 etc 過路費 機車 保養 洗車 youbike 共享'),
  C('購物', '🛍️', '#d96ba0', '購物 衣服 褲子 鞋 包包 外套 網購 蝦皮 momo pchome 淘寶 化妝 保養品 3c 手機 耳機 電腦 飾品'),
  C('娛樂', '🎮', '#9b6bd9', '電影 遊戲 ktv 唱歌 演唱會 展覽 旅遊 住宿 飯店 門票 桌遊 健身 運動 球'),
  C('居家', '🏠', '#5aa469', '房租 租金 水費 電費 瓦斯 網路 電話費 管理費 傢俱 家電 房貸'),
  C('日用', '🧻', '#8aa3b5', '日用 衛生紙 洗髮 沐浴 牙膏 清潔 洗衣 全聯 家樂福 好市多 屈臣氏 康是美 雜貨'),
  C('醫療', '💊', '#e05d5d', '看醫生 醫院 診所 藥 掛號 牙醫 健檢 保險'),
  C('教育', '📚', '#c9a227', '書 課 補習 學費 課程 文具 考試 線上課'),
  C('社交', '🎁', '#e07b9b', '禮物 紅包 聚餐 請客 喜酒 份子 捐款'),
  C('寵物', '🐾', '#b07b4f', '寵物 飼料 貓砂 獸醫 罐罐'),
  C(AI_SUB, '🤖', '#5b6ee1', AI_SUB_KEYWORDS),
  C('其他', '📦', '#9e9e9e', ''),
  C('薪水', '💼', '#3f8f5f', '薪水 薪資 月薪 工資 打工', 'income'),
  C('獎金', '🎉', '#2fa37c', '獎金 年終 分紅 中獎 發票', 'income'),
  C('投資', '📈', '#2b7a9e', '股息 利息 股票 投資 基金 配息', 'income'),
  C('其他收入', '💰', '#6bbf59', '收入 退款 退費 賣 二手 零用錢', 'income'),
];

const DEFAULT_WALLET: Wallet = { id: 'w-main', name: '我的錢包', type: 'cash', currency: 'TWD', initial: 0 };

const initialState = (): State => ({
  version: 1,
  onboarded: false,
  wallets: [DEFAULT_WALLET],
  txs: [],
  categories: DEFAULT_CATEGORIES,
  rules: [],
  recurring: [],
  budgets: [],
  goals: [],
  loans: [],
  chat: [],
  pet: {
    name: '墨墨',
    fullness: 80,
    mood: 80,
    xp: 0,
    coins: 30,
    lastTick: Date.now(),
    accessory: null,
    owned: [],
    lastPet: 0,
    gamesDate: '',
    gamesPlayed: 0,
    rewardDates: [],
    away: null,
    newFind: null,
  },
  forest: [],
  noSpend: [],
  resisted: [],
  nest: [],
  finds: [],
  stash: 0,
  patched: [],
  settings: { autoLearn: true, petReplies: true, showBudget: true, defaultWallet: DEFAULT_WALLET.id, fxRates: { ...DEFAULT_FX }, fxFee: 1.5, dismissed: [], bounce: 'normal', personality: 'gentle', lastBackup: 0, backupNag: 0 },
});

/** Bring older saved data up to date (new settings, the AI subscription category). */
function migrate(s: State): State {
  const base = initialState();
  const out: State = {
    ...base,
    ...s,
    noSpend: s.noSpend ?? [],
    resisted: s.resisted ?? [],
    nest: s.nest ?? [],
    finds: s.finds ?? [],
    stash: s.stash ?? 0,
    patched: s.patched ?? [],
    pet: { ...base.pet, ...s.pet },
    settings: { ...base.settings, ...s.settings, fxRates: { ...DEFAULT_FX, ...(s.settings?.fxRates ?? {}) } },
  };
  if (!out.categories.some((c) => c.id === AI_SUB)) {
    const cats = out.categories.map((c) =>
      c.id === '娛樂' ? { ...c, keywords: c.keywords.filter((k) => !['netflix', 'spotify', '訂閱'].includes(k)) } : c,
    );
    const at = cats.findIndex((c) => c.id === '其他');
    cats.splice(at < 0 ? cats.length : at, 0, C(AI_SUB, '🤖', '#5b6ee1', AI_SUB_KEYWORDS));
    out.categories = cats;
  }
  // 墨墨 no longer starves: older saves that were hungry start from a comfortable level
  if (s.pet && !('away' in s.pet)) {
    out.pet.fullness = Math.max(out.pet.fullness, 50);
    out.pet.mood = Math.max(out.pet.mood, 50);
  }
  return out;
}

const KEY = 'coinforest:v1';

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      return migrate(JSON.parse(raw) as State);
    }
  } catch {
    /* ignore corrupt storage */
  }
  return initialState();
}

let state: State = load();
const listeners = new Set<() => void>();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('save failed', e);
  }
}

export function getState() {
  return state;
}

/** Mutate a deep copy of state, then persist + notify. */
export function update(fn: (draft: State) => void) {
  const draft = structuredClone(state);
  fn(draft);
  state = draft;
  save();
  listeners.forEach((l) => l());
}

export function replaceState(s: State) {
  state = migrate(s);
  save();
  listeners.forEach((l) => l());
}

export function resetState() {
  replaceState(initialState());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state));
}

// ---------- pet art (stored separately, can be large) ----------

export type ArtSlot = 'normal' | 'happy' | 'hungry' | 'sleepy' | 'eating';
export const ART_SLOTS: { id: ArtSlot; label: string }[] = [
  { id: 'normal', label: '一般' },
  { id: 'happy', label: '開心' },
  { id: 'hungry', label: '肚子餓' },
  { id: 'sleepy', label: '想睡' },
  { id: 'eating', label: '吃東西' },
];

const ART_KEY = 'coinforest:art';
let art: Partial<Record<ArtSlot, string>> = (() => {
  try {
    return JSON.parse(localStorage.getItem(ART_KEY) || '{}');
  } catch {
    return {};
  }
})();
const artListeners = new Set<() => void>();

export function setArt(slot: ArtSlot, dataUrl: string | null) {
  art = { ...art };
  if (dataUrl) art[slot] = dataUrl;
  else delete art[slot];
  try {
    localStorage.setItem(ART_KEY, JSON.stringify(art));
  } catch {
    alert('圖片太大，儲存失敗，請換一張小一點的圖。');
  }
  artListeners.forEach((l) => l());
}

export function useArt() {
  return useSyncExternalStore(
    (l) => {
      artListeners.add(l);
      return () => artListeners.delete(l);
    },
    () => art,
  );
}

export const getArt = () => art;

/** Replace all uploaded art at once (used by restore). */
export function replaceArt(next: Partial<Record<ArtSlot, string>>) {
  art = { ...next };
  try {
    localStorage.setItem(ART_KEY, JSON.stringify(art));
  } catch {
    /* too big: keep in memory for this session */
  }
  artListeners.forEach((l) => l());
}

// ---------- backup ----------

export interface BackupFile {
  app: 'coinforest';
  version: 2;
  savedAt: number;
  state: State;
  art: Partial<Record<ArtSlot, string>>;
}

/** Everything needed to move to a new phone: the data plus the pet you drew. */
export function makeBackup(): string {
  const now = Date.now();
  update((d) => {
    d.settings.lastBackup = now;
  });
  const file: BackupFile = { app: 'coinforest', version: 2, savedAt: now, state: getState(), art: getArt() };
  return JSON.stringify(file);
}

/** Accepts both the new backup file and the older one (plain state). Throws if it isn't a backup. */
export function restoreBackup(text: string): { savedAt?: number; txs: number } {
  const raw = JSON.parse(text);
  const isNew = raw && raw.app === 'coinforest' && raw.state;
  const s = (isNew ? raw.state : raw) as State;
  if (!s || !Array.isArray(s.txs) || !Array.isArray(s.wallets)) throw new Error('not a backup');
  replaceState(s);
  if (isNew && raw.art && typeof raw.art === 'object') replaceArt(raw.art);
  return { savedAt: isNew ? raw.savedAt : undefined, txs: s.txs.length };
}

// ---------- derived helpers ----------

export function walletBalance(s: State, walletId: string) {
  const w = s.wallets.find((x) => x.id === walletId);
  let bal = w?.initial ?? 0;
  for (const t of s.txs) {
    if (t.kind === 'expense' && t.walletId === walletId) bal -= t.amount;
    else if (t.kind === 'income' && t.walletId === walletId) bal += t.amount;
    else if (t.kind === 'transfer') {
      if (t.walletId === walletId) bal -= t.amount;
      if (t.toWalletId === walletId) bal += t.amount;
    }
  }
  return bal;
}

export function categoryOf(s: State, id: string) {
  return s.categories.find((c) => c.id === id) ?? { id, icon: '📦', color: '#9e9e9e', kind: 'expense' as const, keywords: [] };
}

export function loggedDates(s: State) {
  const set = new Set<string>();
  for (const t of s.txs) if (!t.auto) set.add(dateStr0(t.createdAt));
  for (const d of s.noSpend ?? []) set.add(d);
  for (const r of s.resisted ?? []) set.add(dateStr0(r.createdAt));
  for (const d of s.patched ?? []) set.add(d);
  return set;
}
const dateStr0 = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Consecutive days (ending today, or yesterday if nothing logged yet today) with at least one entry made. */
export function streak(s: State) {
  const days = loggedDates(s);
  let d = today();
  if (!days.has(d)) d = addDays(d, -1);
  let n = 0;
  while (days.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function periodRange(period: 'week' | 'month', ref = today()): [string, string] {
  if (period === 'month') {
    const start = ref.slice(0, 8) + '01';
    return [start, addDays(addMonths(start, 1), -1)];
  }
  const dow = (toDate(ref).getDay() + 6) % 7; // Monday=0
  const start = addDays(ref, -dow);
  return [start, addDays(start, 6)];
}

export function budgetStatus(s: State, b: Budget) {
  const [from, to] = periodRange(b.period);
  const spent = s.txs
    .filter((t) => t.kind === 'expense' && t.date >= from && t.date <= to && (b.category === '*' || t.category === b.category))
    .reduce((a, t) => a + t.amount, 0);
  return { spent, left: b.amount - spent, ratio: b.amount ? spent / b.amount : 0 };
}

/** Create transactions for any recurring entries that are due. Returns number created. */
export function runRecurring(): number {
  let created = 0;
  const t = today();
  const due = state.recurring.some((r) => r.next <= t);
  if (!due) return 0;
  update((s) => {
    for (const r of s.recurring) {
      let guard = 0;
      while (r.next <= t && guard++ < 400) {
        s.txs.push({
          id: uid(),
          walletId: r.walletId,
          kind: r.kind,
          item: r.item,
          amount: r.amount,
          date: r.next,
          note: '重複交易',
          category: r.category,
          createdAt: Date.now(),
          auto: true,
        });
        created++;
        r.next =
          r.freq === 'daily'
            ? addDays(r.next, 1)
            : r.freq === 'weekly'
              ? addDays(r.next, 7)
              : r.freq === 'monthly'
                ? addMonths(r.next, 1)
                : addMonths(r.next, 12);
      }
    }
  });
  return created;
}
