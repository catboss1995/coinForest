import { AI_SUB, walletBalance, type Recurring, type State } from '../store';
import { addDays, addMonths, today } from '../utils';

/** First day of the month `n` months after `ref`'s month, as YYYY-MM-01. */
export const monthStart = (ref: string, n = 0) => addMonths(ref.slice(0, 8) + '01', n);

/** What a 重複交易 costs (or brings in) in an average month. */
export function perMonth(r: Pick<Recurring, 'amount' | 'freq'>) {
  switch (r.freq) {
    case 'daily': return (r.amount * 365) / 12;
    case 'weekly': return (r.amount * 52) / 12;
    case 'yearly': return r.amount / 12;
    default: return r.amount;
  }
}

/** Still being paid in the month that starts on `m` (YYYY-MM-01). */
export const activeIn = (r: Recurring, m: string) => !r.until || r.until >= m;

export interface MonthPlan {
  month: string;
  income: number;
  fixed: number;
  /** income − fixed: what everyday spending can be without going backwards. */
  room: number;
  /** Fixed items that have ended by this month. */
  ended: Recurring[];
}

export function planFor(s: State, m: string): MonthPlan {
  let income = 0;
  let fixed = 0;
  const ended: Recurring[] = [];
  for (const r of s.recurring) {
    if (!activeIn(r, m)) {
      if (r.kind === 'expense') ended.push(r);
      continue;
    }
    if (r.kind === 'income') income += perMonth(r);
    else fixed += perMonth(r);
  }
  return { month: m, income, fixed, room: income - fixed, ended };
}

/** Money in TWD wallets right now (credit card wallets count as owed money). */
export function savings(s: State) {
  return s.wallets.filter((w) => w.currency === 'TWD').reduce((a, w) => a + walletBalance(s, w.id), 0);
}

/** Average monthly everyday spending (entries you logged yourself) over up to the last 90 days. */
export function recentSpend(s: State, ref = today()) {
  const from = addDays(ref, -89);
  const own = s.txs.filter((t) => t.kind === 'expense' && !t.auto && t.date >= from && t.date <= ref);
  if (!own.length) return { avg: 0, days: 0 };
  const first = own.reduce((a, t) => (t.date < a ? t.date : a), ref);
  const days = Math.max(14, Math.round((new Date(ref).getTime() - new Date(first).getTime()) / 864e5) + 1);
  const total = own.reduce((a, t) => a + t.amount, 0);
  return { avg: (total / days) * (365 / 12), days };
}

export interface SimMonth { month: string; net: number; balance: number }

/** 12 months ahead: each month's income − fixed − spend, and the balance after it. */
export function simulate(s: State, spend: number, start: number, ref = today()): SimMonth[] {
  let balance = start;
  return Array.from({ length: 12 }, (_, i) => {
    const m = monthStart(ref, i);
    const net = planFor(s, m).room - spend;
    balance += net;
    return { month: m, net, balance };
  });
}

/** Months until savings run out at the average shortfall, or null if there's no shortfall. */
export function runway(sim: SimMonth[], start: number) {
  const avg = sim.reduce((a, x) => a + x.net, 0) / sim.length;
  if (avg >= 0) return null;
  return Math.max(0, start) / -avg;
}

export const isSub = (r: Recurring) => r.kind === 'expense' && (r.category === AI_SUB || r.category === '娛樂');
