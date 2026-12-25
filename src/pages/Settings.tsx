import { useRef, useState } from 'react';
import Pet, { BOUNCE, type Bounce } from '../components/Pet';
import { Field, Seg } from '../components/ui';
import { ART_SLOTS, getState, parseImport, resetState, restoreBackup, setArt, update, useArt, useStore, type ArtSlot, type ImportFile } from '../store';
import ImportSheet from '../components/ImportSheet';
import { parseRule } from '../parser';
import { backupAge, saveBackup } from '../components/Backup';
import { download, fileToDataUrl, uid } from '../utils';
import { PERSONALITIES } from '../voice';

export function Memory() {
  const rules = useStore((s) => s.rules);
  const cats = useStore((s) => s.categories);
  const name = useStore((s) => s.pet.name);
  const autoLearn = useStore((s) => s.settings.autoLearn);
  const [text, setText] = useState('');
  const [kw, setKw] = useState('');
  const [cat, setCat] = useState('餐飲');
  const add = (keyword: string, category: string) => {
    update((s) => {
      s.rules = s.rules.filter((r) => r.keyword !== keyword);
      s.rules.push({ id: uid(), keyword, category });
    });
  };
  return (
    <section className="card">
      <h3>🧠 {name}的記憶</h3>
      <p className="muted">教{name}你的分類規則。可以直接打一句話，例如「星巴克歸類為餐飲」、「健身屬於娛樂」。</p>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          const r = parseRule(text.trim(), cats);
          if (!r) return alert('看不懂這條規則 🥲 請用「關鍵字 歸類為 類別」的格式，類別要是現有的類別名稱。');
          add(r.keyword, r.category);
          setText('');
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="💡 例：與朋友聚餐歸類為社交" />
        <button className="btn" type="submit">＋</button>
      </form>
      <details>
        <summary>或用選的</summary>
        <div className="inline-form">
          <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="關鍵字" />
          <select value={cat} onChange={(e) => setCat(e.target.value)}>
            {cats.map((c) => <option key={c.id}>{c.id}</option>)}
          </select>
          <button className="btn" onClick={() => { if (kw.trim()) { add(kw.trim(), cat); setKw(''); } }}>＋</button>
        </div>
      </details>
      {rules.length === 0 ? (
        <p className="empty">還沒有規則</p>
      ) : (
        <ul className="rules">
          {rules.map((r) => (
            <li key={r.id}>
              <span>「{r.keyword}」→ {cats.find((c) => c.id === r.category)?.icon} {r.category}{r.learned && <small> 自動學到</small>}</span>
              <button className="icon-btn" onClick={() => update((s) => { s.rules = s.rules.filter((x) => x.id !== r.id); })} aria-label="刪除規則">✕</button>
            </li>
          ))}
        </ul>
      )}
      <label className="toggle">
        <span>
          自動更新記憶
          <small>你修改交易的類別時，{name}會記住</small>
        </span>
        <input type="checkbox" checked={autoLearn} onChange={(e) => update((s) => { s.settings.autoLearn = e.target.checked; })} />
      </label>
    </section>
  );
}

function ArtUploader() {
  const art = useArt();
  const pet = useStore((s) => s.pet);
  const [slot, setSlot] = useState<ArtSlot>('normal');
  const input = useRef<HTMLInputElement>(null);
  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      setArt(slot, await fileToDataUrl(f, 512));
    } catch {
      alert('讀不到這張圖片');
    }
  };
  return (
    <section className="card">
      <h3>🎨 我畫的小動物</h3>
      <p className="muted">
        上傳你自己畫的角色！建議用<b>去背的 PNG</b>（透明背景）、正方形。至少上傳「一般」，其他表情沒上傳時會用「一般」代替。
      </p>
      <div className="art-slots">
        {ART_SLOTS.map((a) => (
          <button key={a.id} className={`art-slot ${slot === a.id ? 'on' : ''}`} onClick={() => setSlot(a.id)}>
            <Pet mood={a.id} size={64} anim="none" accessory={null} />
            <small>{a.label}{art[a.id] ? ' ✓' : ''}</small>
          </button>
        ))}
      </div>
      <div className="btn-row">
        <button className="btn" onClick={() => input.current?.click()}>上傳「{ART_SLOTS.find((a) => a.id === slot)!.label}」圖</button>
        {art[slot] && <button className="btn ghost danger" onClick={() => setArt(slot, null)}>移除</button>}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
      <Field label="名字">
        <input value={pet.name} maxLength={10} onChange={(e) => update((s) => { s.pet.name = e.target.value || '墨墨'; })} />
      </Field>
    </section>
  );
}

function Categories() {
  const cats = useStore((s) => s.categories);
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('⭐');
  return (
    <section className="card">
      <h3>🏷️ 類別</h3>
      <Seg value={kind} options={[['expense', '支出'], ['income', '收入']]} onChange={setKind} />
      <div className="cat-grid">
        {cats.filter((c) => c.kind === kind).map((c) => (
          <span key={c.id} className="cat-chip" style={{ ['--c' as string]: c.color }}>
            <span>{c.icon}</span>{c.id}
          </span>
        ))}
      </div>
      <div className="inline-form">
        <input value={icon} onChange={(e) => setIcon(e.target.value)} style={{ width: 56, textAlign: 'center' }} aria-label="圖示" />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="新類別名稱" />
        <button
          className="btn"
          onClick={() => {
            const n = name.trim();
            if (!n || cats.some((c) => c.id === n)) return;
            const hue = Math.floor(Math.random() * 360);
            update((s) => { s.categories.push({ id: n, icon: icon || '⭐', color: `hsl(${hue} 55% 55%)`, kind, keywords: [] }); });
            setName('');
          }}
        >
          ＋
        </button>
      </div>
    </section>
  );
}

const FX_NAMES: Record<string, string> = { USD: '美金', JPY: '日幣', EUR: '歐元', HKD: '港幣', CNY: '人民幣', KRW: '韓元', GBP: '英鎊' };

function FxSettings() {
  const fx = useStore((s) => s.settings.fxRates);
  const fee = useStore((s) => s.settings.fxFee);
  return (
    <section className="card">
      <h3>💱 外幣換算</h3>
      <p className="muted">記帳時打「API 儲值 20 USD」或「拉麵 980 日幣」，會用這裡的匯率換成台幣，再加上海外手續費。匯率是大約值，可以自己改成最新的。</p>
      <div className="fx-grid">
        {Object.keys(FX_NAMES).map((cur) => (
          <label key={cur}>
            <span>1 {FX_NAMES[cur]}＝</span>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={fx[cur] ?? ''}
              onChange={(e) => update((s) => { s.settings.fxRates = { ...s.settings.fxRates, [cur]: parseFloat(e.target.value) || 0 }; })}
              aria-label={`${FX_NAMES[cur]}匯率`}
            />
            <span>元</span>
          </label>
        ))}
        <label>
          <span>手續費</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            min="0"
            value={fee}
            onChange={(e) => update((s) => { s.settings.fxFee = parseFloat(e.target.value) || 0; })}
            aria-label="海外手續費百分比"
          />
          <span>%</span>
        </label>
      </div>
    </section>
  );
}

export default function Settings({ toast }: { toast: (s: string) => void }) {
  const settings = useStore((s) => s.settings);
  const name = useStore((s) => s.pet.name);
  const file = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState<ImportFile | null>(null);
  const lastBackup = useStore((s) => s.settings.lastBackup ?? 0);
  const toggle = (k: 'petReplies' | 'showBudget', label: string, desc: string) => (
    <label className="toggle">
      <span>{label}<small>{desc}</small></span>
      <input type="checkbox" checked={settings[k]} onChange={(e) => update((s) => { s.settings[k] = e.target.checked; })} />
    </label>
  );
  const exportCsv = () => {
    const s = getState();
    const rows = [['日期', '類型', '項目', '類別', '金額', '錢包', '到錢包', '筆記']];
    for (const t of [...s.txs].sort((a, b) => a.date.localeCompare(b.date))) {
      rows.push([t.date, { expense: '支出', income: '收入', transfer: '轉帳' }[t.kind], t.item, t.category, String(t.amount), s.wallets.find((w) => w.id === t.walletId)?.name ?? '', s.wallets.find((w) => w.id === t.toWalletId)?.name ?? '', t.note]);
    }
    const csv = '﻿' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    download(`coinforest-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv');
  };
  return (
    <div className="page settings">
      <h1>設定</h1>
      <ArtUploader />
      <Memory />
      <section className="card">
        <h3>💬 {name}的回應</h3>
        <div className="label">{name}的個性<em>（只換說話方式，獎勵都一樣）</em></div>
        <div className="persona">
          {PERSONALITIES.map((p) => (
            <button key={p.id} className={(settings.personality ?? 'gentle') === p.id ? 'on' : ''} onClick={() => update((s) => { s.settings.personality = p.id; })} aria-pressed={(settings.personality ?? 'gentle') === p.id}>
              <span className="persona-icon">{p.icon}</span>
              <b>{p.label}</b>
              <small>{p.sample}</small>
            </button>
          ))}
        </div>
        {toggle('petReplies', `${name}的回應`, '記帳時收到回覆和評論')}
        {toggle('showBudget', '顯示預算餘額', '記帳時告訴你預算還剩多少')}
        <div className="label">{name}的 Q 彈程度<em>（按住、往上拉、左右甩都可以玩）</em></div>
        <Seg
          value={settings.bounce ?? 'normal'}
          options={(Object.keys(BOUNCE) as Bounce[]).map((k) => [k, BOUNCE[k].label])}
          onChange={(v) => update((s) => { s.settings.bounce = v; })}
        />
        <div className="bounce-demo">
          <Pet mood="happy" size={110} anim="idle" />
        </div>
      </section>
      <FxSettings />
      <Categories />
      <section className="card">
        <h3>💾 資料</h3>
        <p className="muted">所有資料只存在這支手機的瀏覽器裡，清除瀏覽器資料或換手機前，記得先備份！備份檔包含帳目、錢包、設定、{name}的成長和你畫的角色。</p>
        <p className="backup-when">🕒 {backupAge(lastBackup)}</p>
        <div className="btn-col">
          <button
            className="btn"
            onClick={async (e) => {
              const r = await saveBackup(e.currentTarget);
              if (r !== 'cancelled') toast(r === 'shared' ? '備份檔已分享 📦' : '備份檔已下載 📦');
            }}
          >
            📦 備份全部資料
          </button>
          <small className="muted">手機上會跳出分享選單，可以存到 Google 雲端硬碟、傳到 LINE 或寄給自己。</small>
          <button className="btn ghost" onClick={() => file.current?.click()}>從備份還原</button>
          <button className="btn ghost" onClick={() => file.current?.click()}>📥 匯入設定檔（只新增，不蓋掉）</button>
          <small className="muted">匯入設定檔可以一次加入預算、存錢目標、重複交易和借貸，你已經記的帳不會變。</small>
          <button className="btn ghost" onClick={exportCsv}>匯出 CSV（Excel 可開）</button>
          <button className="btn ghost danger" onClick={() => { if (confirm('確定清除所有資料？此動作無法復原。')) { resetState(); toast('已重置'); } }}>清除所有資料</button>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const text = await f.text();
              let imp: ImportFile | null;
              try {
                imp = parseImport(text);
              } catch {
                alert('這個匯入檔壞掉了，沒有可以加入的項目');
                return;
              }
              if (imp) {
                setImporting(imp);
                return;
              }
              if (getState().txs.length && !confirm('還原會用備份檔取代這支手機目前的資料，確定嗎？')) return;
              const r = restoreBackup(text);
              const when = r.savedAt ? `（${new Date(r.savedAt).toLocaleDateString('zh-TW')} 的備份）` : '';
              toast(`還原成功！共 ${r.txs} 筆帳 ${when}`);
            } catch {
              alert('這不是有效的備份檔');
            } finally {
              e.target.value = '';
            }
          }}
        />
      </section>
      {importing && <ImportSheet file={importing} toast={toast} onClose={() => setImporting(null)} />}
      <p className="muted center">金幣森林 v0.5</p>
    </div>
  );
}
