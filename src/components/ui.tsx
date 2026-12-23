import { useEffect, useState, type ReactNode } from 'react';
import { categoryOf, getState, update, useStore, type Tx, type Wallet } from '../store';
import { CURRENCIES, today, uid } from '../utils';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="關閉">✕</button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map(([v, l]) => (
        <button key={v} className={v === value ? 'on' : ''} onClick={() => onChange(v)} type="button">
          {l}
        </button>
      ))}
    </div>
  );
}

export function CategoryPicker({ kind, value, onChange }: { kind: 'expense' | 'income'; value: string; onChange: (id: string) => void }) {
  const cats = useStore((s) => s.categories).filter((c) => c.kind === kind);
  return (
    <div className="cat-grid">
      {cats.map((c) => (
        <button key={c.id} type="button" className={`cat-chip ${c.id === value ? 'on' : ''}`} style={{ ['--c' as string]: c.color }} onClick={() => onChange(c.id)}>
          <span>{c.icon}</span>
          {c.id}
        </button>
      ))}
    </div>
  );
}

export function WalletSelect({ value, onChange, exclude }: { value: string; onChange: (id: string) => void; exclude?: string }) {
  const wallets = useStore((s) => s.wallets);
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {wallets
        .filter((w) => w.id !== exclude)
        .map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}（{w.currency}）
          </option>
        ))}
    </select>
  );
}

export function TxRow({ tx, onClick }: { tx: Tx; onClick?: () => void }) {
  const s = getState();
  const cat = categoryOf(s, tx.category);
  const w = s.wallets.find((w) => w.id === tx.walletId);
  const cur = w?.currency ?? 'TWD';
  const sym = CURRENCIES[cur] ?? cur;
  const isTransfer = tx.kind === 'transfer';
  const to = isTransfer ? s.wallets.find((x) => x.id === tx.toWalletId) : null;
  return (
    <button className="tx-row" onClick={onClick} type="button">
      <span className="tx-icon" style={{ background: isTransfer ? '#e6eef5' : cat.color + '26' }}>
        {isTransfer ? '🔁' : cat.icon}
      </span>
      <span className="tx-main">
        <b>{isTransfer ? `${w?.name ?? ''} → ${to?.name ?? ''}` : cat.id}</b>
        <small>{tx.item}{tx.note ? ` · ${tx.note}` : ''}</small>
      </span>
      <span className={`tx-amt ${tx.kind}`}>
        {tx.kind === 'expense' ? '-' : tx.kind === 'income' ? '+' : ''}
        {sym}
        {tx.amount.toLocaleString()}
      </span>
    </button>
  );
}

export function TxEditor({ tx, onClose }: { tx: Tx; onClose: () => void }) {
  const [d, setD] = useState<Tx>(tx);
  const autoLearn = useStore((s) => s.settings.autoLearn);
  const set = <K extends keyof Tx>(k: K, v: Tx[K]) => setD((x) => ({ ...x, [k]: v }));
  const save = () => {
    if (!(d.amount > 0)) return alert('請輸入金額');
    update((s) => {
      const i = s.txs.findIndex((x) => x.id === d.id);
      if (i >= 0) s.txs[i] = d;
      if (autoLearn && d.kind !== 'transfer' && d.category !== tx.category && d.item.trim()) {
        const kw = d.item.trim();
        s.rules = s.rules.filter((r) => r.keyword !== kw);
        s.rules.push({ id: uid(), keyword: kw, category: d.category, learned: true });
      }
    });
    onClose();
  };
  const del = () => {
    if (!confirm('確定刪除這筆交易？')) return;
    update((s) => {
      s.txs = s.txs.filter((x) => x.id !== d.id);
    });
    onClose();
  };
  return (
    <Sheet title="編輯交易" onClose={onClose}>
      {d.kind !== 'transfer' && (
        <Seg
          value={d.kind}
          options={[
            ['expense', '支出'],
            ['income', '收入'],
          ]}
          onChange={(k) => setD((x) => ({ ...x, kind: k, category: k === 'income' ? '其他收入' : '其他' }))}
        />
      )}
      <Field label="項目">
        <input value={d.item} onChange={(e) => set('item', e.target.value)} />
      </Field>
      <div className="row2">
        <Field label="金額">
          <input type="number" inputMode="decimal" value={d.amount || ''} onChange={(e) => set('amount', +e.target.value)} />
        </Field>
        <Field label="日期">
          <input type="date" value={d.date} onChange={(e) => set('date', e.target.value || today())} />
        </Field>
      </div>
      <Field label={d.kind === 'transfer' ? '從錢包' : '錢包'}>
        <WalletSelect value={d.walletId} onChange={(v) => set('walletId', v)} exclude={d.kind === 'transfer' ? d.toWalletId : undefined} />
      </Field>
      {d.kind === 'transfer' && (
        <Field label="到錢包">
          <WalletSelect value={d.toWalletId!} onChange={(v) => set('toWalletId', v)} exclude={d.walletId} />
        </Field>
      )}
      <Field label="筆記">
        <input value={d.note} onChange={(e) => set('note', e.target.value)} placeholder="可留空" />
      </Field>
      {d.kind !== 'transfer' && (
        <>
          <div className="label">類別{autoLearn && d.category !== tx.category && <em>　（會記住這個分類）</em>}</div>
          <CategoryPicker kind={d.kind as 'expense' | 'income'} value={d.category} onChange={(c) => set('category', c)} />
        </>
      )}
      <div className="btn-row">
        <button className="btn ghost danger" onClick={del}>刪除</button>
        <button className="btn" onClick={save}>儲存</button>
      </div>
    </Sheet>
  );
}

export function WalletEditor({ wallet, onClose }: { wallet?: Wallet; onClose: () => void }) {
  const [w, setW] = useState<Wallet>(wallet ?? { id: uid(), name: '', type: 'cash', currency: 'TWD', initial: 0 });
  const save = () => {
    if (!w.name.trim()) return alert('請輸入錢包名稱');
    update((s) => {
      const i = s.wallets.findIndex((x) => x.id === w.id);
      if (i >= 0) s.wallets[i] = w;
      else s.wallets.push(w);
    });
    onClose();
  };
  const del = () => {
    const s = getState();
    if (s.wallets.length <= 1) return alert('至少要保留一個錢包');
    if (s.txs.some((t) => t.walletId === w.id || t.toWalletId === w.id)) return alert('這個錢包還有交易紀錄，無法刪除');
    update((d) => {
      d.wallets = d.wallets.filter((x) => x.id !== w.id);
      if (d.settings.defaultWallet === w.id) d.settings.defaultWallet = d.wallets[0].id;
    });
    onClose();
  };
  return (
    <Sheet title={wallet ? '編輯錢包' : '新增錢包'} onClose={onClose}>
      <Seg
        value={w.type}
        options={[
          ['cash', '💵 現金'],
          ['bank', '🏦 銀行'],
          ['credit', '💳 信用卡'],
        ]}
        onChange={(t) => setW({ ...w, type: t })}
      />
      <Field label="錢包名稱">
        <input value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} placeholder="例如：生活費、玉山銀行" />
      </Field>
      <div className="row2">
        <Field label="貨幣">
          <select value={w.currency} onChange={(e) => setW({ ...w, currency: e.target.value })}>
            {Object.keys(CURRENCIES).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label={w.type === 'credit' ? '目前欠款（填負數）' : '初始餘額'}>
          <input type="number" inputMode="decimal" value={w.initial || ''} onChange={(e) => setW({ ...w, initial: +e.target.value })} placeholder="0" />
        </Field>
      </div>
      <div className="btn-row">
        {wallet && <button className="btn ghost danger" onClick={del}>刪除</button>}
        <button className="btn" onClick={save}>儲存</button>
      </div>
    </Sheet>
  );
}

export function TransferForm({ onClose }: { onClose: () => void }) {
  const wallets = useStore((s) => s.wallets);
  const [from, setFrom] = useState(wallets[0].id);
  const [to, setTo] = useState(wallets[1]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  if (wallets.length < 2)
    return (
      <Sheet title="轉帳" onClose={onClose}>
        <p className="muted">轉帳需要至少兩個錢包。先到首頁新增一個錢包吧！</p>
      </Sheet>
    );
  const save = () => {
    if (from === to) return alert('來源和目的錢包不能相同');
    if (!(+amount > 0)) return alert('請輸入金額');
    update((s) => {
      s.txs.push({ id: uid(), walletId: from, toWalletId: to, kind: 'transfer', item: '轉帳', amount: +amount, date, note, category: '轉帳', createdAt: Date.now() });
    });
    onClose();
  };
  return (
    <Sheet title="轉帳" onClose={onClose}>
      <Field label="從錢包">
        <WalletSelect value={from} onChange={(v) => { setFrom(v); if (v === to) setTo(wallets.find((w) => w.id !== v)!.id); }} />
      </Field>
      <Field label="到錢包">
        <WalletSelect value={to} onChange={setTo} exclude={from} />
      </Field>
      <div className="row2">
        <Field label="金額">
          <input type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="日期">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <Field label="筆記">
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <button className="btn block" onClick={save}>完成轉帳</button>
    </Sheet>
  );
}

export function Bar({ value, color, label }: { value: number; color: string; label?: string }) {
  return (
    <div className="bar" aria-label={label}>
      <div style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

export function Toast({ text, onDone }: { text: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, Math.min(6000, 1800 + text.length * 50));
    return () => clearTimeout(t);
  }, [text, onDone]);
  return <div className="toast">{text}</div>;
}
