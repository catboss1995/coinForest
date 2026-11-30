export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

const pad = (n: number) => String(n).padStart(2, '0');

export const dateStr = (d: Date = new Date()) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = () => dateStr(new Date());

export const toDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (s: string, n: number) => {
  const d = toDate(s);
  d.setDate(d.getDate() + n);
  return dateStr(d);
};

export const addMonths = (s: string, n: number) => {
  const d = toDate(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return dateStr(d);
};

const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
export const prettyDate = (s: string) => {
  const d = toDate(s);
  const t = today();
  if (s === t) return '今天';
  if (s === addDays(t, -1)) return '昨天';
  return `${d.getMonth() + 1}月${d.getDate()}日 週${WEEK[d.getDay()]}`;
};

export const CURRENCIES: Record<string, string> = {
  TWD: 'NT$',
  USD: 'US$',
  JPY: '¥',
  EUR: '€',
  HKD: 'HK$',
  CNY: 'CN¥',
  KRW: '₩',
  GBP: '£',
};

export const money = (n: number, cur = 'TWD') => {
  const sym = CURRENCIES[cur] ?? cur + ' ';
  const sign = n < 0 ? '-' : '';
  const v = Math.abs(n);
  const s = v.toLocaleString('zh-TW', { maximumFractionDigits: v % 1 ? 2 : 0 });
  return `${sign}${sym}${s}`;
};

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

/** Deterministic hash, used to give each forest day a stable tree type. */
export const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** Resize an uploaded image to fit `max` px and return a data URL (keeps transparency). */
export const fileToDataUrl = (file: File, max = 512): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = url;
  });

export const download = (name: string, text: string, type = 'text/plain') => {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
