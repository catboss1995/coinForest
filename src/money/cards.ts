/**
 * Taiwan credit card rewards, gathered from bank notices and news.
 * This is public, general data: it says nothing about which cards a user holds.
 * Each card carries the date its figures were checked. Cards marked `y: 2026`
 * still use 2026 figures and may have changed on 1/1.
 */

export interface Card {
  id: string;
  name: string;
  bank: string;
  /** Card face colours for the little drawn card. */
  bg: string;
  fg: string;
  /** Everyday domestic rate when no special deal applies, if known. */
  base?: number;
  /** Year the reward figures are from. */
  y: 2026 | 2027;
  /** Where the figures come from and when they were checked. */
  src: string;
  points: string[];
  /** Setup steps a cardholder should do once, shown as a checklist. */
  setup: string[];
}

export const CARDS: Card[] = [
  {
    id: 'cube', base: 0.3, name: 'CUBE', bank: '國泰世華', bg: '#cfd6c4', fg: '#3b4a35', y: 2027,
    src: '數位時代 2026/12/16，2027/1/1～6/30 方案',
    points: [
      '玩數位：Netflix、Spotify、YouTube Premium、Google Play、ChatGPT、Claude、Gemini、蝦皮、momo、酷澎',
      '樂饗購：屈臣氏、康是美、foodpanda、Uber Eats、麥當勞',
      '趣旅行：高鐵、Uber、Klook、KKday、Agoda、指定航空與飯店',
      '以上三個方案 Level 1 是 2%，Level 2 是 3%，Level 3 是 3.3%',
      '集精選（全家、LOPIA、中油直營）、台塑家（7-ELEVEN、全家、台塑石油）、全支付（全聯）都是 2%',
      '全聯要用全支付或 PX Pay 綁 CUBE 付款，直接刷卡沒有 2%',
      '同一天只能算一個方案，出門前先在 CUBE App 切好',
      '3/1 起每月回饋上限改成信用額度＋20 萬，壽星月最高 10%',
    ],
    setup: ['設本人帳戶自動扣繳，或用 CUBE App 繳卡費，升到 Level 2', '把 CUBE App 的方案切換放在手機桌面，出門前切好'],
  },
  {
    id: 'jiho', base: 2, name: '吉鶴卡', bank: '聯邦銀行', bg: '#1f2a44', fg: '#e9d7a8', y: 2027,
    src: '工商時報 2026/12/24',
    points: [
      '國內一般消費 2%，日本實體 3.5%，都要聯邦帳戶扣繳並登錄',
      '日本用 Apple Pay 或 Google Pay 再加 2.5%，最高 6%',
      '日本 7-ELEVEN、LAWSON、迪士尼、環球影城、AEON、BIC CAMERA 等 11 家再加 3%',
      '國內 50 多個日系品牌加碼 4%',
      '登錄前的消費不補，日本以外的海外消費別刷',
    ],
    setup: ['設聯邦銀行帳戶自動扣繳卡費', '登錄 2027 回饋加碼'],
  },
  {
    id: 'laidian', base: 1, name: '賴點卡', bank: '聯邦銀行', bg: '#06c755', fg: '#ffffff', y: 2027,
    src: '工商時報 2026/12/29',
    points: [
      '國內 2%：原本 1%，設聯邦帳戶扣繳並登錄後，LINE Pay 消費再加 1%',
      '每月偶數日用 LINE Pay 在指定速食、咖啡、生活百貨與連鎖餐飲，再加 5%',
      '國外 3%，無上限，新增部分歐洲指定國家',
      '2027/6/30 前新辦卡，核卡後 6 個月 LINE Pay 再加 6%，最高 3,600 點',
    ],
    setup: ['設聯邦銀行帳戶自動扣繳卡費', '登錄 2027 國內 LINE Pay 加碼', '看一下偶數日的指定通路名單'],
  },
  {
    id: 'ctbclp', base: 1, name: 'LINE Pay 卡', bank: '中國信託', bg: '#2b2b2b', fg: '#06c755', y: 2026,
    src: '2026 年資料，2027 方案還沒查到',
    points: ['國內 1%、國外實體 2.8%', '想申請鼎極卡才需要把消費集中在這張'],
    setup: [],
  },
  {
    id: 'daway', base: 0.5, name: 'DAWAY 卡', bank: '永豐銀行', bg: '#d7263d', fg: '#ffffff', y: 2026,
    src: 'Money101 2026/9/14，2026 下半年方案到 12/31',
    points: [
      '綁 LINE Pay：舊戶完成 DAWAY GO 國內最高 2%、國外最高 4%',
      'DAWAY GO 要永豐帳戶扣繳、改電子帳單、加入網銀並做投資屬性問卷',
      '沒綁 LINE Pay 或分期的消費不算',
    ],
    setup: ['完成 DAWAY GO 三項任務'],
  },
  {
    id: 'eco', base: 1, name: 'eco 永續卡', bank: '星展銀行', bg: '#2e6b4f', fg: '#e6f2ea', y: 2026,
    src: '2026 年資料',
    points: ['國內 1%，指定海外地區實體最高 5%，有上限', '電動車充電等 eco 通路最高 10%'],
    setup: [],
  },
  {
    id: 'uniopen', base: 1, name: 'uniopen 卡', bank: '中國信託', bg: '#f08a24', fg: '#ffffff', y: 2026,
    src: '2026 年資料',
    points: ['國內 1%、國外 2%', '統一集團通路綁 icash Pay 最高 11%，有條件和上限'],
    setup: [],
  },
  {
    id: 'lalaport', name: 'LaLaport 卡', bank: '中國信託', bg: '#3d5a80', fg: '#ffffff', y: 2026,
    src: '2026 年資料',
    points: ['館內餐飲最高 4%，生日月 6%', '每天免費停車 2 小時'],
    setup: [],
  },
  {
    id: 'panda', base: 1, name: 'foodpanda 卡', bank: '中國信託', bg: '#d70f64', fg: '#ffffff', y: 2026,
    src: '2026 年資料',
    points: ['一般 1%', 'foodpanda 再加 4%，每月上限 200 點'],
    setup: [],
  },
  {
    id: 'twm', base: 1, name: '台灣大哥大卡', bank: '台北富邦', bg: '#ff6a00', fg: '#ffffff', y: 2026,
    src: '2026 年資料',
    points: ['台灣大 5G 電信費 3.5%，當月新增消費要滿 5,000 元', '其他消費 1%'],
    setup: [],
  },
  {
    id: 'megaone', base: 0.5, name: 'Mega One 卡', bank: '兆豐銀行', bg: '#8c1c2b', fg: '#f4e3c3', y: 2026,
    src: '2026 年資料',
    points: ['國內 0.5%，電子帳單 1%，最高 2%', '國外 1.5%，最高 3%'],
    setup: [],
  },
  {
    id: 'rakuten', base: 1.22, name: '樂天 JCB', bank: '台灣樂天', bg: '#bf0000', fg: '#ffffff', y: 2026,
    src: '2026 年資料',
    points: ['國內 1.22%、國外 3%', 'JCB 晶緻卡，可用免費機場貴賓室'],
    setup: [],
  },
];

export const cardOf = (id: string) => CARDS.find((c) => c.id === id);

/** 'L' = depends on the CUBE level (2% / 3% / 3.3%). */
export type Rate = number | 'L';

export interface Option {
  card: string;
  /** Used to rank the options; a "最高" figure counts as its ceiling. */
  rate: Rate;
  label?: string;
  how: string;
}

export interface Situation {
  cat: string;
  /** Paid abroad, so a card's domestic rate doesn't apply. */
  abroad?: boolean;
  name: string;
  keys: string;
  options: Option[];
}

export const CUBE_RATE: Record<1 | 2 | 3, number> = { 1: 2, 2: 3, 3: 3.3 };

export const SITUATIONS: Situation[] = [
  { cat: '網購訂閱', name: '蝦皮、momo、酷澎', keys: '網購 shopee coupang 購物', options: [{ card: 'cube', rate: 'L', how: '切「玩數位」' }] },
  { cat: '網購訂閱', name: 'Claude、ChatGPT、Gemini', keys: '訂閱 ai openai', options: [{ card: 'cube', rate: 'L', how: '切「玩數位」' }] },
  { cat: '網購訂閱', name: 'Netflix、Spotify、YouTube、Google Play', keys: '訂閱 影音 串流 google apple', options: [{ card: 'cube', rate: 'L', how: '切「玩數位」' }] },
  { cat: '吃飯', name: 'foodpanda、Uber Eats', keys: '外送 熊貓 ubereats', options: [{ card: 'panda', rate: 5, how: '只有 foodpanda，每月加碼上限 200 點' }, { card: 'cube', rate: 'L', how: '切「樂饗購」' }] },
  { cat: '吃飯', name: '麥當勞、速食', keys: '速食 漢堡 mcdonald 早餐', options: [{ card: 'laidian', rate: 7, label: '最高 7%', how: '偶數日用 LINE Pay，要先登錄、在指定名單內' }, { card: 'cube', rate: 'L', how: '麥當勞切「樂饗購」' }] },
  { cat: '吃飯', name: '咖啡、連鎖餐飲', keys: '咖啡 星巴克 餐廳 linepay', options: [{ card: 'laidian', rate: 7, label: '最高 7%', how: '偶數日用 LINE Pay，要先登錄、在指定名單內' }, { card: 'jiho', rate: 2, how: '一般消費，要扣繳並登錄' }] },
  { cat: '吃飯', name: 'LaLaport 館內餐飲', keys: '三井 百貨 停車', options: [{ card: 'lalaport', rate: 4, label: '最高 4%', how: '每天免費停車 2 小時' }, { card: 'jiho', rate: 2, how: '一般消費，要扣繳並登錄' }] },
  { cat: '超市超商', name: '全聯', keys: '超市 px pay pxpay 大全聯', options: [{ card: 'cube', rate: 2, how: '切「全支付」，用全支付或 PX Pay 付款' }] },
  { cat: '超市超商', name: '7-ELEVEN', keys: '小七 7-11 711 超商', options: [{ card: 'uniopen', rate: 11, label: '最高 11%', how: '綁 icash Pay，有條件和上限' }, { card: 'cube', rate: 2, how: '切「台塑家」' }] },
  { cat: '超市超商', name: '全家', keys: '超商 familymart', options: [{ card: 'cube', rate: 2, how: '切「集精選」或「台塑家」' }] },
  { cat: '超市超商', name: 'LOPIA', keys: '超市 日系', options: [{ card: 'cube', rate: 2, how: '切「集精選」' }, { card: 'jiho', rate: 2, how: '一般消費，要扣繳並登錄' }] },
  { cat: '購物', name: '屈臣氏、康是美', keys: '藥妝 美妝 watsons', options: [{ card: 'cube', rate: 'L', how: '切「樂饗購」' }] },
  { cat: '購物', name: 'UNIQLO、大創等日系品牌', keys: '日系 daiso 優衣庫 衣服', options: [{ card: 'jiho', rate: 6, how: '國內 2%＋日系品牌 4%，要扣繳並登錄' }] },
  { cat: '日常', name: '國內一般消費', keys: '其他 看醫生 家具 ikea 家樂福 日常 診所', options: [{ card: 'jiho', rate: 2, how: '要聯邦帳戶扣繳並登錄' }, { card: 'megaone', rate: 2, label: '最高 2%', how: '要符合兆豐的加碼條件' }, { card: 'rakuten', rate: 1.22, how: '' }, { card: 'laidian', rate: 1, how: '用 LINE Pay 付是 2%' }, { card: 'ctbclp', rate: 1, how: '' }, { card: 'eco', rate: 1, how: '' }] },
  { cat: '日常', name: 'LINE Pay 付款', keys: 'linepay 行動支付', options: [{ card: 'laidian', rate: 2, how: '要扣繳並登錄' }, { card: 'daway', rate: 2, label: '最高 2%', how: '舊戶要完成 DAWAY GO' }, { card: 'ctbclp', rate: 1, how: '' }] },
  { cat: '日常', name: '加油', keys: '中油 台塑 汽油', options: [{ card: 'cube', rate: 2, how: '中油直營切「集精選」，台塑切「台塑家」' }] },
  { cat: '日常', name: '台灣大哥大電信費', keys: '電話費 手機 5g', options: [{ card: 'twm', rate: 3.5, how: '當月新增消費滿 5,000 元' }] },
  { cat: '日常', name: '電動車充電', keys: 'tesla 充電', options: [{ card: 'eco', rate: 10, label: '最高 10%', how: '直接刷卡，有上限' }, { card: 'cube', rate: 2, how: '充電停車業者切「集精選」' }] },
  { cat: '日常', name: '保費', keys: '保險', options: [{ card: 'laidian', rate: 1, label: '約 1%', how: '' }, { card: 'megaone', rate: 1, label: '約 1%', how: '' }, { card: 'eco', rate: 1, label: '約 1%', how: '' }] },
  { cat: '出國旅遊', name: '高鐵、Agoda、Klook', keys: '訂房 飯店 旅遊 kkday uber', options: [{ card: 'cube', rate: 'L', how: '切「趣旅行」' }] },
  { cat: '出國旅遊', abroad: true, name: '日本實體店', keys: '東京 大阪 日圓 日本', options: [{ card: 'jiho', rate: 6, how: '用 Apple Pay 或 Google Pay，刷實體卡是 3.5%' }, { card: 'laidian', rate: 3, how: '' }, { card: 'rakuten', rate: 3, how: '' }, { card: 'ctbclp', rate: 2.8, how: '' }] },
  { cat: '出國旅遊', abroad: true, name: '日本迪士尼、環球影城、BIC CAMERA', keys: '樂園 電器 aeon lawson 日本', options: [{ card: 'jiho', rate: 9, how: '手機付 6%＋指定通路 3%，先登錄' }] },
  { cat: '出國旅遊', abroad: true, name: '日本以外的國家', keys: '韓國 泰國 美國 歐洲 海外', options: [{ card: 'eco', rate: 5, label: '最高 5%', how: '指定地區，有上限' }, { card: 'daway', rate: 4, label: '最高 4%', how: '綁 LINE Pay，舊戶要完成 DAWAY GO' }, { card: 'laidian', rate: 3, how: '無上限' }, { card: 'ctbclp', rate: 2.8, how: '' }] },
];

export const rateNum = (r: Rate, level: 1 | 2 | 3) => (r === 'L' ? CUBE_RATE[level] : r);
export const rateText = (o: Option, level: 1 | 2 | 3) => o.label ?? `${rateNum(o.rate, level)}%`;

/** Options for a situation, best first. With `mine`, only cards the user holds. */
export function ranked(s: Situation, level: 1 | 2 | 3, mine?: string[]) {
  const list = mine ? s.options.filter((o) => mine.includes(o.card)) : s.options;
  return [...list].sort((a, b) => rateNum(b.rate, level) - rateNum(a.rate, level));
}

/** Sentence piece for a rate: 「能拿到 6%」 or 「最高能拿到 7%」. */
export const canGet = (o: Option, level: 1 | 2 | 3) => {
  const t = rateText(o, level);
  return t.startsWith('最高 ') ? `最高能拿到 ${t.slice(3)}` : t.startsWith('約 ') ? `大約能拿到 ${t.slice(2)}` : `能拿到 ${t}`;
};

/** The held card with the best everyday domestic rate. */
export function bestBase(mine: string[]) {
  return CARDS.filter((c) => mine.includes(c.id) && c.base != null).sort((a, b) => b.base! - a.base!)[0];
}

export function matches(s: Situation, q: string) {
  const text = `${s.cat} ${s.name} ${s.keys} ${s.options.map((o) => cardOf(o.card)?.name ?? '').join(' ')}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => text.includes(w));
}

/** Dated reminders that apply to everyone holding a given card. */
export const CARD_DATES: { card: string; date: string; text: string }[] = [
  { card: 'cube', date: '2027-03-01', text: 'CUBE 每月回饋上限改成信用額度＋20 萬' },
  { card: 'cube', date: '2027-06-30', text: 'CUBE 上半年方案結束，記得看下半年公告' },
  { card: 'laidian', date: '2027-06-30', text: '賴點卡新戶加碼申辦截止' },
];
