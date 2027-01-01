/** Where to buy everyday things for less in Taiwan. General, public data, each with the date it was checked. */
export interface Shop {
  cat: string;
  what: string;
  where: string;
  /** Card id from cards.ts that suits this place best, if any. */
  card?: string;
  cardHow?: string;
  tip: string;
  src: string;
  keys: string;
}

export const SHOPS: Shop[] = [
  { cat: '超市日用', what: '鮮奶、蛋、蔬菜、麵包', where: '全聯', card: 'cube', cardHow: '切「全支付」，用全支付或 PX Pay 付款', tip: '週末常有特價和買一送一，快到期的即期品另外打折', src: '數位時代 2026/12/16、台灣懶人包 2026/8/19', keys: '全聯 超市 蛋 牛奶 菜 即期' },
  { cat: '超市日用', what: '泡麵、飲料箱購、進口零食', where: '家樂福', card: 'jiho', cardHow: '一般消費 2%', tip: '每週三是會員日，箱購比較有機會便宜', src: '台灣懶人包 2026/8/19', keys: '家樂福 量販 泡麵 飲料 零食' },
  { cat: '超市日用', what: '水、衛生紙、洗衣精這類重的東西', where: '酷澎', card: 'cube', cardHow: '切「玩數位」', tip: '非會員滿 490 元免運，沒滿一筆收 60 元，WOW 會員月繳 59 元，火箭速配不限金額免運，一個月買兩次以上才划算', src: '安錢感 2026/7/28', keys: '水 衛生紙 洗衣精 箱購 coupang 運費' },
  { cat: '網購', what: '什麼都有的網購', where: '蝦皮', card: 'cube', cardHow: '切「玩數位」', tip: '蝦皮 VIP 月繳 59 元，店到店滿 49 元免運，先從 LINE 購物或 ShopBack 點進去再結帳，可以多拿回饋', src: 'T 客邦 2026/1/11', keys: '蝦皮 shopee 網購 免運 vip' },
  { cat: '網購', what: '3C、家電、書', where: 'momo 或 PChome', card: 'cube', cardHow: 'momo 在「玩數位」名單內', tip: '大件的先用 BigGo 比價並看歷史價格，避開先漲價再打折的假優惠', src: '數位時代 2026/12/16', keys: 'momo pchome 3c 家電 書 比價 biggo' },
  { cat: '網購', what: '網購前先拿回饋', where: 'LINE 購物或 ShopBack', tip: 'LINE 購物回饋 LINE POINTS，沒有提領門檻，點數 180 天內要用掉，ShopBack 回饋現金，滿 200 元才能提領，兩邊都不限付款方式，可以再疊信用卡', src: 'Roo.Cash 2026/3/22', keys: '回饋網 line購物 shopback 導購 點數' },
  { cat: '藥妝', what: '保養品、藥品、清潔用品', where: '屈臣氏或康是美', card: 'cube', cardHow: '切「樂饗購」', tip: '屈臣氏嘉年華到 2027/1/18，千件指定商品「加 1 元多 1 件」，1/17 是點金 VIP 購物日', src: '蕃新聞 2026/12/24', keys: '屈臣氏 康是美 藥妝 保養 清潔' },
  { cat: '衣服', what: '基本款衣服、褲子', where: 'UNIQLO 門市或 App', card: 'jiho', cardHow: '國內 2%＋日系品牌 4%', tip: 'App 會員有專屬優惠券，期間限定價會換檔，不急的東西等限定價再買', src: '工商時報 2026/12/24、UNIQLO 官網', keys: 'uniqlo 衣服 褲子 優衣庫' },
  { cat: '吃飯', what: '外送', where: 'foodpanda 或 Uber Eats', card: 'cube', cardHow: '切「樂饗購」', tip: '兩家 2026 下半年都調高了每單費用，Uber One 月費從 120 元漲到 199 元，一個月叫不到四五次就不用訂閱，自己去拿最便宜', src: '數位時代 2026/11/10', keys: '外送 foodpanda uber 熊貓' },
  { cat: '吃飯', what: '速食、咖啡', where: '門市用 LINE Pay', card: 'laidian', cardHow: '偶數日指定通路最高 7%', tip: '賴點卡國內 LINE Pay 2%，每月偶數日在指定速食、咖啡、連鎖餐飲再加 5%，要先登錄', src: '工商時報 2026/12/29', keys: '麥當勞 咖啡 速食 早餐 linepay' },
  { cat: '超商', what: '超商買東西', where: '7-ELEVEN、全家', card: 'cube', cardHow: '7-ELEVEN 切「台塑家」，全家切「集精選」或「台塑家」', tip: '7-ELEVEN 從 2027/1/1 起只算「台塑家」，同一天只能算一個方案，出門前切好', src: '數位時代 2026/12/16', keys: '超商 7-11 全家 小七' },
];

export function shopMatches(s: Shop, q: string) {
  const text = `${s.cat} ${s.what} ${s.where} ${s.keys}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => text.includes(w));
}

export const SOURCES: [string, string][] = [
  ['國泰 CUBE 2027 上半年權益，數位時代 2026/12/16', 'https://www.bnext.com.tw/article/93530/cathay-cube-card-2027-h1-benefits'],
  ['聯邦吉鶴卡 2027，工商時報 2026/12/24', 'https://www.ctee.com.tw/news/20261224701106-430404'],
  ['聯邦賴點卡 2027，工商時報 2026/12/29', 'https://www.ctee.com.tw/news/20261229701836-430404'],
  ['永豐 DAWAY，Money101 2026/9/14', 'https://www.money101.com.tw/blog/永豐銀行daway卡'],
  ['LINE 購物和 ShopBack 比較，Roo.Cash 2026/3/22', 'https://roo.cash/blog/line-shopping-shopback-comparison/'],
  ['酷澎 WOW 會員，安錢感 2026/7/28', 'https://www.cashfeel.com.tw/article/酷澎-wow會員-coupang'],
  ['蝦皮 VIP，T 客邦 2026/1/11', 'https://www.techbang.com/posts/127367-shopee-2026-unlimited-free-shipping-vip'],
  ['外送平台費與 Uber One，數位時代 2026/11/10', 'https://www.bnext.com.tw/article/93002/foodpanda-platform-fee-increase-2026'],
  ['屈臣氏 2027 嘉年華，蕃新聞 2026/12/24', 'https://n.yam.com/Article/20261224355093'],
  ['超市比價與會員日，台灣懶人包 2026/8/19', 'https://www.twneed.org/post/532.html'],
];
