import { EventDef } from '../types';

export const EVENT_DEFS: EventDef[] = [
  {
    id: 'leaky_antique_pen',
    title: '漏墨的古董钢笔',
    art: 'fountain_pen',
    body: '你在笔记本装订线的缝隙里发现了一支沾满深蓝墨水的老式金笔。它似乎蕴藏着奇妙的笔锋之力，但触碰时会沾染灼人的黑墨。',
    choices: [
      {
        label: '徒手拔出钢笔',
        hint: '失去 10 点生命，获得 1 件随机遗物',
        resolve: () => ({
          log: '墨水染黑了指尖，但你从笔帽中取出了一件珍贵的文具遗物！',
          hpDelta: -10,
          addRandomRelic: true,
        }),
      },
      {
        label: '收集散落的金粉',
        hint: '获得 55 金币',
        resolve: () => ({
          log: '你小心刮下了笔身上脱落的镀金碎屑，装进了口袋。',
          goldDelta: 55,
        }),
      },
      {
        label: '绕道而行',
        hint: '回复 6 点生命',
        resolve: () => ({
          log: '你决定不沾这摊墨水，在干净的空白页旁稍作喘息。',
          hpDelta: 6,
        }),
      },
    ],
  },
  {
    id: 'old_desk_eraser',
    title: '课桌角落的旧橡皮',
    art: 'old_eraser',
    body: '一块被削得圆滚滚的旧橡皮静静躺在页角，散发着淡淡的橡胶香气。它可以帮你擦去牌组中多余的败笔。',
    choices: [
      {
        label: '借用橡皮精简牌组',
        hint: '从牌组中永久移除 1 张卡牌',
        resolve: () => ({
          log: '你选了一张不再需要的草稿，将它彻底擦得一干二净。',
          openDeckPicker: 'remove',
        }),
      },
      {
        label: '修整手头的一张草图',
        hint: '随机升级牌组中的 1 张卡牌',
        resolve: () => ({
          log: '经过细致修边，你的某张卡牌线条变得更加凌厉！',
          upgradeRandomCard: true,
        }),
      },
      {
        label: '靠着橡皮小憩片刻',
        hint: '回复 14 点生命',
        resolve: () => ({
          log: '软绵绵的橡皮枕头让你恢复了不少精力。',
          hpDelta: 14,
        }),
      },
    ],
  },
  {
    id: 'torn_draft_sheet',
    title: '被撕下的神秘草稿',
    art: 'torn_page',
    body: '一页泛黄的折角草稿飘落在你的路线中央，上面画着一套失传的高阶笔法，边缘却沾着墨渍。',
    choices: [
      {
        label: '强行临摹秘传笔法',
        hint: '失去 7 点生命，获得 1 张稀有职业卡牌',
        resolve: () => ({
          log: '手指酸痛发麻，但你成功将一张强力稀有卡牌誊抄进了牌组！',
          hpDelta: -7,
          addRandomRareCard: true,
        }),
      },
      {
        label: '翻找折页里的墨水小瓶',
        hint: '获得 1 瓶随机墨水药水',
        resolve: () => ({
          log: '你在折角夹层里找到了一瓶封口完好的墨水药水。',
          addRandomPotion: true,
        }),
      },
      {
        label: '折成纸飞机扔掉',
        hint: '获得 35 金币',
        resolve: () => ({
          log: '纸飞机撞落了页眉上藏着的几枚硬币。',
          goldDelta: 35,
        }),
      },
    ],
  },
  {
    id: 'highlighter_altar',
    title: '荧光笔祭坛',
    art: 'highlighter',
    body: '几支硕大的荧光笔搭成了一座发光的拱门，暖黄色的荧光墨水正在缓慢流淌。',
    choices: [
      {
        label: '用荧光笔划出重点',
        hint: '选择牌组中的 1 张卡牌进行升级',
        resolve: () => ({
          log: '高亮笔迹让这张卡牌的威力焕然一新！',
          openDeckPicker: 'upgrade',
        }),
      },
      {
        label: '沐浴荧光微光',
        hint: '最大生命值 +8，并回复 8 点生命',
        resolve: () => ({
          log: '纸面线条变得厚实坚韧，你的最大生命值提升了！',
          maxHpDelta: 8,
          hpDelta: 8,
        }),
      },
      {
        label: '收走祭坛边的硬币',
        hint: '获得 65 金币',
        resolve: () => ({
          log: '你带着沉甸甸的金币继续向上攀登。',
          goldDelta: 65,
        }),
      },
    ],
  },
  {
    id: 'carbon_copy_paper',
    title: '双面复写纸',
    art: 'carbon_paper',
    body: '一张神奇的蓝色复写纸平铺在桌面上，只要把任意一张卡牌按在上面，就能拓印出一模一样的副本。',
    choices: [
      {
        label: '拓印一张核心卡牌',
        hint: '复制牌组中的 1 张卡牌加入牌组',
        resolve: () => ({
          log: '清脆的笔压之后，一张崭新的复刻卡牌诞生了！',
          openDeckPicker: 'duplicate',
        }),
      },
      {
        label: '将复写纸卖给过路商贩',
        hint: '获得 70 金币',
        resolve: () => ({
          log: '商贩对这张完好的复写纸赞不绝口，爽快付了高价。',
          goldDelta: 70,
        }),
      },
    ],
  },
  {
    id: 'wandering_stationer',
    title: '流浪文具商',
    art: 'merchant',
    body: '一位背着巨大铅笔盒的火柴人行商向你招手：「嘿，冒险者！只要 45 金币，这盒神秘文具盲盒就归你啦！」',
    choices: [
      {
        label: '购买神秘文具盲盒（45 金币）',
        hint: '花费 45 金币，获得 1 件随机遗物',
        disabled: (run) => run.gold < 45,
        resolve: () => ({
          log: '拆开盲盒，里面正躺着一件闪亮的实用文具遗物！',
          goldDelta: -45,
          addRandomRelic: true,
        }),
      },
      {
        label: '向行商讨杯温水',
        hint: '回复 12 点生命',
        resolve: () => ({
          log: '行商热情地分享了一口清水，并祝你爬塔顺利。',
          hpDelta: 12,
        }),
      },
    ],
  },
  {
    id: 'quiet_study_desk',
    title: '安静的自习桌',
    art: 'study_desk',
    body: '台灯在方格纸上投下柔和的光圈。这里暂时没有暴躁的文具怪物，你可以安心休整，或者挑灯夜读钻研战术。',
    choices: [
      {
        label: '伏案深睡',
        hint: '回复 22 点生命',
        resolve: () => ({
          log: '一觉睡到自然醒，你感觉状态极佳！',
          hpDelta: 22,
        }),
      },
      {
        label: '挑灯夜读战术笔记',
        hint: '失去 6 点生命，获得 1 件遗物与 1 瓶药水',
        resolve: () => ({
          log: '虽然熬出了黑眼圈，但你收获颇丰！',
          hpDelta: -6,
          addRandomRelic: true,
          addRandomPotion: true,
        }),
      },
    ],
  },
];

export function getRandomEvent(): EventDef {
  return EVENT_DEFS[Math.floor(Math.random() * EVENT_DEFS.length)];
}
