import { pick } from './utils';

/** How 墨墨 talks. Only the words change; rewards are the same for every personality. */
export type Personality = 'gentle' | 'roast' | 'nag';

export const PERSONALITIES: { id: Personality; label: string; icon: string; sample: string }[] = [
  { id: 'gentle', label: '溫柔打氣', icon: '🌸', sample: '記下來了！你今天也很努力喔 💕' },
  { id: 'roast', label: '嘴砲吐槽', icon: '😏', sample: '又是飲料？你的血液大概有一半是珍珠了吧 🧋' },
  { id: 'nag', label: '台式碎碎念', icon: '👵', sample: '一杯手搖 60 塊，一個月就一千八！我們以前哪有在喝這個～' },
];

type Lines = string[];
type Lib = {
  hello: { morning: Lines; noon: Lines; afternoon: Lines; evening: Lines; sleepy: Lines; hungry: Lines; streak: (n: number) => string };
  cat: Record<string, Lines>;
  catDefault: Lines;
  income: (cat: string, icon: string) => Lines;
  many: (n: number) => Lines;
  budgetOver: (label: string, n: number) => string;
  budgetLow: (label: string, n: number) => string;
  budgetOk: (label: string, n: number) => string;
  noSpend: (name: string) => Lines;
  resisted: (amount: string) => Lines;
  resistedCount: (n: number, total: string) => string;
  noAmount: (name: string) => Lines;
  pet: Lines;
  fed: Lines;
  away: (name: string) => Lines;
  back: (name: string) => Lines;
  wishAdd: (item: string) => Lines;
  wishDay7: (item: string) => string;
  wishSkip: (item: string, amount: string) => Lines;
  wishBuy: (item: string) => Lines;
  wishEarly: (item: string, left: number) => Lines;
};

const gentle: Lib = {
  hello: {
    morning: ['早安！今天的早餐吃什麼？', '早安～新的一天，一起把錢顧好！'],
    noon: ['午餐記了嗎？', '中午好！吃飽才有力氣存錢～'],
    afternoon: ['下午茶時間？記得記帳喔～', '今天花了什麼呢？'],
    evening: ['今天辛苦了！花了什麼跟我說說？', '晚上好～睡前記一下帳吧！', '你今天花了什麼？'],
    sleepy: ['呼…好睏…', 'Zzz… 明天也要記帳喔…'],
    hungry: ['肚子有點空空的，可以給我一點堅果嗎？', '玩累了～想吃點心！'],
    streak: (n) => `我們已經連續記帳 ${n} 天了！森林越來越茂密 🌳`,
  },
  cat: {
    餐飲: ['吃飽飽才有精神！', '好好吃的樣子…可以分我一口嗎？', '記下來了，下次也帶我去吃！'],
    交通: ['出門平安～已放進交通。', '移動也是一筆開銷呢，記好了！'],
    購物: ['買了新東西！是需要還是想要呢？😉', '購物記下來了，記得留點給存錢罐～'],
    娛樂: ['適度娛樂很重要！', '玩得開心最重要～'],
    居家: ['家是最溫暖的地方 🏠', '固定開銷記好了！要不要設成重複交易？'],
  },
  catDefault: ['記下來了！', '收到～已經幫你分類好。', '好的，記好囉！'],
  income: (cat, icon) => [`有收入耶！${icon} 森林要長出新芽了～`, `賺錢辛苦了！我幫你收進「${cat}」囉。`],
  many: (n) => [`一次記了 ${n} 筆，好有效率！`, `${n} 筆都收好了～`],
  budgetOver: (l, n) => `${l}超出 ${n} 元了，沒關係，明天我們一起慢慢調回來 🌱`,
  budgetLow: (l, n) => `${l}只剩 ${n} 元，要省一點喔！`,
  budgetOk: (l, n) => `${l}還剩 ${n} 元。`,
  noSpend: (name) => ['一毛都沒花，好厲害！存錢罐笑開了 🐷', '無消費日達成！省下來的都是未來的自己的 ✨', `今天零支出，${name}幫你在森林種一棵安靜的小樹 🌿`],
  resisted: (a) => [`忍住了！好厲害 ✨ 我把 ${a} 變成亮晶晶收起來了`, `想要卻忍住，這比記帳還難耶 💎 ${a} 收好了`, `你好棒！${a} 亮晶晶的，我會好好守著 ✨`],
  resistedCount: (n, t) => `這個月第 ${n} 次忍住，已經省下 ${t}。`,
  noAmount: (name) => [`${name}看不懂金額耶～試試「午餐 120」這樣寫？`, '要告訴我多少錢喔！例如：咖啡 85', '我只會記帳啦 😆 輸入「項目 金額」就可以了！'],
  pet: ['嘿嘿～好舒服 💕', '再摸一下！', '最喜歡你了！', '羽毛蓬蓬的對吧？'],
  fed: ['嗯嗯～好好吃！謝謝你 😋'],
  away: (name) => [`${name}出門冒險了 🎒 記一筆帳，牠就會帶著故事回來`],
  back: (name) => [`${name}冒險回來了！帶了禮物給你 🎁`, `你回來了～${name}也剛好冒險回來 🎒`],
  wishAdd: (item) => [`「${item}」放進鳥巢了 🪺 我幫你守 7 天，到時候再問你還想不想要`],
  wishDay7: (item) => `我守了 7 天「${item}」，你還想要嗎？`,
  wishSkip: (item, a) => [`不買「${item}」了，${a} 變成亮晶晶收起來 ✨ 送你一個寶物！`],
  wishBuy: (item) => [`想了 7 天還是喜歡，那就是真的需要！祝你買得開心 💕`, `「${item}」值得！好好享受它吧 ✨`],
  wishEarly: (item, left) => [`還有 ${left} 天，不過你決定就好，祝你買得開心 💕`],
};

const roast: Lib = {
  hello: {
    morning: ['醒了？錢包也醒了嗎？', '早安，今天打算花多少讓我吐槽？'],
    noon: ['午餐又要吃什麼高級料理了？', '中午了，你的錢包在發抖喔'],
    afternoon: ['下午茶？你的胃比錢包還有野心', '說吧，今天又買了什麼'],
    evening: ['報告時間到，今天的戰績呢？', '晚上好，來自首吧 😏', '今天花了什麼？我準備好吐槽了'],
    sleepy: ['我要睡了，你也別半夜網購 😴', 'Zzz… 夢裡也在幫你數錢…'],
    hungry: ['我餓了，你吃大餐我吃空氣？', '給點吃的，不然我要去你的購物車裡找食物了'],
    streak: (n) => `連續 ${n} 天了，看不出來你這麼有毅力 😏`,
  },
  cat: {
    餐飲: ['又吃？你的胃是無底洞嗎', '吃這麼好，我都要羨慕了', '好啦，人是鐵飯是鋼，記下來了'],
    交通: ['走路不行嗎？好啦開玩笑的，記好了', '移動費用 +1，地球都比你省力'],
    購物: ['又買？購物車是你家開的嗎 🛒', '這個真的需要嗎？我先記下來，但我在看你 👀'],
    娛樂: ['玩得開心，錢包在哭', '娛樂可以，但別玩到月底吃土'],
    居家: ['房租這種東西，連我都救不了你 🏠', '固定開銷記好了，至少這筆不是衝動'],
  },
  catDefault: ['記了記了，別催', '收到，這筆我就不吐槽了', '好，記好了，算你乖'],
  income: (cat, icon) => [`有錢進來了 ${icon} 先別急著花掉喔`, `收進「${cat}」了，這次能撐幾天？😏`],
  many: (n) => [`一口氣 ${n} 筆，是去血拚了吧`, `${n} 筆，你今天很忙喔`],
  budgetOver: (l, n) => `${l}爆了 ${n} 元，恭喜解鎖吃土成就 🪨`,
  budgetLow: (l, n) => `${l}剩 ${n} 元，手放下，慢慢離開購物車`,
  budgetOk: (l, n) => `${l}還剩 ${n} 元，暫時饒過你`,
  noSpend: () => ['今天一毛沒花？是錢包被沒收了嗎？好啦真的很厲害 👏', '零消費！我差點以為你帳號被盜了', '今天沒花錢，難得，我記下來給以後的你炫耀'],
  resisted: (a) => [`忍住了？我看到了，${a} 沒被你敗掉，真的難得 💎`, `居然忍住！${a} 存起來，這才是我認識的你（騙你的，我很驚訝）`, `${a} 保住了，購物車哭了，我笑了 😏`],
  resistedCount: (n, t) => `這個月第 ${n} 次忍住，省了 ${t}，繼續保持，別破功`,
  noAmount: () => ['金額呢？我不會通靈喔', '你要告訴我多少錢啊，例如：咖啡 85', '我是記帳鳥，不是聊天機器人 😏 打「項目 金額」'],
  pet: ['摸夠了沒？…好啦再一下', '哼，才沒有很舒服', '你很閒喔？不過我不討厭'],
  fed: ['還不錯，下次可以更高級一點 😋'],
  away: (name) => [`${name}受不了你沒記帳，出門散心了 🎒 記一筆牠就回來`],
  back: (name) => [`${name}回來了，看你終於記帳，牠勉強原諒你 🎒`, `知道要記帳了？${name}帶了點東西回來`],
  wishAdd: (item) => [`「${item}」先關進鳥巢 🪺 7 天後你可能就忘了它長怎樣`],
  wishDay7: (item) => `「${item}」在鳥巢放 7 天了，還想要？說實話`,
  wishSkip: (item, a) => [`看吧，「${item}」根本不需要，${a} 存起來，送你一個寶物當獎勵 😏`],
  wishBuy: (item) => [`想了 7 天還想要，好啦准了，買吧 🛒`, `「${item}」通過考驗，算它厲害`],
  wishEarly: (item, left) => [`才剩 ${left} 天你就撐不住？好啦你的錢你決定`],
};

const nag: Lib = {
  hello: {
    morning: ['早餐有沒有吃？不要只喝咖啡', '起床了沒？今天出門不要亂花錢喔'],
    noon: ['午餐吃什麼？便當就好，不要每天吃那種貴的', '中午了，有沒有好好吃飯？'],
    afternoon: ['下午又要喝飲料了齁？', '今天花了什麼，跟我講一下'],
    evening: ['回來了喔，今天錢花去哪了？', '晚上了，記帳記一記再睡', '今天有沒有亂買東西？'],
    sleepy: ['這麼晚還不睡，明天又要喝咖啡了', 'Zzz… 早點睡，熬夜又要花錢買保養品…'],
    hungry: ['我肚子餓了，你自己有沒有吃飯？', '給我一點吃的嘛，順便你也去吃飯'],
    streak: (n) => `連續 ${n} 天有記帳，這樣才對嘛，繼續保持`,
  },
  cat: {
    餐飲: ['又在外面吃，自己煮比較省你知不知道', '吃這麼貴，我們以前一個便當才 50 塊', '有吃飽就好，但不要天天這樣吃'],
    交通: ['坐車要錢，能走路就走路，也比較健康', '油錢又漲了齁，記起來了'],
    購物: ['又買！家裡東西都放不下了啦', '買之前有沒有想過真的需要？上次那個都還沒用'],
    娛樂: ['玩可以，但不要玩到忘記存錢', '偶爾放鬆可以啦，不要每天'],
    居家: ['房租水電這些省不了，記好了', '家裡開銷記清楚，月底才知道錢去哪'],
  },
  catDefault: ['好好好，記起來了', '記好了，下次花之前先想一下', '收到，有記就好'],
  income: (cat, icon) => [`有收入了 ${icon} 先存一半起來，不要馬上花光`, `收進「${cat}」了，記得先存起來`],
  many: (n) => [`一次 ${n} 筆？你今天是出去掃貨喔`, `${n} 筆都記了，花這麼多要節制一點`],
  budgetOver: (l, n) => `${l}超過 ${n} 元了！這個月剩下的日子要省一點了啦`,
  budgetLow: (l, n) => `${l}剩 ${n} 元而已，月底還沒到喔`,
  budgetOk: (l, n) => `${l}還有 ${n} 元，不要因為還有就亂花`,
  noSpend: () => ['今天都沒花錢，乖！這樣存錢才存得起來', '一塊都沒花？很好很好，就是要這樣', '零消費！我就知道你可以'],
  resisted: (a) => [`有忍住喔！${a} 省下來了，這才是會過日子`, `對嘛，不買就是省 ${a}，積少成多`, `很好，${a} 存起來，以後要用的地方很多`],
  resistedCount: (n, t) => `這個月已經忍住 ${n} 次，省了 ${t}，比上次進步了`,
  noAmount: () => ['你沒講多少錢啊，這樣我怎麼記', '要講金額啦，像「咖啡 85」這樣', '我只會幫你記帳，打「項目 金額」就好'],
  pet: ['好啦好啦，有摸到了', '摸完記得去記帳喔', '你對我最好了，那今天有沒有亂花錢？'],
  fed: ['好吃！你也要記得吃飯喔 😋'],
  away: (name) => [`${name}出門去了 🎒 你記一筆帳，牠就會回來跟你講外面的事`],
  back: (name) => [`${name}回來了！出去一趟還帶東西回來，比你會存 🎒`, `終於記帳了，${name}在外面都在想你有沒有亂花錢`],
  wishAdd: (item) => [`「${item}」先放鳥巢 🪺 等 7 天，很多東西放一放就不想要了`],
  wishDay7: (item) => `「${item}」放 7 天了，你現在老實講，還想不想要？`,
  wishSkip: (item, a) => [`對嘛，「${item}」不買也沒差，${a} 存起來，送你一個寶物`],
  wishBuy: (item) => [`想了 7 天還想要，那就買吧，買了要好好用喔`, `「${item}」買了不要放著積灰塵`],
  wishEarly: (item, left) => [`還有 ${left} 天你就要買？好吧，你自己的錢，買了要用`],
};

const LIBS: Record<Personality, Lib> = { gentle, roast, nag };

export function voice(p: Personality | undefined): Lib {
  return LIBS[p ?? 'gentle'] ?? gentle;
}

export const say = (lines: Lines) => pick(lines);
