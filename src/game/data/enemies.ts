import { EnemyDef, EnemyIntent } from '../types';

export const ENEMY_DEFS: Record<string, EnemyDef> = {
  // ======================== ACT 1: 线稿底层 (Floors 1-12) ========================
  // --- Normal (6) ---
  red_pen: {
    id: 'red_pen',
    name: '绯笔剑侍',
    tier: 'normal',
    maxHp: 40,
    sprite: 'red_pen',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack', damage: 8, label: '尖锐划刺' };
      if (cycle === 1) return { type: 'attack_debuff', damage: 6, statusPlayer: { vulnerable: 1 }, label: '红叉批注' };
      return { type: 'buff', statusSelf: { strength: 2 }, block: 5, label: '猛摇笔杆' };
    },
  },
  eraser_slime: {
    id: 'eraser_slime',
    name: '白雾妖精',
    tier: 'normal',
    maxHp: 36,
    sprite: 'eraser_slime',
    initialStatuses: { curled: 7 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack_debuff', damage: 6, statusPlayer: { weak: 1 }, label: '黏糊擦撞' };
      if (cycle === 1) return { type: 'summon_status', block: 6, addStatusCard: { defId: 'st_ink_blot', count: 1 }, label: '弄脏纸面' };
      return { type: 'attack', damage: 10, label: '弹跳重压' };
    },
  },
  origami_bat: {
    id: 'origami_bat',
    name: '折翼影鸦',
    tier: 'normal',
    maxHp: 28,
    sprite: 'origami_bat',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 2;
      if (cycle === 0) return { type: 'attack', damage: 4, hits: 2, label: '纸翼连掠' };
      return { type: 'attack_block', damage: 5, block: 7, label: '折角盘旋' };
    },
  },
  pencil_grunt: {
    id: 'pencil_grunt',
    name: '灰铅见习生',
    tier: 'normal',
    maxHp: 44,
    sprite: 'pencil_grunt',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'buff', statusSelf: { strength: 2 }, label: '削尖笔芯' };
      if (cycle === 1) return { type: 'attack', damage: 9, label: '突刺' };
      return { type: 'attack_block', damage: 7, block: 6, label: '稳步防守' };
    },
  },
  ink_cultist: {
    id: 'ink_cultist',
    name: '黑墨信徒姬',
    tier: 'normal',
    maxHp: 46,
    sprite: 'ink_cultist',
    getIntent: (turn, _hp, step): EnemyIntent => {
      if (turn === 1) return { type: 'buff', statusSelf: { ritual: 2 }, label: '蘸墨祈祷' };
      if (step % 3 === 2) return { type: 'attack_block', damage: 7, block: 6, label: '墨袍护击' };
      return { type: 'attack', damage: 7, label: '狂热笔刺' };
    },
  },
  paperclip_beetle: {
    id: 'paperclip_beetle',
    name: '银针甲卫',
    tier: 'normal',
    maxHp: 42,
    sprite: 'paperclip_beetle',
    initialStatuses: { plated_armor: 4 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack_block', damage: 6, block: 6, label: '铁丝冲撞' };
      if (cycle === 1) return { type: 'buff', statusSelf: { plated_armor: 3 }, block: 6, label: '弯折加固' };
      return { type: 'attack', damage: 11, label: '夹击啃咬' };
    },
  },

  // --- Act 1 Elites (4 enemies / 3+1 encounters) ---
  chalk_eraser_lord: {
    id: 'chalk_eraser_lord',
    name: '粉尘魔女·黑板领主',
    tier: 'elite',
    maxHp: 94,
    sprite: 'chalk_lord',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) {
        return {
          type: 'attack_debuff',
          damage: 11,
          statusPlayer: { weak: 2 },
          addStatusCard: { defId: 'st_ink_blot', count: 1 },
          label: '粉尘风暴',
        };
      }
      if (cycle === 1) return { type: 'buff', statusSelf: { strength: 3 }, block: 12, label: '拍打积灰' };
      return { type: 'attack', damage: 9, hits: 2, label: '双面重擦' };
    },
  },
  steel_ruler_knight: {
    id: 'steel_ruler_knight',
    name: '铁尺女武神',
    tier: 'elite',
    maxHp: 92,
    sprite: 'ruler_knight',
    initialStatuses: { metallicize: 5, artifact: 1 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack_block', damage: 10, block: 10, label: '刻度斩击' };
      if (cycle === 1) return { type: 'debuff', statusPlayer: { vulnerable: 2 }, statusSelf: { strength: 2 }, label: '严苛度量' };
      return { type: 'attack', damage: 18, label: '铁尺重劈' };
    },
  },
  enraged_marker: {
    id: 'enraged_marker',
    name: '狂墨风纪官',
    tier: 'elite',
    maxHp: 98,
    sprite: 'red_pen_elite',
    initialStatuses: { enrage: 2 },
    getIntent: (turn, _hp, step): EnemyIntent => {
      if (turn === 1) return { type: 'buff', statusSelf: { strength: 1 }, block: 8, label: '拔盖咆哮' };
      if (step % 2 === 0) return { type: 'attack_debuff', damage: 12, statusPlayer: { vulnerable: 2 }, label: '粗笔横扫' };
      return { type: 'attack', damage: 16, label: '狂墨猛砸' };
    },
  },
  blue_twin: {
    id: 'blue_twin',
    name: '苍墨双子·策士',
    tier: 'elite',
    maxHp: 54,
    sprite: 'blue_pen',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 2;
      if (cycle === 0) {
        return {
          type: 'buff',
          block: 8,
          buffAllies: { block: 8, strength: 1 },
          label: '冷静策应',
        };
      }
      return { type: 'attack_debuff', damage: 10, statusPlayer: { weak: 2 }, label: '蓝墨封锁' };
    },
  },
  red_twin: {
    id: 'red_twin',
    name: '绯墨双子·狂刃',
    tier: 'elite',
    maxHp: 56,
    sprite: 'red_pen_elite',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 2;
      if (cycle === 0) return { type: 'attack', damage: 7, hits: 2, label: '狂乱涂抹' };
      return { type: 'attack_debuff', damage: 12, statusPlayer: { vulnerable: 1 }, label: '红笔重判' };
    },
  },

  // --- Act 1 Bosses (3) ---
  ink_vortex_boss: {
    id: 'ink_vortex_boss',
    name: '墨渊魔女·初墨',
    tier: 'boss',
    maxHp: 175,
    sprite: 'ink_vortex',
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.5;
      const cycle = step % 4;
      if (cycle === 0) {
        return {
          type: 'summon_status',
          damage: enraged ? 12 : 9,
          addStatusCard: { defId: 'st_ink_blot', count: 2 },
          label: '倾覆墨瓶',
        };
      }
      if (cycle === 1) return { type: 'attack', damage: enraged ? 7 : 5, hits: 3, label: '连环墨刃' };
      if (cycle === 2) return { type: 'buff', block: 16, statusSelf: { strength: enraged ? 3 : 2 }, label: '浓墨汇聚' };
      return {
        type: 'attack_debuff',
        damage: enraged ? 24 : 19,
        statusPlayer: { vulnerable: 2 },
        label: '墨潮湮没',
      };
    },
  },
  sketch_colossus_boss: {
    id: 'sketch_colossus_boss',
    name: '原稿圣像姬',
    tier: 'boss',
    maxHp: 192,
    sprite: 'sketch_colossus',
    initialStatuses: { metallicize: 5 },
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.45;
      const cycle = step % 4;
      if (cycle === 0) return { type: 'attack_block', damage: enraged ? 14 : 11, block: 14, label: '线稿重拳' };
      if (cycle === 1) {
        return {
          type: 'debuff',
          statusPlayer: { weak: 2, vulnerable: 2 },
          addStatusCard: { defId: 'st_paper_jam', count: 2 },
          label: '乱线缠绕',
        };
      }
      if (cycle === 2) return { type: 'buff', statusSelf: { strength: 2, thorns: 2 }, block: 14, label: '重绘装甲' };
      return { type: 'attack', damage: enraged ? 27 : 22, label: '巨笔坠击' };
    },
  },
  crimson_stamp_boss: {
    id: 'crimson_stamp_boss',
    name: '朱印裁决女皇',
    tier: 'boss',
    maxHp: 184,
    sprite: 'crimson_stamp',
    initialStatuses: { plated_armor: 8, artifact: 1 },
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.5;
      const cycle = step % 4;
      if (cycle === 0) return { type: 'attack_debuff', damage: 15, statusPlayer: { vulnerable: 2 }, label: '朱印镇压' };
      if (cycle === 1) return { type: 'buff', healSelf: 14, statusSelf: { strength: 2, plated_armor: 4 }, label: '重蘸印泥' };
      if (cycle === 2) return { type: 'attack', damage: enraged ? 10 : 8, hits: 2, label: '连环盖章' };
      return { type: 'attack_block', damage: enraged ? 22 : 18, block: 14, label: '终审铁印' };
    },
  },

  // ======================== ACT 2: 墨海回廊 (Floors 13-24) ========================
  // --- Normal (6) ---
  stapler_guard: {
    id: 'stapler_guard',
    name: '铁钳近卫姬',
    tier: 'normal',
    maxHp: 68,
    sprite: 'stapler_guard',
    initialStatuses: { plated_armor: 5 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'block', block: 15, label: '合拢铁壳' };
      if (cycle === 1) return { type: 'attack', damage: 16, label: '铁钉重咬' };
      return { type: 'attack_block', damage: 11, block: 9, label: '钳制拍击' };
    },
  },
  compass_assassin: {
    id: 'compass_assassin',
    name: '星轨影刺客',
    tier: 'normal',
    maxHp: 62,
    sprite: 'compass_assassin',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack', damage: 7, hits: 2, label: '双针旋刺' };
      if (cycle === 1) return { type: 'debuff', statusPlayer: { vulnerable: 2, weak: 1 }, block: 10, label: '画圆锁定' };
      return { type: 'attack', damage: 18, label: '圆心穿刺' };
    },
  },
  whiteout_ghost: {
    id: 'whiteout_ghost',
    name: '苍白涂抹灵',
    tier: 'normal',
    maxHp: 64,
    sprite: 'whiteout_ghost',
    initialStatuses: { thorns: 2 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack_debuff', damage: 11, statusPlayer: { weak: 2 }, label: '惨白覆盖' };
      if (cycle === 1) return { type: 'block', block: 14, statusSelf: { strength: 2 }, label: '凝固外壳' };
      return { type: 'attack', damage: 16, label: '白雾冲击' };
    },
  },
  shredder_golem: {
    id: 'shredder_golem',
    name: '裁纸机关偶',
    tier: 'normal',
    maxHp: 78,
    sprite: 'shredder_golem',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'summon_status', damage: 10, addStatusCard: { defId: 'st_paper_jam', count: 2 }, label: '卷纸卡顿' };
      if (cycle === 1) return { type: 'block', block: 14, statusSelf: { strength: 2 }, label: '齿轮蓄力' };
      return { type: 'attack', damage: 21, label: '粉碎碾压' };
    },
  },
  tape_mummy: {
    id: 'tape_mummy',
    name: '绷带封灵姬',
    tier: 'normal',
    maxHp: 74,
    sprite: 'tape_mummy',
    initialStatuses: { artifact: 2 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack_debuff', damage: 10, statusPlayer: { weak: 2 }, label: '缠绕束缚' };
      if (cycle === 1) return { type: 'buff', healSelf: 10, block: 12, label: '贴补绷带' };
      return { type: 'attack', damage: 17, label: '胶卷重甩' };
    },
  },
  quill_cleric: {
    id: 'quill_cleric',
    name: '羽笔圣咏师',
    tier: 'normal',
    maxHp: 60,
    sprite: 'quill_cleric',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) {
        return {
          type: 'buff',
          healSelf: 8,
          buffAllies: { block: 10, strength: 2 },
          label: '羽笔祝福',
        };
      }
      if (cycle === 1) return { type: 'attack_debuff', damage: 11, statusPlayer: { vulnerable: 1 }, label: '羽锋审判' };
      return { type: 'attack', damage: 14, label: '金墨穿刺' };
    },
  },

  // --- Act 2 Elites (4 encounters) ---
  fountain_shogun: {
    id: 'fountain_shogun',
    name: '金笔剑圣姬',
    tier: 'elite',
    maxHp: 138,
    sprite: 'fountain_shogun',
    initialStatuses: { ritual: 2, artifact: 1 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack', damage: 8, hits: 2, label: '双锋居合' };
      if (cycle === 1) return { type: 'attack_block', damage: 13, block: 14, label: '金笔架势' };
      return { type: 'attack_debuff', damage: 19, statusPlayer: { vulnerable: 2 }, label: '断纸一闪' };
    },
  },
  guillotine_cutter: {
    id: 'guillotine_cutter',
    name: '断纸处刑姬',
    tier: 'elite',
    maxHp: 146,
    sprite: 'guillotine_cutter',
    initialStatuses: { enrage: 2 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'block', block: 16, statusSelf: { strength: 2 }, label: '抬升铡刃' };
      if (cycle === 1) return { type: 'attack', damage: 24, label: '精准断纸' };
      return { type: 'summon_status', damage: 12, addStatusCard: { defId: 'st_paper_jam', count: 2 }, label: '碎边飞溅' };
    },
  },
  binder_warden: {
    id: 'binder_warden',
    name: '铁环禁卫长',
    tier: 'elite',
    maxHp: 112,
    sprite: 'ruler_knight',
    initialStatuses: { plated_armor: 8 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'buff', buffAllies: { block: 12, strength: 2 }, label: '铁环合拢' };
      if (cycle === 1) return { type: 'attack_block', damage: 14, block: 12, label: '夹页碾压' };
      return { type: 'attack', damage: 10, hits: 2, label: '双环猛扣' };
    },
  },
  mimeograph_plate: {
    id: 'mimeograph_plate',
    name: '蚀墨刻版偶',
    tier: 'elite',
    maxHp: 82,
    sprite: 'shredder_golem',
    initialStatuses: { artifact: 1 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 2;
      if (cycle === 0) return { type: 'summon_status', damage: 11, addStatusCard: { defId: 'st_ink_blot', count: 2 }, label: '复刻墨渍' };
      return { type: 'buff', buffAllies: { block: 12, strength: 2 }, label: '油印增幅' };
    },
  },
  mimeograph_roller: {
    id: 'mimeograph_roller',
    name: '压印机甲姬',
    tier: 'elite',
    maxHp: 86,
    sprite: 'stapler_guard',
    initialStatuses: { metallicize: 5 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 2;
      if (cycle === 0) return { type: 'attack', damage: 8, hits: 2, label: '滚轴碾压' };
      return { type: 'attack_debuff', damage: 15, statusPlayer: { weak: 2 }, label: '重压定影' };
    },
  },

  // --- Act 2 Bosses (3) ---
  printer_automaton_boss: {
    id: 'printer_automaton_boss',
    name: '铜版机皇·神偶',
    tier: 'boss',
    maxHp: 270,
    sprite: 'printer_automaton',
    initialStatuses: { artifact: 2, metallicize: 7 },
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.5;
      const cycle = step % 4;
      if (cycle === 0) return { type: 'summon_status', damage: 14, addStatusCard: { defId: 'st_paper_jam', count: 2 }, label: '高速卡纸' };
      if (cycle === 1) return { type: 'buff', block: 22, statusSelf: { strength: 3 }, label: '锅炉预热' };
      if (cycle === 2) return { type: 'attack', damage: enraged ? 34 : 28, label: '超压铜版炮' };
      return { type: 'attack_block', damage: 10, hits: 2, block: 16, label: '散热排墨' };
    },
  },
  calligraphy_hydra_boss: {
    id: 'calligraphy_hydra_boss',
    name: '狂草三首龙姬',
    tier: 'boss',
    maxHp: 260,
    sprite: 'calligraphy_hydra',
    initialStatuses: { thorns: 3 },
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.5;
      const cycle = step % 4;
      if (cycle === 0) return { type: 'attack', damage: enraged ? 9 : 7, hits: 3, label: '三首连噬' };
      if (cycle === 1) return { type: 'debuff', statusPlayer: { weak: 2, vulnerable: 2 }, statusSelf: { ritual: 1 }, label: '龙蛇狂舞' };
      if (cycle === 2) return { type: 'buff', healSelf: 20, block: 18, statusSelf: { strength: 2 }, label: '墨鳞再生' };
      return { type: 'attack_debuff', damage: enraged ? 28 : 22, addStatusCard: { defId: 'st_ink_blot', count: 2 }, label: '墨渊吐息' };
    },
  },
  grand_binder_boss: {
    id: 'grand_binder_boss',
    name: '精装铁环女帝',
    tier: 'boss',
    maxHp: 285,
    sprite: 'sketch_colossus',
    initialStatuses: { plated_armor: 12 },
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.45;
      const cycle = step % 4;
      if (cycle === 0) return { type: 'attack_block', damage: 16, block: 20, label: '精装铁壁' };
      if (cycle === 1) return { type: 'attack', damage: enraged ? 13 : 10, hits: 2, label: '双环重砸' };
      if (cycle === 2) return { type: 'buff', statusSelf: { strength: 3, plated_armor: 6 }, label: '重装装订' };
      return { type: 'attack_debuff', damage: enraged ? 32 : 26, statusPlayer: { vulnerable: 2 }, label: '书脊碾断' };
    },
  },

  // ======================== ACT 3: 终极书脊 (Floors 25-36) ========================
  // --- Normal (6) ---
  laser_scanner: {
    id: 'laser_scanner',
    name: '光束观测姬',
    tier: 'normal',
    maxHp: 90,
    sprite: 'laser_scanner',
    initialStatuses: { artifact: 2 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'debuff', statusPlayer: { vulnerable: 2 }, block: 14, label: '激光校准' };
      if (cycle === 1) return { type: 'attack', damage: 26, label: '高能扫描射线' };
      return { type: 'attack_block', damage: 14, block: 12, label: '光学脉冲' };
    },
  },
  obsidian_nib: {
    id: 'obsidian_nib',
    name: '黑曜剑舞姬',
    tier: 'normal',
    maxHp: 96,
    sprite: 'fountain_shogun',
    initialStatuses: { enrage: 2 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack', damage: 8, hits: 3, label: '黑曜乱舞' };
      if (cycle === 1) return { type: 'attack_debuff', damage: 16, statusPlayer: { weak: 2 }, label: '割裂笔锋' };
      return { type: 'buff', statusSelf: { strength: 3 }, block: 14, label: '磨砺锋芒' };
    },
  },
  origami_wyvern: {
    id: 'origami_wyvern',
    name: '折翼龙姬',
    tier: 'normal',
    maxHp: 88,
    sprite: 'origami_wyvern',
    initialStatuses: { curled: 16 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack', damage: 10, hits: 2, label: '纸刃俯冲' };
      if (cycle === 1) return { type: 'attack_block', damage: 15, block: 15, label: '折翼回旋' };
      return { type: 'debuff', statusPlayer: { vulnerable: 2 }, statusSelf: { strength: 2 }, label: '折角咆哮' };
    },
  },
  void_eraser: {
    id: 'void_eraser',
    name: '虚空抹除魔女',
    tier: 'normal',
    maxHp: 98,
    sprite: 'whiteout_ghost',
    initialStatuses: { thorns: 3 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'summon_status', damage: 14, addStatusCard: { defId: 'st_paper_jam', count: 2 }, label: '空间擦白' };
      if (cycle === 1) return { type: 'attack_debuff', damage: 16, statusPlayer: { weak: 2, vulnerable: 1 }, label: '记忆消融' };
      return { type: 'attack', damage: 24, label: '虚空抹杀' };
    },
  },
  archive_sentinel: {
    id: 'archive_sentinel',
    name: '典藏守碑圣卫',
    tier: 'normal',
    maxHp: 106,
    sprite: 'crimson_stamp',
    initialStatuses: { plated_armor: 10 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'block', block: 20, statusSelf: { strength: 2 }, label: '封存护碑' };
      if (cycle === 1) return { type: 'attack', damage: 23, label: '碑石重压' };
      return { type: 'attack_block', damage: 15, block: 14, label: '典藏铁击' };
    },
  },
  ink_alchemist: {
    id: 'ink_alchemist',
    name: '秘墨炼金姬',
    tier: 'normal',
    maxHp: 84,
    sprite: 'ink_alchemist',
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) {
        return {
          type: 'buff',
          healSelf: 12,
          buffAllies: { block: 12, strength: 3 },
          label: '秘墨调和',
        };
      }
      if (cycle === 1) return { type: 'summon_status', damage: 12, addStatusCard: { defId: 'st_ink_blot', count: 2 }, label: '泼洒黑胶' };
      return { type: 'attack', damage: 19, label: '炼金爆墨' };
    },
  },

  // --- Act 3 Elites (3 encounters) ---
  eclipse_executioner: {
    id: 'eclipse_executioner',
    name: '墨蚀行刑女皇',
    tier: 'elite',
    maxHp: 195,
    sprite: 'fountain_shogun',
    initialStatuses: { ritual: 3, artifact: 2 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'attack_debuff', damage: 18, statusPlayer: { vulnerable: 2 }, label: '行刑宣告' };
      if (cycle === 1) return { type: 'attack', damage: 10, hits: 3, label: '墨蚀三连斩' };
      return { type: 'attack_block', damage: 24, block: 18, label: '断头笔锋' };
    },
  },
  grand_shredder_mk2: {
    id: 'grand_shredder_mk2',
    name: '终焉裁纸机姬',
    tier: 'elite',
    maxHp: 205,
    sprite: 'printer_automaton',
    initialStatuses: { metallicize: 10, thorns: 3 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 3;
      if (cycle === 0) return { type: 'summon_status', damage: 16, addStatusCard: { defId: 'st_paper_jam', count: 3 }, label: '过载卷纸' };
      if (cycle === 1) return { type: 'buff', block: 22, statusSelf: { strength: 3 }, label: '超频刀轮' };
      return { type: 'attack', damage: 30, label: '彻底粉碎' };
    },
  },
  twin_archivist_pen: {
    id: 'twin_archivist_pen',
    name: '双子司书·裁决',
    tier: 'elite',
    maxHp: 118,
    sprite: 'red_pen_elite',
    initialStatuses: { artifact: 1 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 2;
      if (cycle === 0) return { type: 'attack', damage: 10, hits: 2, label: '裁决双划' };
      return { type: 'attack_debuff', damage: 18, statusPlayer: { vulnerable: 2 }, label: '赤红终判' };
    },
  },
  twin_archivist_seal: {
    id: 'twin_archivist_seal',
    name: '双子司书·封印',
    tier: 'elite',
    maxHp: 122,
    sprite: 'crimson_stamp',
    initialStatuses: { plated_armor: 8, artifact: 1 },
    getIntent: (_turn, _hp, step): EnemyIntent => {
      const cycle = step % 2;
      if (cycle === 0) return { type: 'buff', healSelf: 10, buffAllies: { block: 14, strength: 2 }, label: '书脊共振' };
      return { type: 'attack_debuff', damage: 16, statusPlayer: { weak: 2 }, label: '铅印封锁' };
    },
  },

  // --- Act 3 Final Bosses (3) ---
  chronicle_weaver_boss: {
    id: 'chronicle_weaver_boss',
    name: '终末编年史姬',
    tier: 'boss',
    maxHp: 365,
    sprite: 'chronicle_weaver',
    initialStatuses: { artifact: 3, ritual: 2 },
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.5;
      const cycle = step % 4;
      if (cycle === 0) {
        return {
          type: 'summon_status',
          damage: enraged ? 20 : 16,
          addStatusCard: { defId: 'st_ink_blot', count: 2 },
          label: '改写史册',
        };
      }
      if (cycle === 1) return { type: 'attack', damage: enraged ? 10 : 8, hits: 3, label: '宿命三笔' };
      if (cycle === 2) {
        return {
          type: 'buff',
          healSelf: 24,
          block: 24,
          statusSelf: { strength: 2 },
          label: '时空回卷',
        };
      }
      return {
        type: 'attack_debuff',
        damage: enraged ? 36 : 30,
        statusPlayer: { vulnerable: 2, weak: 2 },
        label: '终末句点',
      };
    },
  },
  abyssal_ink_sovereign_boss: {
    id: 'abyssal_ink_sovereign_boss',
    name: '墨渊神姬·终章',
    tier: 'boss',
    maxHp: 380,
    sprite: 'ink_vortex',
    initialStatuses: { thorns: 3, metallicize: 8 },
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.5;
      const cycle = step % 4;
      if (cycle === 0) return { type: 'attack', damage: enraged ? 9 : 7, hits: 4, label: '万墨暴雨' };
      if (cycle === 1) {
        return {
          type: 'debuff',
          statusPlayer: { vulnerable: 3, weak: 2 },
          addStatusCard: { defId: 'st_paper_jam', count: 2 },
          label: '深渊侵蚀',
        };
      }
      if (cycle === 2) return { type: 'buff', block: 26, statusSelf: { strength: enraged ? 5 : 3 }, label: '吞噬纸海' };
      return { type: 'attack', damage: enraged ? 40 : 33, label: '墨渊湮灭' };
    },
  },
  eternal_spine_boss: {
    id: 'eternal_spine_boss',
    name: '永恒书庭女王',
    tier: 'boss',
    maxHp: 405,
    sprite: 'eternal_spine',
    initialStatuses: { plated_armor: 16, artifact: 2 },
    getIntent: (_turn, hpRatio, step): EnemyIntent => {
      const enraged = hpRatio < 0.5;
      const cycle = step % 4;
      if (cycle === 0) return { type: 'attack_block', damage: enraged ? 24 : 20, block: 24, label: '书脊重压' };
      if (cycle === 1) return { type: 'attack', damage: enraged ? 16 : 13, hits: 2, label: '双扉夹击' };
      if (cycle === 2) {
        return {
          type: 'buff',
          statusSelf: { strength: 3, plated_armor: 8, enrage: enraged ? 1 : 0 },
          block: 18,
          label: '封皮觉醒',
        };
      }
      return {
        type: 'attack_debuff',
        damage: enraged ? 38 : 31,
        statusPlayer: { vulnerable: 2 },
        addStatusCard: { defId: 'st_ink_blot', count: 2 },
        label: '合卷终结',
      };
    },
  },
};

export function pickEncounter(
  act: 1 | 2 | 3,
  actFloor: number,
  type: 'combat' | 'elite' | 'boss'
): string[] {
  const pick = (pool: string[][]) => pool[Math.floor(Math.random() * pool.length)];

  if (act === 1) {
    if (type === 'boss') {
      return pick([['ink_vortex_boss'], ['sketch_colossus_boss'], ['crimson_stamp_boss']]);
    }
    if (type === 'elite') {
      return pick([
        ['chalk_eraser_lord'],
        ['steel_ruler_knight'],
        ['enraged_marker'],
        ['red_twin', 'blue_twin'],
      ]);
    }
    if (actFloor <= 3) {
      return pick([
        ['red_pen'],
        ['eraser_slime'],
        ['origami_bat', 'origami_bat'],
        ['pencil_grunt'],
        ['ink_cultist'],
      ]);
    }
    return pick([
      ['red_pen', 'origami_bat'],
      ['eraser_slime', 'pencil_grunt'],
      ['paperclip_beetle', 'origami_bat'],
      ['ink_cultist', 'eraser_slime'],
      ['paperclip_beetle', 'pencil_grunt'],
      ['red_pen', 'paperclip_beetle'],
    ]);
  }

  if (act === 2) {
    if (type === 'boss') {
      return pick([['printer_automaton_boss'], ['calligraphy_hydra_boss'], ['grand_binder_boss']]);
    }
    if (type === 'elite') {
      return pick([
        ['fountain_shogun'],
        ['guillotine_cutter'],
        ['binder_warden', 'paperclip_beetle'],
        ['mimeograph_plate', 'mimeograph_roller'],
      ]);
    }
    if (actFloor <= 4) {
      return pick([
        ['stapler_guard'],
        ['compass_assassin'],
        ['whiteout_ghost'],
        ['tape_mummy'],
        ['quill_cleric', 'pencil_grunt'],
      ]);
    }
    return pick([
      ['stapler_guard', 'origami_bat'],
      ['compass_assassin', 'quill_cleric'],
      ['whiteout_ghost', 'eraser_slime'],
      ['shredder_golem'],
      ['tape_mummy', 'compass_assassin'],
      ['shredder_golem', 'origami_bat'],
    ]);
  }

  // Act 3
  if (type === 'boss') {
    return pick([['chronicle_weaver_boss'], ['abyssal_ink_sovereign_boss'], ['eternal_spine_boss']]);
  }
  if (type === 'elite') {
    return pick([
      ['eclipse_executioner'],
      ['grand_shredder_mk2'],
      ['twin_archivist_pen', 'twin_archivist_seal'],
    ]);
  }
  if (actFloor <= 4) {
    return pick([
      ['laser_scanner'],
      ['obsidian_nib'],
      ['origami_wyvern', 'origami_bat'],
      ['void_eraser'],
      ['archive_sentinel'],
    ]);
  }
  return pick([
    ['laser_scanner', 'ink_alchemist'],
    ['obsidian_nib', 'origami_wyvern'],
    ['void_eraser', 'quill_cleric'],
    ['archive_sentinel', 'ink_alchemist'],
    ['laser_scanner', 'void_eraser'],
    ['obsidian_nib', 'stapler_guard'],
  ]);
}
