export interface ShopItem {
  id: string;
  name: string;
  icon: string;
  price: number;
  type: 'acc' | 'deco';
  minLevel?: number;
}

export const SHOP: ShopItem[] = [
  { id: 'bow', name: '蝴蝶結', icon: '🎀', price: 40, type: 'acc' },
  { id: 'flower', name: '小花', icon: '🌼', price: 30, type: 'acc' },
  { id: 'cap', name: '棒球帽', icon: '🧢', price: 80, type: 'acc', minLevel: 3 },
  { id: 'glasses', name: '墨鏡', icon: '🕶️', price: 120, type: 'acc', minLevel: 5 },
  { id: 'tophat', name: '紳士帽', icon: '🎩', price: 200, type: 'acc', minLevel: 8 },
  { id: 'crown', name: '皇冠', icon: '👑', price: 500, type: 'acc', minLevel: 12 },
  { id: 'mushroom', name: '蘑菇', icon: '🍄', price: 20, type: 'deco' },
  { id: 'sunflower', name: '向日葵', icon: '🌻', price: 25, type: 'deco' },
  { id: 'rock', name: '石頭', icon: '🪨', price: 15, type: 'deco' },
  { id: 'nest', name: '鳥巢', icon: '🪺', price: 50, type: 'deco', minLevel: 2 },
  { id: 'bench', name: '長椅', icon: '🪑', price: 60, type: 'deco', minLevel: 2 },
  { id: 'lantern', name: '燈籠', icon: '🏮', price: 80, type: 'deco', minLevel: 3 },
  { id: 'rabbit', name: '貓頭鷹鄰居', icon: '🦉', price: 150, type: 'deco', minLevel: 4 },
  { id: 'hut', name: '小木屋', icon: '🛖', price: 300, type: 'deco', minLevel: 6 },
  { id: 'fountain', name: '噴泉', icon: '⛲', price: 400, type: 'deco', minLevel: 8 },
  { id: 'castle', name: '城堡', icon: '🏰', price: 1000, type: 'deco', minLevel: 15 },
];

/** Rare finds, unlocked by streak milestones — shown in the forest. */
export const RARES = [
  { streak: 3, icon: '🐦', name: '麻雀訪客' },
  { streak: 7, icon: '🌟', name: '金色橡樹' },
  { streak: 14, icon: '🦌', name: '森林小鹿' },
  { streak: 30, icon: '🌈', name: '彩虹' },
  { streak: 60, icon: '🦚', name: '孔雀長老' },
  { streak: 100, icon: '🐉', name: '守護龍' },
];
