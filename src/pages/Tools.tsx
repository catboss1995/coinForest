import { useState } from 'react';
import { Bar, CategoryPicker, Field, Seg, Sheet, WalletSelect } from '../components/ui';
import { budgetStatus, categoryOf, getState, VAR_BUDGET, update, useStore, type Budget, type Goal, type Loan, type Recurring } from '../store';
import { money, prettyDate, today, uid } from '../utils';
import { monthResisted, undoResist } from '../savings';

type Tab = 'budget' | 'goal' | 'recurring' | 'loan';

export default function Tools({ toast, initial = 'budget' }: { toast: (s: string) => void; initial?: Tab }) {
  const [tab, setTab] = useState<Tab>(initial);
  return (
    <div className="page tools">
      <h1>理財工具</h1>
      <Seg
        value={tab}
        options={[
          ['budget', '預算'],
          ['goal', '存錢目標'],
          ['recurring', '重複交易'],
          ['loan', '借出/借入'],
        ]}
        onChange={setTab}
      />
      {tab === 'budget' && <Budgets />}
      {tab === 'goal' && <Goals toast={toast} />}
      {tab === 'recurring' && <RecurringList />}
      {tab === 'loan' && <Loans />}
    </div>
  );
}

function Budgets() {
  const s = useStore((s) => s);
  const [edit, setEdit] = useState<Budget | null>(null);
  return (
    <>
      <p className="muted">設定每週或每月的上限，記帳時小動物會提醒你還剩多少。</p>
      {s.budgets.map((b) => {
        const st = budgetStatus(s, b);
        const c = b.category === '*' ? { icon: '💰', id: '總預算' } : b.category === VAR_BUDGET ? { icon: '🌱', id: '變動支出' } : categoryOf(s, b.category);
        return (
          <button key={b.id} className="card list-card" onClick={() => setEdit(b)}>
            <div className="lc-head">
              <span>{c.icon} {c.id}<small>{b.period === 'month' ? '每月' : '每週'}</small></span>
              <b className={st.left < 0 ? 'neg' : ''}>剩 {money(st.left)}</b>
            </div>
            <Bar value={st.ratio * 100} color={st.ratio > 1 ? '#e05d5d' : st.ratio > 0.8 ? '#f2a541' : '#3f8f5f'} />
            <small className="muted">已花 {money(st.spent)} / {money(b.amount)}</small>
          </button>
        );
      })}
      <button className="btn block ghost" onClick={() => setEdit({ id: uid(), category: '*', period: 'month', amount: 0 })}>＋ 新增預算</button>
      {edit && <BudgetEditor b={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function BudgetEditor({ b, onClose }: { b: Budget; onClose: () => void }) {
  const [d, setD] = useState(b);
  const exists = getState().budgets.some((x) => x.id === b.id);
  return (
    <Sheet title="預算" onClose={onClose}>
      <Seg value={d.period} options={[['month', '每月'], ['week', '每週']]} onChange={(p) => setD({ ...d, period: p })} />
      <Field label="金額">
        <input type="number" inputMode="decimal" value={d.amount || ''} onChange={(e) => setD({ ...d, amount: +e.target.value })} />
      </Field>
      <div className="label">類別</div>
      <div className="chips">
        <button className={d.category === '*' ? 'on' : ''} onClick={() => setD({ ...d, category: '*' })}>💰 全部支出</button>
        <button className={d.category === VAR_BUDGET ? 'on' : ''} onClick={() => setD({ ...d, category: VAR_BUDGET })}>🌱 變動支出</button>
      </div>
      {d.category === VAR_BUDGET && <small className="muted">變動支出不算重複交易自動記的固定支出，只算你自己記的帳。</small>}
      <CategoryPicker kind="expense" value={d.category} onChange={(c) => setD({ ...d, category: c })} />
      <div className="btn-row">
        {exists && <button className="btn ghost danger" onClick={() => { update((s) => { s.budgets = s.budgets.filter((x) => x.id !== d.id); }); onClose(); }}>刪除</button>}
        <button
          className="btn"
          onClick={() => {
            if (!(d.amount > 0)) return alert('請輸入金額');
            update((s) => {
              s.budgets = s.budgets.filter((x) => x.id !== d.id && !(x.category === d.category && x.period === d.period));
              s.budgets.push(d);
            });
            onClose();
          }}
        >
          儲存
        </button>
      </div>
    </Sheet>
  );
}

/** 亮晶晶存錢罐 and the list of 忍住了 entries. */
function Shinies({ toast }: { toast: (s: string) => void }) {
  const s = useStore((s) => s);
  const stash = s.stash ?? 0;
  const list = [...(s.resisted ?? [])].reverse().slice(0, 15);
  const m = monthResisted(s);
  const open = s.goals.find((g) => !g.done);
  return (
    <>
      {stash > 0 && (
        <div className="card list-card shiny">
          <div className="lc-head">
            <span>✨ 亮晶晶存錢罐<small>還沒有存錢目標時，忍住和放下的錢先放這裡</small></span>
            <b>{money(stash)}</b>
          </div>
          {open && (
            <button
              className="btn small"
              onClick={() => {
                let reached = false;
                update((d) => {
                  const g = d.goals.find((x) => x.id === open.id)!;
                  g.saved += d.stash;
                  d.stash = 0;
                  for (const r of d.resisted) if (r.to === 'stash') r.to = g.id;
                  for (const w of d.nest) if (w.to === 'stash') w.to = g.id;
                  if (!g.done && g.saved >= g.target) {
                    g.done = true;
                    reached = true;
                    d.pet.coins += 100;
                    d.pet.mood = 100;
                  }
                });
                toast(reached ? '🎉 目標達成！獲得 100 金幣' : `移到「${open.name}」了`);
              }}
            >
              全部移到「{open.icon} {open.name}」
            </button>
          )}
        </div>
      )}
      <h4>✋ 忍住了 <em className="muted">本月 {m.count} 次・省下 {money(m.total)}</em></h4>
      {list.length === 0 ? (
        <p className="muted">在記帳頁打「忍住 手搖 60」，{s.pet.name}會把沒花的錢變成亮晶晶，存進下面第一個還沒達成的存錢目標。</p>
      ) : (
        <ul className="rules">
          {list.map((r) => (
            <li key={r.id}>
              <span>💎 {r.item} <b className="pos">{money(r.amount)}</b> <small className="muted">{prettyDate(r.date)}</small></span>
              <button
                className="icon-btn"
                aria-label="刪除這筆忍住了"
                onClick={() => {
                  if (confirm(`刪除「${r.item}」這筆忍住了？存進去的 ${money(r.amount)} 也會拿出來。`)) undoResist(r.id);
                }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Goals({ toast }: { toast: (s: string) => void }) {
  const goals = useStore((s) => s.goals);
  const [edit, setEdit] = useState<Goal | null>(null);
  const [deposit, setDeposit] = useState<Goal | null>(null);
  const [amt, setAmt] = useState('');
  return (
    <>
      <p className="muted">存到目標時，會得到 100 金幣獎勵 🎉</p>
      {goals.map((g) => (
        <div key={g.id} className="card list-card">
          <div className="lc-head" onClick={() => setEdit(g)}>
            <span>{g.icon} {g.name}{g.done && <small>✅ 達成</small>}</span>
            <b>{Math.round((g.saved / g.target) * 100)}%</b>
          </div>
          <Bar value={(g.saved / g.target) * 100} color="#6bbf59" />
          <div className="lc-foot">
            <small className="muted">{money(g.saved)} / {money(g.target)}</small>
            <button className="btn small" onClick={() => { setDeposit(g); setAmt(''); }}>存入</button>
          </div>
        </div>
      ))}
      <button className="btn block ghost" onClick={() => setEdit({ id: uid(), name: '', icon: '🎯', target: 0, saved: 0 })}>＋ 新增存錢目標</button>
      <Shinies toast={toast} />
      {edit && (
        <Sheet title="存錢目標" onClose={() => setEdit(null)}>
          <div className="chips">
            {['🎯', '✈️', '🏠', '🚗', '💻', '💍', '🎓', '🛟'].map((i) => (
              <button key={i} className={edit.icon === i ? 'on' : ''} onClick={() => setEdit({ ...edit, icon: i })}>{i}</button>
            ))}
          </div>
          <Field label="名稱"><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="例如：日本旅行" /></Field>
          <Field label="目標金額"><input type="number" inputMode="decimal" value={edit.target || ''} onChange={(e) => setEdit({ ...edit, target: +e.target.value })} /></Field>
          <div className="btn-row">
            {goals.some((g) => g.id === edit.id) && (
              <button className="btn ghost danger" onClick={() => { update((s) => { s.goals = s.goals.filter((g) => g.id !== edit.id); }); setEdit(null); }}>刪除</button>
            )}
            <button
              className="btn"
              onClick={() => {
                if (!edit.name || !(edit.target > 0)) return alert('請填名稱和金額');
                update((s) => {
                  const i = s.goals.findIndex((g) => g.id === edit.id);
                  if (i >= 0) s.goals[i] = edit;
                  else s.goals.push(edit);
                });
                setEdit(null);
              }}
            >
              儲存
            </button>
          </div>
        </Sheet>
      )}
      {deposit && (
        <Sheet title={`存入「${deposit.name}」`} onClose={() => setDeposit(null)}>
          <Field label="金額（負數 = 取出）"><input type="number" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} autoFocus /></Field>
          <button
            className="btn block"
            onClick={() => {
              const v = +amt;
              if (!v) return;
              let reached = false;
              update((s) => {
                const g = s.goals.find((x) => x.id === deposit.id)!;
                g.saved = Math.max(0, g.saved + v);
                if (!g.done && g.saved >= g.target) {
                  g.done = true;
                  reached = true;
                  s.pet.coins += 100;
                  s.pet.mood = 100;
                }
              });
              setDeposit(null);
              toast(reached ? '🎉 目標達成！獲得 100 金幣' : '存好了！');
            }}
          >
            確定
          </button>
        </Sheet>
      )}
    </>
  );
}

const FREQ: Record<Recurring['freq'], string> = { daily: '每天', weekly: '每週', monthly: '每月', yearly: '每年' };

function RecurringList() {
  const s = useStore((s) => s);
  const [edit, setEdit] = useState<Recurring | null>(null);
  return (
    <>
      <p className="muted">房租、訂閱、薪水…到期日會自動幫你記帳。</p>
      {s.recurring.map((r) => {
        const c = categoryOf(s, r.category);
        return (
          <button key={r.id} className="card list-card" onClick={() => setEdit(r)}>
            <div className="lc-head">
              <span>{c.icon} {r.item}<small>{FREQ[r.freq]}</small></span>
              <b className={r.kind === 'income' ? 'pos' : 'neg'}>{r.kind === 'income' ? '+' : '-'}{money(r.amount)}</b>
            </div>
            <small className="muted">下次：{prettyDate(r.next)}{r.until && `・最後一期 ${r.until.replace(/-/g, '/')}`}</small>
          </button>
        );
      })}
      <button className="btn block ghost" onClick={() => setEdit({ id: uid(), walletId: s.settings.defaultWallet, kind: 'expense', item: '', amount: 0, category: '居家', freq: 'monthly', next: today() })}>
        ＋ 新增重複交易
      </button>
      {edit && <RecurringEditor r={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

/** Add or change one 重複交易. Also used by the 理財 page. */
export function RecurringEditor({ r, onClose }: { r: Recurring; onClose: () => void }) {
  const s = useStore((s) => s);
  const [d, setD] = useState<Recurring>(r);
  const set = (p: Partial<Recurring>) => setD((x) => ({ ...x, ...p }));
  return (
    <Sheet title={r.kind === 'income' ? '固定收入' : '固定支出'} onClose={onClose}>
          <Seg value={d.kind} options={[['expense', '支出'], ['income', '收入']]} onChange={(k) => set({ kind: k, category: k === 'income' ? '薪水' : '居家' })} />
          <Field label="項目"><input value={d.item} onChange={(e) => set({ item: e.target.value })} placeholder="例如：房租" /></Field>
          <div className="row2">
            <Field label="金額"><input type="number" inputMode="decimal" value={d.amount || ''} onChange={(e) => set({ amount: +e.target.value })} /></Field>
            <Field label="頻率">
              <select value={d.freq} onChange={(e) => set({ freq: e.target.value as Recurring['freq'] })}>
                {Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
          </div>
          <div className="row2">
            <Field label="下次日期"><input type="date" value={d.next} onChange={(e) => set({ next: e.target.value })} /></Field>
            <Field label="錢包"><WalletSelect value={d.walletId} onChange={(v) => set({ walletId: v })} /></Field>
          </div>
          {d.kind === 'expense' && (
            <Field label="最後一期（分期、貸款才填，沒有就留空）">
              <input type="date" value={d.until ?? ''} min={d.next} onChange={(e) => set({ until: e.target.value || undefined })} />
            </Field>
          )}
          <div className="label">類別</div>
          <CategoryPicker kind={d.kind} value={d.category} onChange={(c) => set({ category: c })} />
          <div className="btn-row">
            {s.recurring.some((x) => x.id === d.id) && (
              <button className="btn ghost danger" onClick={() => { update((st) => { st.recurring = st.recurring.filter((x) => x.id !== d.id); }); onClose(); }}>刪除</button>
            )}
            <button
              className="btn"
              onClick={() => {
                if (!d.item || !(d.amount > 0)) return alert('請填項目和金額');
                if (d.until && d.until < d.next) return alert('最後一期不能早於下次日期');
                update((st) => {
                  const i = st.recurring.findIndex((x) => x.id === d.id);
                  if (i >= 0) st.recurring[i] = d;
                  else st.recurring.push(d);
                });
                onClose();
              }}
            >
              儲存
            </button>
          </div>
        </Sheet>
  );
}

function Loans() {
  const loans = useStore((s) => s.loans);
  const [edit, setEdit] = useState<Loan | null>(null);
  const owedToMe = loans.filter((l) => !l.settled && l.direction === 'lend').reduce((a, l) => a + l.amount, 0);
  const iOwe = loans.filter((l) => !l.settled && l.direction === 'borrow').reduce((a, l) => a + l.amount, 0);
  return (
    <>
      <section className="card totals">
        <div><small>別人欠我</small><b className="pos">{money(owedToMe)}</b></div>
        <div><small>我欠別人</small><b className="neg">{money(iOwe)}</b></div>
      </section>
      {[...loans].sort((a, b) => +a.settled - +b.settled).map((l) => (
        <div key={l.id} className={`card list-card ${l.settled ? 'dim' : ''}`}>
          <div className="lc-head" onClick={() => setEdit(l)}>
            <span>{l.direction === 'lend' ? '📤 借給' : '📥 向'} {l.person}{l.direction === 'borrow' && ' 借'}<small>{prettyDate(l.date)}</small></span>
            <b className={l.direction === 'lend' ? 'pos' : 'neg'}>{money(l.amount)}</b>
          </div>
          <div className="lc-foot">
            <small className="muted">{l.note}</small>
            <button className="btn small ghost" onClick={() => update((s) => { const x = s.loans.find((x) => x.id === l.id)!; x.settled = !x.settled; })}>
              {l.settled ? '已還清 ✓' : '標記還清'}
            </button>
          </div>
        </div>
      ))}
      <button className="btn block ghost" onClick={() => setEdit({ id: uid(), person: '', direction: 'lend', amount: 0, date: today(), note: '', settled: false })}>＋ 新增借貸</button>
      {edit && (
        <Sheet title="借出 / 借入" onClose={() => setEdit(null)}>
          <Seg value={edit.direction} options={[['lend', '我借出'], ['borrow', '我借入']]} onChange={(v) => setEdit({ ...edit, direction: v })} />
          <Field label="對象"><input value={edit.person} onChange={(e) => setEdit({ ...edit, person: e.target.value })} /></Field>
          <div className="row2">
            <Field label="金額"><input type="number" inputMode="decimal" value={edit.amount || ''} onChange={(e) => setEdit({ ...edit, amount: +e.target.value })} /></Field>
            <Field label="日期"><input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
          </div>
          <Field label="筆記"><input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          <div className="btn-row">
            {loans.some((l) => l.id === edit.id) && (
              <button className="btn ghost danger" onClick={() => { update((s) => { s.loans = s.loans.filter((l) => l.id !== edit.id); }); setEdit(null); }}>刪除</button>
            )}
            <button
              className="btn"
              onClick={() => {
                if (!edit.person || !(edit.amount > 0)) return alert('請填對象和金額');
                update((s) => {
                  const i = s.loans.findIndex((l) => l.id === edit.id);
                  if (i >= 0) s.loans[i] = edit;
                  else s.loans.push(edit);
                });
                setEdit(null);
              }}
            >
              儲存
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
