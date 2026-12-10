import { RelicDef } from '../types';

export const RELIC_DEFS: Record<string, RelicDef> = {
  // Starter relics
  fountain_nib: {
    id: 'fountain_nib',
    name: '钢笔尖',
    rarity: 'starter',
    heroClass: 'swordsman',
    description: '每场战斗胜利后，回复 6 点生命值。',
    art: 'nib',
  },
  pink_eraser: {
    id: 'pink_eraser',
    name: '粉红橡皮',
    rarity: 'starter',
    heroClass: 'eraser',
    description: '每场战斗首次擦除手牌时，获得 1 点能量并抽 1 张牌。',
    art: 'eraser',
  },
  ink_cartridge: {
    id: 'ink_cartridge',
    name: '随身墨囊',
    rarity: 'starter',
    heroClass: 'ranger',
    description: '每场战斗第 1 回合开始时，额外抽 2 张牌。',
    art: 'cartridge',
  },

  // Common & Uncommon & Rare stationery relics
  paperclip: {
    id: 'paperclip',
    name: '回形针',
    rarity: 'common',
    description: '每场战斗开始时，获得 1 点力量。',
    art: 'paperclip',
  },
  clear_ruler: {
    id: 'clear_ruler',
    name: '透明直尺',
    rarity: 'common',
    description: '每场战斗第 1 回合开始时，获得 9 点格挡。',
    art: 'ruler',
  },
  sharpener: {
    id: 'sharpener',
    name: '手摇卷笔刀',
    rarity: 'common',
    description: '每场战斗打出的第 1 张攻击牌额外造成 7 点伤害。',
    art: 'sharpener',
  },
  whiteout_pen: {
    id: 'whiteout_pen',
    name: '涂改笔',
    rarity: 'common',
    description: '每场战斗开始时，获得 1 点敏捷。',
    art: 'whiteout',
  },
  sticky_note: {
    id: 'sticky_note',
    name: '便签纸',
    rarity: 'common',
    description: '每场战斗第 1 回合额外获得 1 点能量。',
    art: 'sticky_note',
  },
  glue_stick: {
    id: 'glue_stick',
    name: '固体胶',
    rarity: 'common',
    description: '每场战斗开始时，对所有敌人施加 1 层易伤。',
    art: 'glue',
  },
  stapler: {
    id: 'stapler',
    name: '铁制订书机',
    rarity: 'uncommon',
    description: '单回合每打出 3 张攻击牌，对所有敌人造成 5 点伤害。',
    art: 'stapler',
  },
  red_blue_pencil: {
    id: 'red_blue_pencil',
    name: '红蓝铅笔',
    rarity: 'uncommon',
    description: '单回合每打出 3 张技能牌，获得 5 点格挡。',
    art: 'pencil',
  },
  ink_dropper: {
    id: 'ink_dropper',
    name: '墨水吸管',
    rarity: 'uncommon',
    description: '每击败 1 名敌人，回复 4 点生命值。',
    art: 'dropper',
  },
  metal_compass: {
    id: 'metal_compass',
    name: '金属圆规',
    rarity: 'uncommon',
    description: '每场战斗开始时，获得 3 层荆棘（受攻击反弹伤害）。',
    art: 'compass',
  },
  gold_bookmark: {
    id: 'gold_bookmark',
    name: '金边书签',
    rarity: 'common',
    description: '战斗胜利获得的金币增加 25%。',
    art: 'bookmark',
  },
  draft_pad: {
    id: 'draft_pad',
    name: '加厚草稿本',
    rarity: 'rare',
    description: '单回合每打出 4 张牌，额外抽 1 张牌。',
    art: 'pad',
  },
  gold_fountain_pen: {
    id: 'gold_fountain_pen',
    name: '24K 金钢笔',
    rarity: 'rare',
    description: '每回合开始时额外获得 1 点最大能量。',
    art: 'gold_pen',
  },
};

export function getCollectibleRelics(owned: string[]): RelicDef[] {
  return Object.values(RELIC_DEFS).filter((r) => r.rarity !== 'starter' && !owned.includes(r.id));
}
