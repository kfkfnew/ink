export const MAX_ASCENSION = 12;
export const TOTAL_ACTS = 3;
export const FLOORS_PER_ACT = 12;
export const TOTAL_RUN_FLOORS = TOTAL_ACTS * FLOORS_PER_ACT;

export interface ActMeta {
  act: 1 | 2 | 3;
  title: string;
  shortTitle: string;
  subtitle: string;
  floorOffset: number;
}

export const ACT_META: Record<1 | 2 | 3, ActMeta> = {
  1: {
    act: 1,
    title: '第一幕 · 线稿学园',
    shortTitle: '第一幕',
    subtitle: 'F1–F12',
    floorOffset: 0,
  },
  2: {
    act: 2,
    title: '第二幕 · 墨海回廊',
    shortTitle: '第二幕',
    subtitle: 'F13–F24',
    floorOffset: 12,
  },
  3: {
    act: 3,
    title: '第三幕 · 终焉书庭',
    shortTitle: '第三幕',
    subtitle: 'F25–F36',
    floorOffset: 24,
  },
};

export interface AscensionLevelDef {
  level: number;
  title: string;
  desc: string;
}

export const ASCENSION_LEVELS: AscensionLevelDef[] = [
  { level: 1, title: '精英密布', desc: '地图中精英节点增多，且精英最大生命值 +10%。' },
  { level: 2, title: '锐利笔锋', desc: '普通敌人的攻击伤害 +10%。' },
  { level: 3, title: '重墨威压', desc: '精英与 Boss 的攻击伤害 +12%。' },
  { level: 4, title: '厚重纸页', desc: '普通敌人最大生命 +10%，Boss 最大生命 +12%。' },
  { level: 5, title: '残页开局', desc: '开局时承受磨损，初始生命值降低 10%。' },
  { level: 6, title: '稀薄墨息', desc: '跨幕休整回复的已损生命比例由 75% 降至 60%。' },
  { level: 7, title: '文具通胀', desc: '商店所有商品与删牌价格提高 15%。' },
  { level: 8, title: '疲惫旅途', desc: '初始最大生命 -6，且篝火休息回复量 -15%。' },
  { level: 9, title: '狭窄笔袋', desc: '药水槽位由 3 格缩减为 2 格。' },
  { level: 10, title: '先天墨渍', desc: '开局主牌组额外混入 1 张干扰牌「墨渍」。' },
  { level: 11, title: '铁腕法则', desc: '所有敌人开局获得 +1 力量（Boss 获得 +2 力量）。' },
  { level: 12, title: '终极绝笔', desc: '战斗金币收益 -20%，且全体敌人最大生命额外 +15%。' },
];

export interface AscensionModifiers {
  level: number;
  extraEliteChance: number;
  eliteHpMult: number;
  normalDmgMult: number;
  eliteBossDmgMult: number;
  normalHpMult: number;
  bossHpMult: number;
  startHpMult: number;
  actHealRatio: number;
  shopPriceMult: number;
  maxHpPenalty: number;
  campfireHealMult: number;
  potionSlots: number;
  startInkBlots: number;
  enemyStartStrength: number;
  bossStartStrength: number;
  combatGoldMult: number;
  allEnemyHpMult: number;
}

export function getAscensionModifiers(level: number): AscensionModifiers {
  const lv = Math.max(0, Math.min(MAX_ASCENSION, Math.floor(level || 0)));
  return {
    level: lv,
    extraEliteChance: lv >= 1 ? 0.08 : 0,
    eliteHpMult: lv >= 1 ? 1.1 : 1,
    normalDmgMult: lv >= 2 ? 1.1 : 1,
    eliteBossDmgMult: lv >= 3 ? 1.12 : 1,
    normalHpMult: lv >= 4 ? 1.1 : 1,
    bossHpMult: lv >= 4 ? 1.12 : 1,
    startHpMult: lv >= 5 ? 0.9 : 1,
    actHealRatio: lv >= 6 ? 0.6 : 0.75,
    shopPriceMult: lv >= 7 ? 1.15 : 1,
    maxHpPenalty: lv >= 8 ? 6 : 0,
    campfireHealMult: lv >= 8 ? 0.85 : 1,
    potionSlots: lv >= 9 ? 2 : 3,
    startInkBlots: lv >= 10 ? 1 : 0,
    enemyStartStrength: lv >= 11 ? 1 : 0,
    bossStartStrength: lv >= 11 ? 2 : 0,
    combatGoldMult: lv >= 12 ? 0.8 : 1,
    allEnemyHpMult: lv >= 12 ? 1.15 : 1,
  };
}
