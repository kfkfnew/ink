import { PotionDef } from '../types';

export const POTION_DEFS: Record<string, PotionDef> = {
  red_ink: {
    id: 'red_ink',
    name: '赤红墨水',
    target: 'enemy',
    description: '对目标敌人造成 20 点伤害。',
    color: '#C93333',
    art: 'bottle_red',
  },
  blue_ink: {
    id: 'blue_ink',
    name: '湛蓝墨水',
    target: 'self',
    description: '立刻获得 15 点格挡。',
    color: '#1F57A4',
    art: 'bottle_blue',
  },
  green_ink: {
    id: 'green_ink',
    name: '碧绿毒墨',
    target: 'enemy',
    description: '对目标敌人施加 7 层晕染。',
    color: '#1E7D58',
    art: 'bottle_green',
  },
  bold_ink: {
    id: 'bold_ink',
    name: '浓缩黑墨',
    target: 'self',
    description: '本场战斗获得 2 点力量。',
    color: '#1B2432',
    art: 'bottle_black',
  },
  mint_water: {
    id: 'mint_water',
    name: '薄荷润纸水',
    target: 'self',
    description: '回复 14 点生命值。',
    color: '#2A9D8F',
    art: 'bottle_mint',
  },
  sketch_elixir: {
    id: 'sketch_elixir',
    name: '速写灵液',
    target: 'self',
    description: '抽 3 张牌。',
    color: '#7C4DFF',
    art: 'bottle_draw',
  },
  energy_drop: {
    id: 'energy_drop',
    name: '高压墨囊',
    target: 'self',
    description: '本回合获得 2 点能量。',
    color: '#B9770E',
    art: 'bottle_amber',
  },
  correction_fluid: {
    id: 'correction_fluid',
    name: '强效涂改液',
    target: 'all_enemies',
    description: '对所有敌人施加 2 层虚弱与 2 层易伤。',
    color: '#5A6475',
    art: 'bottle_white',
  },
};

export function getRandomPotionId(): string {
  const keys = Object.keys(POTION_DEFS);
  return keys[Math.floor(Math.random() * keys.length)];
}
