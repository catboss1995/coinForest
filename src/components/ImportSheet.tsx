import { useMemo, useState } from 'react';
import { Sheet } from './ui';
import { applyImport, categoryOf, getState, importDupes, useStore, VAR_BUDGET, type ImportFile } from '../store';
import { money, prettyDate, today } from '../utils';

const FREQ: Record<string, string> = { daily: '每天', weekly: '每週', monthly: '每月', yearly: '每年' };

function budgetName(category: string) {
  return category === '*' ? '全部支出' : category === VAR_BUDGET ? '變動支出' : category;
}

/** Preview of an import file: the user ticks what to add, nothing already in the app changes. */
export default function ImportSheet({ file, onClose, toast }: { file: ImportFile; onClose: () => void; toast: (s: string) => void }) {
  const s = useStore((s) => s);
  const dup = useMemo(() => importDupes(getState(), file), [file]);
  const t0 = today();
  const [budget, setBudget] = useState(-1);
  const [goals, setGoals] = useState(() => file.goals.map((_, i) => !dup.goals[i]));
  const [dates, setDates] = useState(() => file.recurring.map((r) => (r.next && r.next >= t0 ? r.next : '')));
  const [recOn, setRecOn] = useState(() => file.recurring.map((r, i) => !dup.recurring[i] && !!r.next && r.next >= t0));
  const [loans, setLoans] = useState(() => file.loans.map((_, i) => !dup.loans[i]));
  const [txs, setTxs] = useState(false);

  const newTxs = file.txs.filter((_, i) => !dup.txs[i]);
  const txRange = file.txs.length ? `${prettyDate(file.txs.map((t) => t.date).sort()[0])}～${prettyDate(file.txs.map((t) => t.date).sort().at(-1)!)}` : '';
  const flip = (arr: boolean[], set: (a: boolean[]) => void, i: number) => set(arr.map((v, j) => (j === i ? !v : v)));
  const chosen = (budget >= 0 ? 1 : 0) + goals.filter(Boolean).length + recOn.filter(Boolean).length + loans.filter(Boolean).length + (txs ? newTxs.length : 0);

  const go = () => {
    const n = applyImport(file, { budget, goals, recurring: recOn.map((on, i) => (on ? dates[i] || null : null)), loans, txs });
    const parts = [n.budget && '預算', n.goals && `${n.goals} 個存錢目標`, n.recurring && `${n.recurring} 筆重複交易`, n.loans && `${n.loans} 筆借貸`, n.txs && `${n.txs} 筆帳`].filter(Boolean);
    toast(parts.length ? `已加入${parts.join('、')} 🌱` : '沒有新增任何東西');
    onClose();
  };

  return (
    <Sheet title={file.title ? `匯入：${file.title}` : '匯入設定檔'} onClose={onClose}>
      <p className="muted">勾你要加的項目，只會新增，不會改動你已經記的帳。灰色的是金幣森林裡已經有的，會自動略過。</p>

      {file.budgets.length > 0 && (
        <div className="imp-group">
          <h4>💰 每月預算（選一個）</h4>
          <label className="imp-row">
            <input type="radio" name="imp-budget" checked={budget === -1} onChange={() => setBudget(-1)} />
            <span>先不設</span>
          </label>
          {file.budgets.map((b, i) => {
            const cur = s.budgets.find((x) => x.category === b.category && x.period === b.period);
            return (
              <label key={i} className="imp-row">
                <input type="radio" name="imp-budget" checked={budget === i} onChange={() => setBudget(i)} />
                <span>
                  {b.label ?? budgetName(b.category)}
                  <small>{b.period === 'month' ? '每月' : '每週'}{budgetName(b.category)}{cur ? `，會取代現在的 ${money(cur.amount)}` : ''}</small>
                </span>
                <b>{money(b.amount)}</b>
              </label>
            );
          })}
          {file.budgets.some((b) => b.category === VAR_BUDGET) && <small className="muted">變動支出只算你自己記的帳，重複交易自動記的固定支出不算進去。</small>}
        </div>
      )}

      {file.goals.length > 0 && (
        <div className="imp-group">
          <h4>🎯 存錢目標</h4>
          {file.goals.map((g, i) => (
            <label key={i} className={`imp-row ${dup.goals[i] ? 'dim' : ''}`}>
              <input type="checkbox" disabled={dup.goals[i]} checked={goals[i]} onChange={() => flip(goals, setGoals, i)} />
              <span>{g.icon} {g.name}<small>{dup.goals[i] ? '已經有了' : g.saved ? `已存 ${money(g.saved)}` : '從 0 開始存'}</small></span>
              <b>{money(g.target)}</b>
            </label>
          ))}
        </div>
      )}

      {file.recurring.length > 0 && (
        <div className="imp-group">
          <h4>🔁 重複交易</h4>
          <small className="muted">到了下次日期會自動記一筆。沒寫日期的請你選下次扣款日，選了才會加入。</small>
          {file.recurring.map((r, i) => {
            const c = categoryOf(s, r.category);
            return (
              <div key={i} className={`imp-row imp-rec ${dup.recurring[i] ? 'dim' : ''}`}>
                <input type="checkbox" aria-label={r.item} disabled={dup.recurring[i] || !dates[i]} checked={recOn[i]} onChange={() => flip(recOn, setRecOn, i)} />
                <span>
                  {c.icon} {r.item}
                  <small>{FREQ[r.freq]}{r.note ? ` · ${r.note}` : ''}{dup.recurring[i] ? ' · 已經有了' : ''}</small>
                  {!dup.recurring[i] && (
                    <span className="imp-date">
                      下次
                      <input
                        type="date"
                        min={t0}
                        value={dates[i]}
                        onChange={(e) => {
                          const v = e.target.value;
                          setDates(dates.map((d, j) => (j === i ? v : d)));
                          setRecOn(recOn.map((on, j) => (j === i ? !!v && v >= t0 : on)));
                        }}
                      />
                      {!dates[i] && r.hint && <em>{r.hint}</em>}
                    </span>
                  )}
                </span>
                <b className={r.kind === 'income' ? 'pos' : 'neg'}>{r.kind === 'income' ? '+' : '-'}{money(r.amount)}</b>
              </div>
            );
          })}
        </div>
      )}

      {file.loans.length > 0 && (
        <div className="imp-group">
          <h4>🤝 借貸</h4>
          {file.loans.map((l, i) => (
            <label key={i} className={`imp-row ${dup.loans[i] ? 'dim' : ''}`}>
              <input type="checkbox" disabled={dup.loans[i]} checked={loans[i]} onChange={() => flip(loans, setLoans, i)} />
              <span>{l.direction === 'borrow' ? '📥' : '📤'} {l.person}<small>{dup.loans[i] ? '已經有了' : l.note}</small></span>
              <b className={l.direction === 'borrow' ? 'neg' : 'pos'}>{money(l.amount)}</b>
            </label>
          ))}
        </div>
      )}

      {file.txs.length > 0 && (
        <div className="imp-group">
          <h4>📒 記過的帳</h4>
          <label className={`imp-row ${newTxs.length ? '' : 'dim'}`}>
            <input type="checkbox" disabled={!newTxs.length} checked={txs} onChange={() => setTxs(!txs)} />
            <span>
              加入 {txRange} 的 {newTxs.length} 筆帳
              <small>{newTxs.length < file.txs.length ? `另外 ${file.txs.length - newTxs.length} 筆你已經記過了，會略過` : '日期、金額和付款方式照原本的'}</small>
            </span>
            <b className="neg">-{money(newTxs.filter((t) => t.kind === 'expense').reduce((a, t) => a + t.amount, 0))}</b>
          </label>
          <details className="imp-details">
            <summary>看明細</summary>
            {file.txs.map((t, i) => (
              <div key={i} className={`imp-tx ${dup.txs[i] ? 'dim' : ''}`}>
                <span>{prettyDate(t.date)} {t.item}<small>{t.category}{t.note ? ` · ${t.note}` : ''}</small></span>
                <b>{money(t.amount)}</b>
              </div>
            ))}
          </details>
        </div>
      )}

      <div className="btn-row">
        <button className="btn ghost" onClick={onClose}>取消</button>
        <button className="btn" disabled={!chosen} onClick={go}>加入 {chosen} 項</button>
      </div>
    </Sheet>
  );
}
