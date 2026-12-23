import type { Category, Rule, State } from './store';
import { addDays, today } from './utils';

export interface ParsedItem {
  item: string;
  amount: number;
  kind: 'expense' | 'income';
  category: string;
  date: string;
  note?: string;
}

/** Words people type for foreign currencies → ISO code. */
const CUR_WORDS: [RegExp, string][] = [
  [/US\$|USD|美金|美元|鎂/i, 'USD'],
  [/JPY|日幣|日圓|日元|円/i, 'JPY'],
  [/EUR|歐元|€/i, 'EUR'],
  [/HKD|港幣|港元/i, 'HKD'],
  [/CNY|RMB|人民幣/i, 'CNY'],
  [/KRW|韓元|韓幣|₩/i, 'KRW'],
  [/GBP|英鎊|£/i, 'GBP'],
];

function detectCurrency(seg: string): { cur: string; rest: string } | null {
  for (const [re, cur] of CUR_WORDS) if (re.test(seg)) return { cur, rest: seg.replace(re, ' ') };
  return null;
}

/** Convert a foreign amount into the wallet's currency, adding the overseas fee. */
export function convertForeign(amount: number, cur: string, walletCur: string, rates: Record<string, number>, feePct: number) {
  if (cur === walletCur) return null;
  const toTwd = cur === 'TWD' ? 1 : rates[cur];
  const walletRate = walletCur === 'TWD' ? 1 : rates[walletCur];
  if (!toTwd || !walletRate) return null;
  const fee = cur === 'TWD' ? 0 : feePct;
  const value = Math.round(((amount * toTwd * (1 + fee / 100)) / walletRate) * 100) / 100;
  const shown = walletCur === 'TWD' ? Math.round(value) : value;
  const note = `原 ${amount} ${cur}，匯率約 ${toTwd}${fee ? `，含 ${fee}% 海外手續費` : ''}`;
  return { amount: shown, note };
}

const CN_NUM: Record<string, number> = { 零: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

/** Parse amounts like "300", "1,200", "1.5k", "2萬", "3千", "五百" */
function parseAmount(seg: string): { amount: number; rest: string } | null {
  const m = seg.match(/(\d+(?:\.\d+)?)\s*(k|K|千|萬|w|W)?\s*(元|塊|圓|dollars?)?/);
  if (m) {
    let v = parseFloat(m[1]);
    const unit = m[2];
    if (unit === 'k' || unit === 'K' || unit === '千') v *= 1000;
    if (unit === '萬' || unit === 'w' || unit === 'W') v *= 10000;
    return { amount: Math.round(v * 100) / 100, rest: seg.replace(m[0], ' ') };
  }
  const c = seg.match(/([一二兩三四五六七八九])\s*(千|百)(?:([一二三四五六七八九])\s*(百|十)?)?\s*(元|塊)?/);
  if (c) {
    let v = CN_NUM[c[1]] * (c[2] === '千' ? 1000 : 100);
    if (c[3]) v += CN_NUM[c[3]] * (c[4] === '十' ? 10 : c[2] === '千' ? 100 : 10);
    return { amount: v, rest: seg.replace(c[0], ' ') };
  }
  return null;
}

const INCOME_HINT = /(收入|薪水|薪資|獎金|年終|紅利|股息|利息|退款|退費|中獎|賺|收到|進帳|入帳|領)/;

function detectDate(text: string): { date: string; rest: string } {
  const t = today();
  const table: [RegExp, string][] = [
    [/大前天/, addDays(t, -3)],
    [/前天/, addDays(t, -2)],
    [/昨天|昨日|昨晚/, addDays(t, -1)],
    [/今天|今日/, t],
  ];
  for (const [re, d] of table) if (re.test(text)) return { date: d, rest: text.replace(re, ' ') };
  const m = text.match(/(\d{1,2})[\/月](\d{1,2})[日號]?/);
  if (m) {
    const y = t.slice(0, 4);
    const d = `${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
    return { date: d > t ? `${+y - 1}${d.slice(4)}` : d, rest: text.replace(m[0], ' ') };
  }
  return { date: t, rest: text };
}

export function categorize(item: string, kind: 'expense' | 'income', cats: Category[], rules: Rule[]): string {
  const low = item.toLowerCase();
  // user rules win, longest keyword first
  const r = [...rules].sort((a, b) => b.keyword.length - a.keyword.length).find((r) => low.includes(r.keyword.toLowerCase()));
  if (r && cats.some((c) => c.id === r.category)) return r.category;
  let best: { id: string; len: number } | null = null;
  for (const c of cats) {
    if (c.kind !== kind) continue;
    for (const k of c.keywords) {
      if (k && low.includes(k.toLowerCase()) && (!best || k.length > best.len)) best = { id: c.id, len: k.length };
    }
  }
  if (best) return best.id;
  return kind === 'income' ? '其他收入' : '其他';
}

/** "晚餐 300, 購物 1000" → two items. Returns [] if no amount found. */
export function parseEntry(text: string, s: State, walletCur = 'TWD'): ParsedItem[] {
  const { date, rest } = detectDate(text);
  const segs = rest
    .replace(/(\d),(\d{3})/g, '$1$2')
    .split(/[,，、;；\n]|\s+和\s+|\s+還有\s+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const out: ParsedItem[] = [];
  for (const seg of segs) {
    const forceIncome = /^\+/.test(seg);
    const fx = detectCurrency(seg);
    const a = parseAmount((fx ? fx.rest : seg).replace(/^[+-]/, ''));
    if (!a || a.amount <= 0) continue;
    let item = a.rest.replace(/[$＄]|NT|TWD/gi, '').replace(/\s+/g, ' ').trim();
    let amount = a.amount;
    let note: string | undefined;
    if (fx) {
      const c = convertForeign(a.amount, fx.cur, walletCur, s.settings.fxRates ?? {}, s.settings.fxFee ?? 0);
      if (c) {
        amount = c.amount;
        note = c.note;
      }
    }
    const kind: 'expense' | 'income' = forceIncome || INCOME_HINT.test(item) ? 'income' : 'expense';
    if (!item) item = kind === 'income' ? '收入' : '支出';
    out.push({ item, amount, kind, category: categorize(item, kind, s.categories, s.rules), date, note });
  }
  return out;
}

/** Recognise teaching sentences like "加油歸類為交通" / "星巴克 屬於 餐飲" / "房租 -> 居家". */
export function parseRule(text: string, cats: Category[]): { keyword: string; category: string } | null {
  const m = text.match(/^(.+?)\s*(?:歸類為|歸類到|歸到|分類為|分到|屬於|算是|算|是|=>|->|→)\s*(.+?)(?:類別?)?[。.!！]?$/);
  if (!m) return null;
  let keyword = m[1].replace(/^(把|將|讓)/, '').replace(/(都|一律|始終|永遠|總是)$/, '').trim();
  const catName = m[2].replace(/(類別|類)$/, '').trim();
  const cat = cats.find((c) => c.id === catName) ?? cats.find((c) => catName.includes(c.id) || c.id.includes(catName));
  if (!keyword || !cat) return null;
  keyword = keyword.replace(/[「」"']/g, '');
  return { keyword, category: cat.id };
}
