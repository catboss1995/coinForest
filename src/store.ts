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
  /** Shown on each entry it creates, e.g. which card pays it. */
  note?: string;
  /** Date of the last payment (e.g. the final loan instalment). Nothing is logged after it. */
  until?: string;
}

export interface Budget {
  id: string;
  category: string; // '*' = all expenses, '*var' = everyday spending (leaves out 重複交易)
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

/** 理財 page: which cards the user holds and what they ticked off. Kept on this device only. */
export interface MoneyState {
  cards: string[];
  cubeLevel: 1 | 2 | 3;
  /** Setup steps ticked off, as "cardId:index". */
  done: string[];
  /** Monthly everyday spending picked on the plan, 0 = not picked yet. */
  spend: number;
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
  money: MoneyState;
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
  money: { cards: [], cubeLevel: 1, done: [], spend: 0 },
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
    money: { ...base.money, ...(s.money ?? {}) },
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
  if (raw && raw.kind === 'import') throw new Error('import file, not a backup');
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

/** Budget over everyday spending: every expense except the ones 重複交易 logs by itself. */
export const VAR_BUDGET = '*var';

export function budgetLabel(b: Budget) {
  return b.category === '*' ? '總預算' : b.category === VAR_BUDGET ? '變動支出預算' : `${b.category}預算`;
}

/** The budget that covers all spending, if any (總預算 first, then 變動支出). */
export function totalBudget(s: State, period?: Budget['period']) {
  const ok = (b: Budget) => !period || b.period === period;
  return s.budgets.find((b) => b.category === '*' && ok(b)) ?? s.budgets.find((b) => b.category === VAR_BUDGET && ok(b));
}

function budgetCovers(b: Budget, t: Tx) {
  if (b.category === '*') return true;
  if (b.category === VAR_BUDGET) return !t.auto;
  return t.category === b.category;
}

export function budgetStatus(s: State, b: Budget) {
  const [from, to] = periodRange(b.period);
  const spent = s.txs
    .filter((t) => t.kind === 'expense' && t.date >= from && t.date <= to && budgetCovers(b, t))
    .reduce((a, t) => a + t.amount, 0);
  return { spent, left: b.amount - spent, ratio: b.amount ? spent / b.amount : 0 };
}

/** Create transactions for any recurring entries that are due. Returns number created. */
export function runRecurring(): number {
  let created = 0;
  const t = today();
  const due = state.recurring.some((r) => r.next <= t && (!r.until || r.next <= r.until));
  if (!due) return 0;
  update((s) => {
    for (const r of s.recurring) {
      let guard = 0;
      while (r.next <= t && (!r.until || r.next <= r.until) && guard++ < 400) {
        s.txs.push({
          id: uid(),
          walletId: r.walletId,
          kind: r.kind,
          item: r.item,
          amount: r.amount,
          date: r.next,
          note: r.note ? `重複交易 · ${r.note}` : '重複交易',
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

/* ------------------------------------------------------------------ */
/* 匯入設定檔: adds budgets, goals, 重複交易, 借貸 and entries without  */
/* touching anything already in the app.                              */
/* ------------------------------------------------------------------ */

export interface ImportBudget extends Omit<Budget, 'id'> { label?: string }
export interface ImportRecurring extends Omit<Recurring, 'id' | 'walletId' | 'next'> {
  /** Next date when the file knows it; otherwise the user picks one. */
  next?: string;
  /** What the source says about the date, shown when next is missing. */
  hint?: string;
}
export type ImportGoal = Pick<Goal, 'name' | 'icon' | 'target' | 'saved'>;
export type ImportLoan = Omit<Loan, 'id' | 'settled'>;
export type ImportTx = Pick<Tx, 'item' | 'amount' | 'date' | 'note' | 'category'> & { kind: 'expense' | 'income' };

export interface ImportFile {
  app: 'coinforest';
  kind: 'import';
  version: 1;
  title?: string;
  budgets: ImportBudget[];
  goals: ImportGoal[];
  recurring: ImportRecurring[];
  loans: ImportLoan[];
  txs: ImportTx[];
}

const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isAmt = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1e10;
const isStr = (v: unknown, max = 200): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const optStr = (v: unknown, max = 300) => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, 500) : []);

/** Returns null when the text isn't an import file. Throws when it is one but is broken. */
export function parseImport(text: string): ImportFile | null {
  let raw: any;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || raw.app !== 'coinforest' || raw.kind !== 'import') return null;
  if (raw.version !== 1) throw new Error('unknown import version');
  const f: ImportFile = { app: 'coinforest', kind: 'import', version: 1, title: optStr(raw.title, 80) || undefined, budgets: [], goals: [], recurring: [], loans: [], txs: [] };
  for (const b of list(raw.budgets)) {
    if (!isStr(b?.category, 40) || !['week', 'month'].includes(b.period) || !isAmt(b.amount)) continue;
    f.budgets.push({ category: b.category, period: b.period, amount: b.amount, label: optStr(b.label, 80) || undefined });
  }
  for (const g of list(raw.goals)) {
    if (!isStr(g?.name, 40) || !isAmt(g.target)) continue;
    f.goals.push({ name: g.name, icon: isStr(g.icon, 8) ? g.icon : '🎯', target: g.target, saved: typeof g.saved === 'number' && g.saved >= 0 ? g.saved : 0 });
  }
  for (const r of list(raw.recurring)) {
    if (!isStr(r?.item, 60) || !isAmt(r.amount) || !['expense', 'income'].includes(r.kind) || !['daily', 'weekly', 'monthly', 'yearly'].includes(r.freq)) continue;
    f.recurring.push({ kind: r.kind, item: r.item, amount: r.amount, category: optStr(r.category, 40), freq: r.freq, next: isDate(r.next) ? r.next : undefined, hint: optStr(r.hint, 80) || undefined, note: optStr(r.note, 80) || undefined, until: isDate(r.until) ? r.until : undefined });
  }
  for (const l of list(raw.loans)) {
    if (!isStr(l?.person, 40) || !isAmt(l.amount) || !['lend', 'borrow'].includes(l.direction) || !isDate(l.date)) continue;
    f.loans.push({ person: l.person, direction: l.direction, amount: l.amount, date: l.date, note: optStr(l.note, 120) });
  }
  for (const t of list(raw.txs)) {
    if (!isStr(t?.item, 80) || !isAmt(t.amount) || !['expense', 'income'].includes(t.kind) || !isDate(t.date)) continue;
    f.txs.push({ kind: t.kind, item: t.item, amount: t.amount, date: t.date, note: optStr(t.note, 120), category: optStr(t.category, 40) });
  }
  if (!f.budgets.length && !f.goals.length && !f.recurring.length && !f.loans.length && !f.txs.length) throw new Error('empty import');
  return f;
}

/** Which items the app already has, so they aren't added twice. */
export function importDupes(s: State, f: ImportFile) {
  return {
    goals: f.goals.map((g) => s.goals.some((x) => x.name === g.name)),
    recurring: f.recurring.map((r) => s.recurring.some((x) => x.item === r.item && x.amount === r.amount && x.kind === r.kind)),
    loans: f.loans.map((l) => s.loans.some((x) => x.person === l.person && x.amount === l.amount && x.direction === l.direction)),
    txs: f.txs.map((t) => s.txs.some((x) => x.date === t.date && x.item === t.item && x.amount === t.amount && x.kind === t.kind)),
  };
}

export interface ImportPick {
  /** Index into budgets, or -1 for none. */
  budget: number;
  goals: boolean[];
  /** The next date for each 重複交易, or null to leave it out. */
  recurring: (string | null)[];
  loans: boolean[];
  txs: boolean;
}

export function applyImport(f: ImportFile, pick: ImportPick) {
  const n = { budget: 0, goals: 0, recurring: 0, loans: 0, txs: 0 };
  update((s) => {
    const dup = importDupes(s, f);
    const wallet = s.wallets.some((w) => w.id === s.settings.defaultWallet) ? s.settings.defaultWallet : s.wallets[0]?.id ?? DEFAULT_WALLET.id;
    const cat = (id: string, kind: 'expense' | 'income') =>
      s.categories.some((c) => c.id === id && c.kind === kind) ? id : kind === 'income' ? '其他收入' : '其他';
    const b = f.budgets[pick.budget];
    if (b) {
      const category = b.category === '*' || b.category === VAR_BUDGET ? b.category : cat(b.category, 'expense');
      s.budgets = s.budgets.filter((x) => !(x.category === category && x.period === b.period));
      s.budgets.push({ id: uid(), category, period: b.period, amount: b.amount });
      n.budget = 1;
    }
    f.goals.forEach((g, i) => {
      if (!pick.goals[i] || dup.goals[i]) return;
      s.goals.push({ id: uid(), ...g });
      n.goals++;
    });
    const t0 = today();
    f.recurring.forEach((r, i) => {
      const next = pick.recurring[i];
      if (!next || !isDate(next) || next < t0 || dup.recurring[i]) return;
      s.recurring.push({ id: uid(), walletId: wallet, kind: r.kind, item: r.item, amount: r.amount, category: cat(r.category, r.kind), freq: r.freq, next, ...(r.note ? { note: r.note } : {}), ...(r.until ? { until: r.until } : {}) });
      n.recurring++;
    });
    f.loans.forEach((l, i) => {
      if (!pick.loans[i] || dup.loans[i]) return;
      s.loans.push({ id: uid(), ...l, settled: false });
      n.loans++;
    });
    if (pick.txs) {
      f.txs.forEach((t, i) => {
        if (dup.txs[i]) return;
        s.txs.push({ id: uid(), walletId: wallet, kind: t.kind, item: t.item, amount: t.amount, date: t.date, note: t.note, category: cat(t.category, t.kind), createdAt: toDate(t.date).getTime() + 12 * 3600e3 });
        n.txs++;
      });
    }
  });
  return n;
}
