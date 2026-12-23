import type { Find, State } from './store';
import { addDays, pick, today, toDate, uid } from './utils';

/** Shiny things a crow brings home. */
const FINDS: { icon: string; name: string }[] = [
  { icon: '🐚', name: '彩虹貝殼' },
  { icon: '🔑', name: '舊銅鑰匙' },
  { icon: '🪙', name: '古老銅板' },
  { icon: '💠', name: '藍色玻璃珠' },
  { icon: '🪶', name: '彩色羽毛' },
  { icon: '🔔', name: '小銀鈴' },
  { icon: '🍁', name: '紅楓葉書籤' },
  { icon: '🌰', name: '金色橡果' },
  { icon: '🧭', name: '迷你羅盤' },
  { icon: '🧷', name: '閃亮別針' },
  { icon: '🫧', name: '會發光的彈珠' },
  { icon: '🪨', name: '心形小石頭' },
  { icon: '⭐', name: '掉下來的星星' },
  { icon: '🎐', name: '風鈴碎片' },
  { icon: '🍄', name: '迷你蘑菇' },
];

/** Rarer treasures, only from giving up a wish in the nest. */
export const TREASURES: { icon: string; name: string }[] = [
  { icon: '💎', name: '冷靜鑽石' },
  { icon: '🔮', name: '月光水晶球' },
  { icon: '👑', name: '小烏鴉王冠' },
  { icon: '🏺', name: '森林古甕' },
  { icon: '💍', name: '銀色戒指' },
  { icon: '🪩', name: '閃亮迪斯可球' },
  { icon: '🗝️', name: '寶箱金鑰匙' },
  { icon: '🌙', name: '彎彎月亮石' },
];

const PLACES = ['山上的瀑布', '河邊的蘆葦叢', '城市的屋頂', '海邊的燈塔', '老街的屋簷', '雲上的小島', '夜市的燈籠下', '圖書館的窗台', '竹林深處', '鐵道旁的花田'];
const MEETS = ['一隻愛唱歌的麻雀', '迷路的小刺蝟', '很會講故事的老貓頭鷹', '一群跳舞的螢火蟲', '害羞的松鼠', '戴眼鏡的青蛙', '會說台語的白鷺鷥', '在曬太陽的烏龜'];
const DOINGS = ['一起看了日落', '比賽誰飛得比較高', '分享了一顆藍莓', '躲了一場大雨', '數了一整晚的星星', '幫忙找回掉下來的帽子', '聽了一首很長的歌'];

export function daysBetween(from: string, to: string) {
  return Math.max(0, Math.round((toDate(to).getTime() - toDate(from).getTime()) / 864e5));
}

/** Make the story and the souvenir for an adventure that lasted `days` days. */
export function makeAdventure(name: string, days: number): Find {
  const f = pick(FINDS);
  const place = pick(PLACES);
  const lines = [`${name}飛到了${place}，`];
  lines.push(`遇到${pick(MEETS)}，${pick(DOINGS)}。`);
  if (days >= 3) lines.push(`後來又跟著風走了好遠，在${pick(PLACES)}過了一夜。`);
  lines.push(`回家的路上撿到了${f.name}，說要送給你 ${f.icon}`);
  return { id: uid(), icon: f.icon, name: f.name, story: lines.join(''), date: today() };
}

export function makeTreasure(item: string): Find {
  const t = pick(TREASURES);
  return { id: uid(), icon: t.icon, name: t.name, story: `你放下了「${item}」，鳥巢裡長出了${t.name}。`, date: today(), rare: true };
}

/** The last day with any entry, or null if the user has never logged. */
export function lastLogged(days: Set<string>) {
  let last: string | null = null;
  for (const d of days) if (!last || d > last) last = d;
  return last;
}

/** 墨墨 goes on an adventure once a whole day passes without an entry. */
export function shouldLeave(s: State, days: Set<string>) {
  if (s.pet.away) return null;
  const last = lastLogged(days);
  if (!last) return null;
  const y = addDays(today(), -1);
  return last < y ? addDays(last, 1) : null;
}

export const FEATHER_PRICE = 40;

/** A feather can keep the streak when exactly yesterday was missed and the day before had an entry. */
export function canPatchYesterday(days: Set<string>) {
  const t = today();
  const y = addDays(t, -1);
  return !days.has(y) && days.has(addDays(t, -2));
}
