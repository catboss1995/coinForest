import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import Home from './pages/Home';
import Chat from './pages/Chat';
import Ledger from './pages/Ledger';
import Forest from './pages/Forest';
import Tools from './pages/Tools';
import Money from './pages/Money';
import Settings, { Memory } from './pages/Settings';
import Games from './games/Games';
import Pet from './components/Pet';
import { Toast } from './components/ui';
import { runRecurring, setArt, update, useStore } from './store';
import { tickPet } from './pet';
import { fileToDataUrl } from './utils';
import { burst, haptic } from './fx';

const TABS = [
  { id: 'home', icon: '🏡', label: '家' },
  { id: 'chat', icon: '✏️', label: '記帳' },
  { id: 'ledger', icon: '📒', label: '明細' },
  { id: 'money', icon: '💳', label: '理財' },
  { id: 'forest', icon: '🌳', label: '森林' },
  { id: 'tools', icon: '🧰', label: '工具' },
];

function Onboarding() {
  const [name, setName] = useState('墨墨');
  const [wallet, setWallet] = useState('我的錢包');
  const [initial, setInitial] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const [uploaded, setUploaded] = useState(false);
  return (
    <div className="onboarding">
      <Pet mood="happy" size={170} lively />
      <h1>歡迎來到金幣森林</h1>
      <p className="muted">每天記帳，小烏鴉就會幫你收集亮晶晶的金幣，還會長出一片森林 🌳</p>
      <label className="field">
        <span>幫小烏鴉取個名字</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={10} />
      </label>
      <button className="btn ghost block" onClick={() => file.current?.click()}>
        {uploaded ? '✓ 已換成你畫的角色（之後可在設定加入更多表情）' : '🎨 上傳我自己畫的角色（可之後再設定）'}
      </button>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) {
            setArt('normal', await fileToDataUrl(f));
            setUploaded(true);
          }
        }}
      />
      <div className="row2">
        <label className="field">
          <span>第一個錢包</span>
          <input value={wallet} onChange={(e) => setWallet(e.target.value)} />
        </label>
        <label className="field">
          <span>目前餘額（NT$）</span>
          <input type="number" inputMode="decimal" value={initial} onChange={(e) => setInitial(e.target.value)} placeholder="0" />
        </label>
      </div>
      <button
        className="btn block"
        onClick={(e) => {
          haptic([10, 30, 10]);
          burst(e.currentTarget, ['🌱', '🪙', '✨', '🌳'], 12, 140);
          setTimeout(() => update((s) => {
            s.onboarded = true;
            s.pet.name = name.trim() || '墨墨';
            s.wallets[0].name = wallet.trim() || '我的錢包';
            s.wallets[0].initial = +initial || 0;
            s.pet.lastTick = Date.now();
          }), 450);
        }}
      >
        開始！
      </button>
    </div>
  );
}

export default function App() {
  const onboarded = useStore((s) => s.onboarded);
  const [tab, setTab] = useState('home');
  const [toastText, setToast] = useState<string | null>(null);
  const toast = useCallback((s: string) => setToast(s), []);
  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    tickPet();
    const n = runRecurring();
    if (n) setToast(`自動記了 ${n} 筆重複交易`);
    const id = setInterval(tickPet, 60_000);
    const vis = () => document.visibilityState === 'visible' && (tickPet(), runRecurring());
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  if (!onboarded) return <Onboarding />;

  const go = (t: string) => {
    haptic(8);
    setTab(t);
  };
  const tabIndex = TABS.findIndex((t) => t.id === tab);
  const sub = ['settings', 'games', 'memory'].includes(tab);
  return (
    <div className={`app tab-${tab}`}>
      {sub && (
        <button className="back" onClick={() => setTab(tab === 'memory' ? 'chat' : 'home')}>
          ‹ 返回
        </button>
      )}
      {tab === 'home' && <Home go={go} toast={toast} />}
      {tab === 'chat' && <Chat go={go} />}
      {tab === 'ledger' && <Ledger />}
      {tab === 'forest' && <Forest toast={toast} />}
      {tab === 'money' && <Money toast={toast} />}
      {tab === 'tools' && <Tools toast={toast} />}
      {tab === 'settings' && <Settings toast={toast} />}
      {tab === 'games' && <Games toast={toast} />}
      {tab === 'memory' && (
        <div className="page">
          <Memory />
        </div>
      )}
      <nav className="tabbar" style={{ '--i': Math.max(0, tabIndex), '--n': TABS.length } as CSSProperties}>
        {tabIndex >= 0 && <span className="tab-ink" aria-hidden />}
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
            <span>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
      {toastText && <Toast text={toastText} onDone={clearToast} />}
    </div>
  );
}
