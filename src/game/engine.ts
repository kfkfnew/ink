import { getAscensionModifiers } from './data/ascension';
import {
  AUGMENT_COUNT,
  createAugmentOffer,
  DEFAULT_HEXTECH_CONFIG,
  getActiveAugmentDefs,
} from './data/augments';
import { CARD_DEFS, getCardValues, getRewardPoolForHero, HEROES } from './data/cards';
import { ENEMY_DEFS, pickEncounter } from './data/enemies';
import { getRandomPotionId } from './data/potions';
import { getCollectibleRelics } from './data/relics';
import { generateSpireMap } from './mapGen';
import {
  AugmentDef,
  CardInstance,
  CombatState,
  EnemyInstance,
  FloatingText,
  HeroClassId,
  HextechCustomConfig,
  PendingAugmentGrant,
  RewardState,
  RunState,
  ShopState,
  StatusMap,
  StatusType,
  VfxEffect,
} from './types';

let uidSeq = 1;
export function nextUid(prefix = 'id'): string {
  uidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidSeq}`;
}

export function hasAugment(augments: string[] | undefined, id: string): boolean {
  return !!augments && augments.includes(id);
}

export function createCardInstance(defId: string, upgraded = false): CardInstance {
  return { uid: nextUid('card'), defId, upgraded };
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function addStatus(map: StatusMap, key: StatusType, amount: number): StatusMap {
  if (amount === 0) return map;
  const nextVal = (map[key] ?? 0) + amount;
  const copy = { ...map };
  if (nextVal <= 0 && key !== 'strength' && key !== 'dexterity') {
    delete copy[key];
  } else {
    copy[key] = nextVal;
  }
  return copy;
}

export function mergeStatuses(target: StatusMap, delta?: StatusMap): StatusMap {
  if (!delta) return target;
  let result = { ...target };
  for (const [k, v] of Object.entries(delta)) {
    if (typeof v === 'number' && v !== 0) {
      result = addStatus(result, k as StatusType, v);
    }
  }
  return result;
}

export function getCardEffectiveCost(card: CardInstance): number {
  const def = CARD_DEFS[card.defId];
  const vals = getCardValues(def, card.upgraded);
  if (vals.unplayable) return -1;
  if (card.tempCost !== undefined) return card.tempCost;
  if (card.tempCostZero) return 0;
  return vals.cost;
}

export interface DamageContext {
  effCost?: number;
  relicCount?: number;
  gold?: number;
  exhaustCount?: number;
  playerHp?: number;
  playerMaxHp?: number;
}

export function calcPlayerAttackDamage(
  baseDamage: number,
  attackerStatuses: StatusMap,
  defenderStatuses: StatusMap,
  augments: string[],
  turn: number,
  strengthMult = 1,
  flatBonus = 0,
  ctx?: DamageContext
): number {
  const active = getActiveAugmentDefs(augments);
  const str = attackerStatuses.strength ?? 0;

  let augFlat = 0;
  let augNegPenalty = 0;
  let vulnExtra = 0;

  for (const a of active) {
    const e = a.effect;
    if (e.flatAttackDamage) {
      if (e.flatAttackDamage > 0) augFlat += e.flatAttackDamage;
      else augNegPenalty += e.flatAttackDamage;
    }
    if (e.zeroCostAttackDamageBonus && ctx?.effCost === 0) {
      augFlat += e.zeroCostAttackDamageBonus;
    }
    if (e.highCostAttackDamageBonus && (ctx?.effCost ?? 0) >= 2) {
      augFlat += e.highCostAttackDamageBonus;
    }
    if (e.attackDamagePerRelic && ctx?.relicCount) {
      augFlat += e.attackDamagePerRelic * ctx.relicCount;
    }
    if (e.attackDamagePerGold100 && ctx?.gold) {
      augFlat += e.attackDamagePerGold100 * Math.floor(ctx.gold / 100);
    }
    if (e.attackDamagePerExhaust && ctx?.exhaustCount) {
      augFlat += e.attackDamagePerExhaust * ctx.exhaustCount;
    }
    if (e.vulnerableBonusPct) {
      vulnExtra += e.vulnerableBonusPct;
    }
  }

  const adjustedBase = baseDamage > 0 ? Math.max(1, baseDamage + augNegPenalty) : baseDamage;
  let dmg = adjustedBase + str * strengthMult + flatBonus + augFlat;

  if ((attackerStatuses.weak ?? 0) > 0) {
    dmg = Math.floor(dmg * 0.75);
  }
  if ((defenderStatuses.vulnerable ?? 0) > 0) {
    dmg = Math.floor(dmg * (1.5 + vulnExtra));
  }

  const hpRatio =
    ctx?.playerHp !== undefined && ctx?.playerMaxHp && ctx.playerMaxHp > 0
      ? ctx.playerHp / ctx.playerMaxHp
      : 1;

  for (const a of active) {
    const e = a.effect;
    if (e.attackDamageMult) {
      dmg = Math.floor(dmg * e.attackDamageMult);
    }
    if (e.turn1AttackDamageMult && turn === 1) {
      dmg = Math.floor(dmg * e.turn1AttackDamageMult);
    }
    if (e.lowHpAttackDamageMult && hpRatio <= e.lowHpAttackDamageMult.thresholdRatio) {
      dmg = Math.floor(dmg * e.lowHpAttackDamageMult.mult);
    }
    if (e.fullHpAttackDamageMult && hpRatio >= 0.8) {
      dmg = Math.floor(dmg * e.fullHpAttackDamageMult);
    }
  }

  return Math.max(0, dmg);
}

export function calcEnemyAttackDamage(
  baseDamage: number,
  enemyStatuses: StatusMap,
  playerStatuses: StatusMap,
  augments: string[],
  ascension = 0,
  enemyTier: 'normal' | 'elite' | 'boss' = 'normal'
): number {
  const active = getActiveAugmentDefs(augments);
  const ascMods = getAscensionModifiers(ascension);
  const ascMult = enemyTier === 'normal' ? ascMods.normalDmgMult : ascMods.eliteBossDmgMult;
  const scaledBase = Math.round(baseDamage * ascMult);
  const str = enemyStatuses.strength ?? 0;
  let dmg = scaledBase + str;

  let weakExtra = 0;
  for (const a of active) {
    if (a.effect.weakExtraReduction) weakExtra += a.effect.weakExtraReduction;
  }

  if ((enemyStatuses.weak ?? 0) > 0) {
    dmg = Math.floor(dmg * Math.max(0.45, 0.75 - weakExtra));
  }
  if ((playerStatuses.vulnerable ?? 0) > 0) {
    dmg = Math.floor(dmg * 1.5);
  }
  for (const a of active) {
    if (a.effect.enemyDamageMult) {
      dmg = Math.floor(dmg * a.effect.enemyDamageMult);
    }
  }
  return Math.max(0, dmg);
}

export function calcBlockGain(
  baseBlock: number,
  playerStatuses: StatusMap,
  augments: string[] = [],
  isSkill = false
): number {
  const active = getActiveAugmentDefs(augments);
  const dex = playerStatuses.dexterity ?? 0;
  let flat = 0;
  let mult = 1;
  for (const a of active) {
    if (a.effect.flatBlockDelta) flat += a.effect.flatBlockDelta;
    if (isSkill && a.effect.skillBlockDelta) flat += a.effect.skillBlockDelta;
    if (a.effect.blockMult) mult *= a.effect.blockMult;
  }
  return Math.max(0, Math.floor((baseBlock + dex + flat) * mult));
}

export function getCardPreview(
  card: CardInstance,
  combat: CombatState | null,
  relics: string[],
  augments: string[] = [],
  targetEnemy?: EnemyInstance | null,
  runInfo?: { hp?: number; maxHp?: number; gold?: number }
): { dmg?: number; blk?: number; dmgState?: 'buff' | 'debuff' | 'normal'; blkState?: 'buff' | 'debuff' | 'normal' } {
  const def = CARD_DEFS[card.defId];
  const v = getCardValues(def, card.upgraded);
  if (!combat) return {};

  const active = getActiveAugmentDefs(augments);
  const effCost = getCardEffectiveCost(card);
  const zeroBonus = def.type === 'attack' && effCost === 0 ? combat.playerStatuses.zero_bonus ?? 0 : 0;
  const sharpenerBonus =
    def.type === 'attack' && !combat.firstAttackDoneThisCombat && relics.includes('sharpener') ? 7 : 0;

  let firstAtkBonus = 0;
  if (def.type === 'attack' && combat.attacksPlayedThisTurn === 0) {
    for (const a of active) {
      if (a.effect.onPlayCard?.firstAttackBonusDmg) {
        firstAtkBonus += a.effect.onPlayCard.firstAttackBonusDmg;
      }
    }
  }

  const otherHandCount = combat.hand.filter((c) => c.uid !== card.uid).length;

  let baseDmg: number | undefined;
  if (v.damageEqualsBlock) {
    baseDmg = combat.playerBlock;
  } else if (v.detonatePoisonMult !== undefined) {
    baseDmg = (targetEnemy?.statuses.poison ?? 0) * v.detonatePoisonMult;
  } else if (v.damagePerCardInHand !== undefined) {
    baseDmg = v.damagePerCardInHand * otherHandCount;
  } else if (v.damagePerExhaust !== undefined && v.damage === undefined) {
    baseDmg = v.damagePerExhaust * combat.exhaustPile.length;
  } else if (v.damagePerAttackPlayed !== undefined) {
    baseDmg = v.damagePerAttackPlayed * combat.attacksPlayedThisTurn;
  } else if (v.damage !== undefined) {
    baseDmg = v.damage;
    if (v.damagePerExhaust !== undefined) {
      baseDmg += v.damagePerExhaust * combat.exhaustPile.length;
    }
    if (v.bonusDmgIfHpLost && (combat.hpLostThisCombat ?? 0) > 0) {
      baseDmg += v.bonusDmgIfHpLost;
    }
    if (v.bonusDmgIfDiscarded && combat.discardedThisTurn) {
      baseDmg += v.bonusDmgIfDiscarded.damage ?? 0;
    }
  }

  let dmg: number | undefined;
  let dmgState: 'buff' | 'debuff' | 'normal' = 'normal';
  if (baseDmg !== undefined) {
    const defStatuses = targetEnemy ? targetEnemy.statuses : {};
    dmg = calcPlayerAttackDamage(
      baseDmg,
      combat.playerStatuses,
      defStatuses,
      augments,
      combat.turn,
      v.strengthMult ?? 1,
      zeroBonus + sharpenerBonus + firstAtkBonus,
      {
        effCost,
        relicCount: relics.length,
        gold: runInfo?.gold,
        exhaustCount: combat.exhaustPile.length,
        playerHp: runInfo?.hp,
        playerMaxHp: runInfo?.maxHp,
      }
    );
    if (v.damage !== undefined) {
      if (dmg > v.damage) dmgState = 'buff';
      else if (dmg < v.damage) dmgState = 'debuff';
    } else if (dmg > baseDmg) {
      dmgState = 'buff';
    }
  }

  let blk: number | undefined;
  let blkState: 'buff' | 'debuff' | 'normal' = 'normal';
  const rawBlockBase =
    v.block !== undefined || v.blockPerExhaust !== undefined || v.blockPerCardInHand !== undefined
      ? (v.block ?? 0) +
        (v.blockPerExhaust ? v.blockPerExhaust * combat.exhaustPile.length : 0) +
        (v.blockPerCardInHand ? v.blockPerCardInHand * otherHandCount : 0)
      : undefined;
  if (rawBlockBase !== undefined) {
    blk = calcBlockGain(rawBlockBase, combat.playerStatuses, augments, def.type === 'skill');
    if (blk > rawBlockBase) blkState = 'buff';
    else if (blk < rawBlockBase) blkState = 'debuff';
  }

  return { dmg, blk, dmgState, blkState };
}

export function getEnemyIntentDamage(
  enemy: EnemyInstance,
  playerStatuses: StatusMap,
  augments: string[] = [],
  ascension = 0
): number | null {
  if (enemy.intent.damage === undefined) return null;
  return calcEnemyAttackDamage(enemy.intent.damage, enemy.statuses, playerStatuses, augments, ascension, enemy.tier);
}

export function getCampfireHealAmount(run: RunState): number {
  const ascMods = getAscensionModifiers(run.ascension);
  const baseHeal = Math.max(10, Math.round(run.maxHp * 0.3));
  let mult = ascMods.campfireHealMult;
  for (const a of getActiveAugmentDefs(run.augments)) {
    if (a.effect.campfireHealMult) mult *= a.effect.campfireHealMult;
  }
  return Math.max(5, Math.round(baseHeal * mult));
}

export function getShopPriceMult(augments: string[], ascension = 0): number {
  let mult = getAscensionModifiers(ascension).shopPriceMult;
  for (const a of getActiveAugmentDefs(augments)) {
    if (a.effect.shopPriceMult) mult *= a.effect.shopPriceMult;
  }
  return mult;
}

export function rollActAugmentQueue(
  act: 1 | 2 | 3,
  config?: HextechCustomConfig
): PendingAugmentGrant[] {
  const queue: PendingAugmentGrant[] = [];
  const cfg = config ?? DEFAULT_HEXTECH_CONFIG;
  const picks = Math.max(1, Math.min(3, cfg.picksPerTrigger ?? 1));
  if (cfg.actStartEnabled[act - 1]) {
    for (let i = 0; i < picks; i++) {
      queue.push({ act, isBonus: false, sourceLabel: `第 ${act} 幕开局` });
    }
    if (cfg.actStartBonusChance > 0 && Math.random() * 100 < cfg.actStartBonusChance) {
      for (let i = 0; i < picks; i++) {
        queue.push({ act, isBonus: true, sourceLabel: `第 ${act} 幕加赠` });
      }
    }
  }
  return queue;
}

export function createNewRun(
  heroId: HeroClassId,
  ascension = 0,
  hextechConfig: HextechCustomConfig = DEFAULT_HEXTECH_CONFIG
): RunState {
  const hero = HEROES[heroId];
  const ascMods = getAscensionModifiers(ascension);
  const startMaxHp = Math.max(30, hero.maxHp - ascMods.maxHpPenalty);
  const startHp = Math.max(1, Math.round(startMaxHp * ascMods.startHpMult));

  const starterDeck = hero.starterDeck.map((id) => createCardInstance(id, false));
  for (let i = 0; i < ascMods.startInkBlots; i++) {
    starterDeck.push(createCardInstance('st_ink_blot', false));
  }

  const potions: (string | null)[] = Array.from({ length: ascMods.potionSlots }, (_, idx) =>
    idx === 0 ? 'red_ink' : null
  );

  const cfgSnapshot: HextechCustomConfig = {
    ...hextechConfig,
    actStartEnabled: [...hextechConfig.actStartEnabled] as [boolean, boolean, boolean],
    customFloors: [...hextechConfig.customFloors],
    tierWeights: { ...hextechConfig.tierWeights },
  };

  const act1Queue = rollActAugmentQueue(1, cfgSnapshot);
  const firstGrant = act1Queue[0] ?? null;
  const remainingQueue = firstGrant ? act1Queue.slice(1) : [];

  return {
    screen: firstGrant ? 'AUGMENT' : 'MAP',
    heroId,
    act: 1,
    actFloor: 0,
    ascension: ascMods.level,
    hp: startHp,
    maxHp: startMaxHp,
    gold: 99,
    deck: starterDeck,
    relics: [hero.starterRelicId],
    augments: [],
    augmentStagesClaimed: [],
    customAugmentFloorsClaimed: [],
    hextechConfig: cfgSnapshot,
    pendingAugmentQueue: remainingQueue,
    augmentOffer: firstGrant
      ? createAugmentOffer(firstGrant.act, [], firstGrant.isBonus, cfgSnapshot, firstGrant.sourceLabel)
      : null,
    potions,
    map: generateSpireMap(1, ascMods.level),
    currentNodeId: null,
    floor: 0,
    combat: null,
    reward: null,
    shop: null,
    activeEventId: null,
    eventResultLog: null,
    treasureRelicId: null,
    treasureGold: 0,
    treasureClaimed: false,
    campfireDone: false,
    newlyUnlockedAscension: null,
    stats: {
      enemiesDefeated: 0,
      elitesDefeated: 0,
      cardsPlayed: 0,
      maxFloorReached: 0,
      damageDealt: 0,
    },
  };
}

export function advanceToNextAct(run: RunState): RunState {
  const nextAct = Math.min(3, run.act + 1) as 1 | 2 | 3;
  const ascMods = getAscensionModifiers(run.ascension);
  const missingHp = Math.max(0, run.maxHp - run.hp);
  const healedHp = Math.min(run.maxHp, run.hp + Math.round(missingHp * ascMods.actHealRatio));
  const cfg = run.hextechConfig ?? DEFAULT_HEXTECH_CONFIG;

  const extraGrants: PendingAugmentGrant[] = [];
  const picks = Math.max(1, Math.min(3, cfg.picksPerTrigger ?? 1));
  const claimedFloors = run.customAugmentFloorsClaimed ?? [];
  let nextClaimedFloors = claimedFloors;
  if (run.floor > 0 && cfg.customFloors.includes(run.floor) && !claimedFloors.includes(run.floor)) {
    nextClaimedFloors = [...claimedFloors, run.floor];
    for (let i = 0; i < picks; i++) {
      extraGrants.push({ act: run.act, isBonus: false, sourceLabel: `第 ${run.floor} 层` });
    }
  }
  if (cfg.triggerAfterBoss) {
    for (let i = 0; i < picks; i++) {
      extraGrants.push({ act: run.act, isBonus: false, sourceLabel: `第 ${run.act} 幕 Boss` });
    }
  }

  const queue = [...extraGrants, ...rollActAugmentQueue(nextAct, cfg)];
  const canGrant = run.augments.length < AUGMENT_COUNT;
  const firstGrant = canGrant ? queue[0] ?? null : null;
  const remainingQueue = firstGrant ? queue.slice(1) : [];

  return {
    ...run,
    act: nextAct,
    actFloor: 0,
    hp: healedHp,
    map: generateSpireMap(nextAct, run.ascension),
    currentNodeId: null,
    screen: firstGrant ? 'AUGMENT' : 'MAP',
    combat: null,
    reward: null,
    shop: null,
    activeEventId: null,
    eventResultLog: null,
    treasureRelicId: null,
    treasureClaimed: false,
    campfireDone: false,
    customAugmentFloorsClaimed: nextClaimedFloors,
    pendingAugmentQueue: remainingQueue,
    augmentOffer: firstGrant
      ? createAugmentOffer(firstGrant.act, run.augments, firstGrant.isBonus, cfg, firstGrant.sourceLabel)
      : null,
  };
}

export function queueCustomAugmentsAfterRoom(
  run: RunState,
  roomKind: 'combat' | 'elite' | 'boss' | 'treasure' | 'campfire' | 'shop' | 'event'
): RunState {
  const cfg = run.hextechConfig ?? DEFAULT_HEXTECH_CONFIG;
  const picks = Math.max(1, Math.min(3, cfg.picksPerTrigger ?? 1));
  const grants: PendingAugmentGrant[] = [];
  const claimedFloors = run.customAugmentFloorsClaimed ?? [];
  let nextClaimedFloors = claimedFloors;

  if (run.floor > 0 && cfg.customFloors.includes(run.floor) && !claimedFloors.includes(run.floor)) {
    nextClaimedFloors = [...claimedFloors, run.floor];
    for (let i = 0; i < picks; i++) {
      grants.push({ act: run.act, isBonus: false, sourceLabel: `第 ${run.floor} 层` });
    }
  }

  if (roomKind === 'elite' && cfg.triggerAfterElite && cfg.eliteChance > 0 && Math.random() * 100 < cfg.eliteChance) {
    for (let i = 0; i < picks; i++) {
      grants.push({ act: run.act, isBonus: false, sourceLabel: '精英战后' });
    }
  }

  if (roomKind === 'treasure' && cfg.triggerAfterTreasure) {
    for (let i = 0; i < picks; i++) {
      grants.push({ act: run.act, isBonus: false, sourceLabel: '宝箱' });
    }
  }

  if (grants.length === 0 || run.augments.length >= AUGMENT_COUNT) {
    return {
      ...run,
      screen: 'MAP',
      reward: null,
      shop: null,
      activeEventId: null,
      eventResultLog: null,
      customAugmentFloorsClaimed: nextClaimedFloors,
    };
  }

  const firstGrant = grants[0];
  const remaining = [...grants.slice(1), ...(run.pendingAugmentQueue ?? [])];

  return {
    ...run,
    screen: 'AUGMENT',
    reward: null,
    shop: null,
    activeEventId: null,
    eventResultLog: null,
    customAugmentFloorsClaimed: nextClaimedFloors,
    pendingAugmentQueue: remaining,
    augmentOffer: createAugmentOffer(firstGrant.act, run.augments, firstGrant.isBonus, cfg, firstGrant.sourceLabel),
  };
}

export function applyImmediateAugment(
  run: RunState,
  augmentId: string
): {
  run: RunState;
  openDeckRemoveCount: number;
  openDeckUpgradeCount: number;
  openDeckDuplicateCount: number;
  augmentName: string;
  hasNextAugment: boolean;
} {
  const stage = run.augmentOffer?.stage ?? 1;
  const augDef = getActiveAugmentDefs([augmentId])[0];
  const onPick = augDef?.effect.onPick;

  let nextMaxHp = run.maxHp;
  let nextHp = run.hp;
  let nextGold = run.gold;
  let nextDeck = [...run.deck];
  const nextRelics = [...run.relics];
  const nextPotions = [...run.potions];
  let openDeckRemoveCount = 0;
  let openDeckUpgradeCount = 0;
  let openDeckDuplicateCount = 0;

  if (onPick) {
    if (onPick.maxHpDelta) {
      nextMaxHp = Math.max(20, nextMaxHp + onPick.maxHpDelta);
      if (onPick.maxHpDelta < 0) nextHp = Math.min(nextHp, nextMaxHp);
    }
    if (onPick.maxHpMult) {
      nextMaxHp = Math.max(30, Math.round(nextMaxHp * onPick.maxHpMult));
      nextHp = Math.min(nextHp, nextMaxHp);
    }
    if (onPick.healFull) {
      nextHp = nextMaxHp;
    }
    if (onPick.hpDelta) {
      nextHp = Math.max(1, Math.min(nextMaxHp, nextHp + onPick.hpDelta));
    }
    if (onPick.goldDelta) {
      nextGold = Math.max(0, nextGold + onPick.goldDelta);
    }
    if (onPick.addRelics) {
      const avail = shuffle(getCollectibleRelics(nextRelics)).slice(0, onPick.addRelics);
      for (const r of avail) nextRelics.push(r.id);
    }
    if (onPick.addPotions) {
      for (let i = 0; i < onPick.addPotions; i++) {
        const emptyIdx = nextPotions.findIndex((p) => p === null);
        if (emptyIdx !== -1) {
          nextPotions[emptyIdx] = getRandomPotionId();
        } else {
          nextGold += 35;
        }
      }
    }
    if (onPick.removeRandomStarters) {
      const starters = shuffle(
        nextDeck.filter((c) => CARD_DEFS[c.defId].rarity === 'starter')
      ).slice(0, onPick.removeRandomStarters);
      const rmIds = new Set(starters.map((c) => c.uid));
      nextDeck = nextDeck.filter((c) => !rmIds.has(c.uid));
    }
    if (onPick.transformStarters) {
      const starters = shuffle(
        nextDeck.filter((c) => CARD_DEFS[c.defId].rarity === 'starter')
      ).slice(0, onPick.transformStarters);
      const rmIds = new Set(starters.map((c) => c.uid));
      const pool = shuffle(
        getRewardPoolForHero(run.heroId).filter((c) => c.rarity === 'uncommon' || c.rarity === 'rare')
      );
      nextDeck = nextDeck.filter((c) => !rmIds.has(c.uid));
      for (let i = 0; i < starters.length; i++) {
        const chosen = pool[i % pool.length];
        if (chosen) nextDeck.push(createCardInstance(chosen.id, true));
      }
    }
    if (onPick.upgradeAllRarity && onPick.upgradeAllRarity.length > 0) {
      const set = new Set(onPick.upgradeAllRarity);
      nextDeck = nextDeck.map((c) => {
        const def = CARD_DEFS[c.defId];
        if (!c.upgraded && set.has(def.rarity as 'starter' | 'common' | 'uncommon' | 'rare')) {
          return { ...c, upgraded: true };
        }
        return c;
      });
    }
    if (onPick.upgradeAllType && onPick.upgradeAllType.length > 0) {
      const set = new Set(onPick.upgradeAllType);
      nextDeck = nextDeck.map((c) => {
        const def = CARD_DEFS[c.defId];
        if (!c.upgraded && set.has(def.type as 'attack' | 'skill' | 'power')) {
          return { ...c, upgraded: true };
        }
        return c;
      });
    }
    if (onPick.upgradeRandom) {
      const upgradeable = shuffle(
        nextDeck.filter((c) => !c.upgraded && CARD_DEFS[c.defId].type !== 'status')
      ).slice(0, onPick.upgradeRandom);
      const upIds = new Set(upgradeable.map((c) => c.uid));
      nextDeck = nextDeck.map((c) => (upIds.has(c.uid) ? { ...c, upgraded: true } : c));
    }
    if (onPick.addForeignCards) {
      const otherHeroes = (['swordsman', 'eraser', 'ranger'] as HeroClassId[]).filter((h) => h !== run.heroId);
      const allowedRarities = new Set(onPick.addForeignCards.rarity ?? ['uncommon', 'rare']);
      const foreignPool = otherHeroes
        .flatMap((h) => getRewardPoolForHero(h))
        .filter((c) => allowedRarities.has(c.rarity as 'uncommon' | 'rare'));
      const picks = shuffle(foreignPool).slice(0, onPick.addForeignCards.count);
      for (const p of picks) {
        nextDeck.push(createCardInstance(p.id, !!onPick.addForeignCards.upgraded));
      }
    }
    if (onPick.addHeroCards) {
      let pool = getRewardPoolForHero(run.heroId);
      if (onPick.addHeroCards.rarity) {
        const filtered = pool.filter((c) => c.rarity === onPick.addHeroCards!.rarity);
        if (filtered.length > 0) pool = filtered;
      }
      if (onPick.addHeroCards.type) {
        const filtered = pool.filter((c) => c.type === onPick.addHeroCards!.type);
        if (filtered.length > 0) pool = filtered;
      }
      const shuffled = shuffle(pool);
      for (let i = 0; i < onPick.addHeroCards.count; i++) {
        const chosen = shuffled[i % shuffled.length];
        if (chosen) nextDeck.push(createCardInstance(chosen.id, !!onPick.addHeroCards.upgraded));
      }
    }
    if (onPick.addStatusCards) {
      for (let i = 0; i < onPick.addStatusCards.count; i++) {
        nextDeck.push(createCardInstance(onPick.addStatusCards.defId, false));
      }
    }
    if (onPick.openDeckRemove) {
      openDeckRemoveCount = Math.min(onPick.openDeckRemove, Math.max(0, nextDeck.length - 5));
    }
    if (onPick.openDeckUpgrade) {
      const hasUp = nextDeck.some((c) => !c.upgraded && CARD_DEFS[c.defId].type !== 'status');
      if (hasUp) openDeckUpgradeCount = onPick.openDeckUpgrade;
    }
    if (onPick.openDeckDuplicate) {
      openDeckDuplicateCount = onPick.openDeckDuplicate;
    }
  }

  const nextAugments = [...run.augments, augmentId];
  const queue = run.pendingAugmentQueue ?? [];
  const cfg = run.hextechConfig ?? DEFAULT_HEXTECH_CONFIG;
  const canGrantMore = nextAugments.length < AUGMENT_COUNT;
  const nextGrant = canGrantMore ? queue[0] ?? null : null;
  const remainingQueue = nextGrant ? queue.slice(1) : [];

  return {
    run: {
      ...run,
      screen: nextGrant ? 'AUGMENT' : 'MAP',
      hp: nextHp,
      maxHp: nextMaxHp,
      gold: nextGold,
      deck: nextDeck,
      relics: nextRelics,
      potions: nextPotions,
      augments: nextAugments,
      augmentStagesClaimed: run.augmentStagesClaimed.includes(stage)
        ? run.augmentStagesClaimed
        : [...run.augmentStagesClaimed, stage],
      pendingAugmentQueue: remainingQueue,
      augmentOffer: nextGrant
        ? createAugmentOffer(nextGrant.act, nextAugments, nextGrant.isBonus, cfg, nextGrant.sourceLabel)
        : null,
    },
    openDeckRemoveCount,
    openDeckUpgradeCount,
    openDeckDuplicateCount,
    augmentName: augDef?.name ?? '海克斯法则',
    hasNextAugment: !!nextGrant,
  };
}

function getBaseDrawCount(augments: string[]): number {
  let base = 5;
  for (const a of getActiveAugmentDefs(augments)) {
    if (a.effect.baseDrawDelta) base += a.effect.baseDrawDelta;
  }
  return Math.max(3, base);
}

function getMaxHandSize(augments: string[]): number {
  let limit = 10;
  for (const a of getActiveAugmentDefs(augments)) {
    if (a.effect.maxHandCap) limit = Math.min(limit, a.effect.maxHandCap);
  }
  return limit;
}

function getExtraPoisonBonus(augments: string[]): number {
  let bonus = 0;
  for (const a of getActiveAugmentDefs(augments)) {
    if (a.effect.extraPoisonApplied) bonus += a.effect.extraPoisonApplied;
  }
  return bonus;
}

function makeRandomHandCardsZeroCost(hand: CardInstance[], count: number, floats?: FloatingText[]) {
  if (count <= 0 || hand.length === 0) return;
  const eligible = hand
    .map((c, idx) => ({ c, idx, cost: getCardEffectiveCost(c) }))
    .filter((item) => item.cost > 0);
  const picks = shuffle(eligible).slice(0, count);
  for (const p of picks) {
    hand[p.idx] = { ...hand[p.idx], tempCost: 0, tempCostZero: true };
  }
  if (picks.length > 0 && floats) {
    pushFloat(floats, 'player', `${picks.length} 张牌变 0 费!`, '#1F57A4');
  }
}

interface DrawFlags {
  zeroGravityUsed: boolean;
  firstAttackDiscountUsed: boolean;
  firstSkillDiscountUsed: boolean;
}

function drawFromPiles(
  drawPile: CardInstance[],
  discardPile: CardInstance[],
  hand: CardInstance[],
  count: number,
  augments: string[],
  flags: DrawFlags
): {
  drawPile: CardInstance[];
  discardPile: CardInstance[];
  hand: CardInstance[];
  drawn: number;
  reshuffled: boolean;
  flags: DrawFlags;
} {
  const active = getActiveAugmentDefs(augments);
  let d = [...drawPile];
  let dis = [...discardPile];
  const h = [...hand];
  let drawn = 0;
  let reshuffled = false;
  const nextFlags: DrawFlags = { ...flags };
  const maxHand = getMaxHandSize(augments);

  const chaos = active.some((a) => a.effect.onDraw?.chaosCost);
  const zeroGrav = active.some((a) => a.effect.onDraw?.firstHighCostZero);
  const atkDiscount = active.reduce((acc, a) => acc + (a.effect.onDraw?.firstAttackDiscount ?? 0), 0);
  const sklDiscount = active.reduce((acc, a) => acc + (a.effect.onDraw?.firstSkillDiscount ?? 0), 0);

  for (let i = 0; i < count; i++) {
    if (d.length === 0) {
      if (dis.length === 0) break;
      d = shuffle(dis);
      dis = [];
      reshuffled = true;
    }
    const card = d.pop();
    if (!card) break;

    const cleanCard: CardInstance = { ...card, tempCostZero: false, tempCost: undefined };
    if (h.length >= maxHand) {
      dis.push(cleanCard);
      continue;
    }

    const def = CARD_DEFS[cleanCard.defId];
    const vals = getCardValues(def, cleanCard.upgraded);

    if (chaos && !vals.unplayable && vals.cost > 0) {
      cleanCard.tempCost = Math.floor(Math.random() * 3); // 0, 1, or 2
    }

    if (zeroGrav && !nextFlags.zeroGravityUsed && !vals.unplayable && getCardEffectiveCost(cleanCard) >= 2) {
      cleanCard.tempCost = 0;
      cleanCard.tempCostZero = true;
      nextFlags.zeroGravityUsed = true;
    }

    if (
      atkDiscount > 0 &&
      !nextFlags.firstAttackDiscountUsed &&
      def.type === 'attack' &&
      !vals.unplayable &&
      getCardEffectiveCost(cleanCard) >= 1
    ) {
      const newC = Math.max(0, getCardEffectiveCost(cleanCard) - atkDiscount);
      cleanCard.tempCost = newC;
      cleanCard.tempCostZero = newC === 0;
      nextFlags.firstAttackDiscountUsed = true;
    }

    if (
      sklDiscount > 0 &&
      !nextFlags.firstSkillDiscountUsed &&
      def.type === 'skill' &&
      !vals.unplayable &&
      getCardEffectiveCost(cleanCard) >= 1
    ) {
      const newC = Math.max(0, getCardEffectiveCost(cleanCard) - sklDiscount);
      cleanCard.tempCost = newC;
      cleanCard.tempCostZero = newC === 0;
      nextFlags.firstSkillDiscountUsed = true;
    }

    h.push(cleanCard);
    drawn += 1;
  }
  return { drawPile: d, discardPile: dis, hand: h, drawn, reshuffled, flags: nextFlags };
}

interface CombatCounters {
  damageDealtDelta: number;
  enemiesKilledDelta: number;
  playerHp: number;
  maxHp: number;
}

function drawIntoCombat(
  combat: CombatState,
  count: number,
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters?: CombatCounters,
  allowReshuffleTrigger = true
): number {
  const dr = drawFromPiles(combat.drawPile, combat.discardPile, combat.hand, count, augments, {
    zeroGravityUsed: !!combat.zeroGravityUsedThisTurn,
    firstAttackDiscountUsed: !!combat.firstAttackDiscountUsed,
    firstSkillDiscountUsed: !!combat.firstSkillDiscountUsed,
  });
  combat.drawPile = dr.drawPile;
  combat.discardPile = dr.discardPile;
  combat.hand = dr.hand;
  combat.zeroGravityUsedThisTurn = dr.flags.zeroGravityUsed;
  combat.firstAttackDiscountUsed = dr.flags.firstAttackDiscountUsed;
  combat.firstSkillDiscountUsed = dr.flags.firstSkillDiscountUsed;

  let totalDrawn = dr.drawn;
  if (allowReshuffleTrigger && dr.reshuffled) {
    const active = getActiveAugmentDefs(augments);
    let bonusDraw = 0;
    for (const a of active) {
      const r = a.effect.onReshuffle;
      if (!r) continue;
      if (r.energy) combat.energy += r.energy;
      if (r.block) {
        if (counters) {
          applyPlayerBlockGain(combat, r.block, relics, augments, floats, vfx, sfx, counters);
        } else {
          combat.playerBlock += r.block;
        }
        pushVfx(vfx, 'player', 'block');
      }
      if (r.strength) {
        combat.playerStatuses = addStatus(combat.playerStatuses, 'strength', r.strength);
      }
      if (r.heal && counters) {
        const healed = Math.min(counters.maxHp - counters.playerHp, r.heal);
        counters.playerHp += healed;
        if (healed > 0) pushFloat(floats, 'player', `+${healed} HP`, '#1E7D58');
      }
      if (r.damageAll) {
        for (let i = 0; i < combat.enemies.length; i++) {
          if (combat.enemies[i].hp > 0) {
            const res = dealDamageToEnemy(combat.enemies[i], r.damageAll, floats, vfx);
            combat.enemies[i] = res.enemy;
            if (counters) {
              counters.damageDealtDelta += res.hpDamage;
              if (res.killed) {
                handleEnemyKilled(combat, res.enemy, relics, augments, floats, vfx, sfx, counters);
              }
            }
          }
        }
      }
      if (r.poisonAll) {
        const amt = r.poisonAll + getExtraPoisonBonus(augments);
        for (const e of combat.enemies) {
          if (e.hp > 0) {
            e.statuses = addStatus(e.statuses, 'poison', amt);
            pushFloat(floats, e.uid, `+${amt} 晕染`, '#1E7D58');
            pushVfx(vfx, e.uid, 'poison');
          }
        }
      }
      if (r.draw) bonusDraw += r.draw;
      pushFloat(floats, 'player', `${a.name} 触发!`, '#1F57A4');
    }

    if (bonusDraw > 0) {
      totalDrawn += drawIntoCombat(combat, bonusDraw, relics, augments, floats, vfx, sfx, counters, false);
    }
  }
  return totalDrawn;
}

export function initCombat(run: RunState, encounterType: 'combat' | 'elite' | 'boss'): CombatState {
  const enemyIds = pickEncounter(run.act, run.actFloor, encounterType);
  const augs = run.augments ?? [];
  const active = getActiveAugmentDefs(augs);
  const ascMods = getAscensionModifiers(run.ascension);
  const floorScale = encounterType === 'combat' ? 1 + Math.max(0, run.actFloor - 2) * 0.032 : 1;

  let augEnemyHpMult = 1;
  let enemyStartBlock = 0;
  let randomEnemyStartBlock = 0;
  let enemyStartDamageAll = 0;
  const extraEnemyStatuses: StatusMap = {};
  const extraEliteStatuses: StatusMap = {};
  const extraPoison = getExtraPoisonBonus(augs);

  let playerStatuses: StatusMap = {};
  if (run.relics.includes('paperclip')) playerStatuses = addStatus(playerStatuses, 'strength', 1);
  if (run.relics.includes('whiteout_pen')) playerStatuses = addStatus(playerStatuses, 'dexterity', 1);
  if (run.relics.includes('metal_compass')) playerStatuses = addStatus(playerStatuses, 'thorns', 3);

  let maxEnergy = 3 + (run.relics.includes('gold_fountain_pen') ? 1 : 0);
  let startEnergyDelta = run.relics.includes('sticky_note') ? 1 : 0;
  let startDrawDelta = run.relics.includes('ink_cartridge') ? 2 : 0;
  let startBlock = run.relics.includes('clear_ruler') ? 9 : 0;
  let randomZeroCount = 0;

  const initialDiscardPile: CardInstance[] = [];
  const initialHandBonus: CardInstance[] = [];

  for (const a of active) {
    const e = a.effect;
    if (e.enemyMaxHpMult) augEnemyHpMult *= e.enemyMaxHpMult;
    if (e.maxEnergyDelta) maxEnergy += e.maxEnergyDelta;
    if (e.maxEnergyIfDeckLte && run.deck.length <= e.maxEnergyIfDeckLte.limit) {
      maxEnergy += e.maxEnergyIfDeckLte.bonus;
    }
    if (e.maxEnergyIfDeckGte && run.deck.length >= e.maxEnergyIfDeckGte.limit) {
      maxEnergy += e.maxEnergyIfDeckGte.bonus;
    }

    const cs = e.onCombatStart;
    if (cs) {
      if (cs.playerBlock) startBlock += cs.playerBlock;
      if (cs.playerBlockPerDeck5) startBlock += Math.floor(run.deck.length / 5) * cs.playerBlockPerDeck5;
      if (cs.playerStatuses) playerStatuses = mergeStatuses(playerStatuses, cs.playerStatuses);
      if (cs.startEnergyDelta) startEnergyDelta += cs.startEnergyDelta;
      if (cs.startDrawDelta) startDrawDelta += cs.startDrawDelta;
      if (cs.enemyStartBlock) enemyStartBlock += cs.enemyStartBlock;
      if (cs.randomEnemyStartBlock) randomEnemyStartBlock += cs.randomEnemyStartBlock;
      if (cs.enemyStartDamageAll) enemyStartDamageAll += cs.enemyStartDamageAll;
      if (cs.enemyStatuses) {
        for (const [k, v] of Object.entries(cs.enemyStatuses)) {
          if (typeof v === 'number') {
            const key = k as StatusType;
            extraEnemyStatuses[key] = (extraEnemyStatuses[key] ?? 0) + v + (key === 'poison' ? extraPoison : 0);
          }
        }
      }
      if (cs.eliteBossEnemyStatuses) {
        for (const [k, v] of Object.entries(cs.eliteBossEnemyStatuses)) {
          if (typeof v === 'number') {
            const key = k as StatusType;
            extraEliteStatuses[key] = (extraEliteStatuses[key] ?? 0) + v;
          }
        }
      }
      if (cs.addDiscardCards) {
        for (let i = 0; i < cs.addDiscardCards.count; i++) {
          initialDiscardPile.push(createCardInstance(cs.addDiscardCards.defId, false));
        }
      }
      if (cs.addHandCards) {
        for (let i = 0; i < cs.addHandCards.count; i++) {
          const card = createCardInstance(cs.addHandCards.defId, !!cs.addHandCards.upgraded);
          if (cs.addHandCards.tempCostZero) {
            card.tempCost = 0;
            card.tempCostZero = true;
          }
          initialHandBonus.push(card);
        }
      }
      if (cs.randomHandCardZeroCost) {
        randomZeroCount += cs.randomHandCardZeroCost;
      }
    }
  }

  const enemies: EnemyInstance[] = enemyIds.map((defId, idx) => {
    const def = ENEMY_DEFS[defId];
    const ascTierHpMult =
      def.tier === 'boss'
        ? ascMods.bossHpMult
        : def.tier === 'elite'
        ? ascMods.eliteHpMult
        : ascMods.normalHpMult;
    const scaledMaxHp = Math.max(
      8,
      Math.round(def.maxHp * floorScale * augEnemyHpMult * ascTierHpMult * ascMods.allEnemyHpMult)
    );
    let initialStatuses: StatusMap = { ...(def.initialStatuses ?? {}) };

    // Ascension 11: enemies start with extra Strength
    const ascStr = def.tier === 'boss' ? ascMods.bossStartStrength : ascMods.enemyStartStrength;
    if (ascStr > 0) {
      initialStatuses = addStatus(initialStatuses, 'strength', ascStr);
    }

    if (run.relics.includes('glue_stick')) {
      if ((initialStatuses.artifact ?? 0) > 0) {
        initialStatuses = addStatus(initialStatuses, 'artifact', -1);
      } else {
        initialStatuses = addStatus(initialStatuses, 'vulnerable', 1);
      }
    }
    initialStatuses = mergeStatuses(initialStatuses, extraEnemyStatuses);
    if (encounterType === 'elite' || encounterType === 'boss') {
      initialStatuses = mergeStatuses(initialStatuses, extraEliteStatuses);
    }

    let startHp = scaledMaxHp;
    let startBlk = enemyStartBlock;
    if (enemyStartDamageAll > 0) {
      let rem = enemyStartDamageAll;
      if (startBlk > 0) {
        const abs = Math.min(startBlk, rem);
        startBlk -= abs;
        rem -= abs;
      }
      startHp = Math.max(1, startHp - rem);
    }

    const startStep = idx % 2;
    return {
      uid: nextUid('enemy'),
      defId,
      name: def.name,
      sprite: def.sprite,
      tier: def.tier,
      hp: startHp,
      maxHp: scaledMaxHp,
      block: startBlk,
      statuses: initialStatuses,
      stepIndex: startStep,
      intent: def.getIntent(1, startHp / scaledMaxHp, startStep),
      animState: 'idle',
    };
  });

  if (randomEnemyStartBlock > 0 && enemies.length > 0) {
    const pickIdx = Math.floor(Math.random() * enemies.length);
    enemies[pickIdx].block += randomEnemyStartBlock;
  }

  const startEnergy = Math.max(1, maxEnergy + startEnergyDelta);
  const startDrawCount = Math.max(3, getBaseDrawCount(augs) + startDrawDelta);

  const deckCopy: CardInstance[] = run.deck.map((c) => ({ ...c, tempCostZero: false, tempCost: undefined }));
  const initialDrawPile = shuffle(deckCopy);
  const drawn = drawFromPiles(initialDrawPile, initialDiscardPile, [], startDrawCount, augs, {
    zeroGravityUsed: false,
    firstAttackDiscountUsed: false,
    firstSkillDiscountUsed: false,
  });

  const maxHand = getMaxHandSize(augs);
  const hand = [...drawn.hand];
  const discardPile = [...drawn.discardPile];
  for (const bonusCard of initialHandBonus) {
    if (hand.length < maxHand) hand.push(bonusCard);
    else discardPile.push(bonusCard);
  }
  if (randomZeroCount > 0) {
    makeRandomHandCardsZeroCost(hand, randomZeroCount);
  }

  return {
    encounterType,
    turn: 1,
    phase: 'player',
    energy: startEnergy,
    maxEnergy,
    nextTurnEnergyBonus: 0,
    playerBlock: startBlock,
    playerStatuses,
    playerAnim: 'idle',
    drawPile: drawn.drawPile,
    hand,
    discardPile,
    exhaustPile: [],
    enemies,
    attacksPlayedThisTurn: 0,
    skillsPlayedThisTurn: 0,
    cardsPlayedThisTurn: 0,
    cardsPlayedThisCombat: 0,
    zeroCostPlayedThisTurn: false,
    discardedThisTurn: false,
    erasedOnceThisCombat: false,
    firstAttackDoneThisCombat: false,
    firstSkillErasedThisTurn: false,
    firstAttackErasedThisTurn: false,
    firstRareOrPowerEchoed: false,
    zeroGravityUsedThisTurn: drawn.flags.zeroGravityUsed,
    firstAttackDiscountUsed: drawn.flags.firstAttackDiscountUsed,
    firstSkillDiscountUsed: drawn.flags.firstSkillDiscountUsed,
    luckyTriggersThisTurn: 0,
    lifestealTriggersThisTurn: 0,
    blockCounterTriggersThisTurn: 0,
    hpLostThisCombat: 0,
    hpLostThisTurn: 0,
    nextTurnExtraDraw: 0,
    bountyGoldEarned: 0,
    maxHpEarnedInCombat: 0,
    selectedCardUid: null,
    selectedPotionIndex: null,
    pendingChoice: null,
    floatingTexts: [],
    vfxList: [],
    shake: false,
  };
}

export interface CombatUpdateResult {
  combat: CombatState;
  playerHp: number;
  damageDealtDelta: number;
  enemiesKilledDelta: number;
  sfx: ('attack' | 'heavy_attack' | 'block' | 'buff' | 'debuff' | 'erase' | 'poison' | 'card_draw' | 'heal' | 'potion')[];
}

function pushFloat(list: FloatingText[], targetId: string, text: string, color: string) {
  list.push({ id: nextUid('ft'), targetId, text, color });
}

function pushVfx(list: VfxEffect[], targetId: string, kind: VfxEffect['kind']) {
  list.push({ id: nextUid('vfx'), targetId, kind });
}

const ENEMY_DEBUFF_KEYS = new Set<StatusType>(['weak', 'vulnerable', 'poison']);

function applyDebuffToEnemy(
  enemy: EnemyInstance,
  key: StatusType,
  amount: number,
  floats: FloatingText[],
  vfx?: VfxEffect[]
): boolean {
  if (amount <= 0) return false;
  if (ENEMY_DEBUFF_KEYS.has(key) && (enemy.statuses.artifact ?? 0) > 0) {
    enemy.statuses = addStatus(enemy.statuses, 'artifact', -1);
    pushFloat(floats, enemy.uid, '护佑抵消!', '#B9770E');
    return false;
  }
  enemy.statuses = addStatus(enemy.statuses, key, amount);
  if (key === 'poison' && vfx) {
    pushVfx(vfx, enemy.uid, 'poison');
  }
  return true;
}

function dealDamageToEnemy(
  enemy: EnemyInstance,
  rawDmg: number,
  floats: FloatingText[],
  vfx: VfxEffect[]
): { enemy: EnemyInstance; hpDamage: number; killed: boolean } {
  const wasAlive = enemy.hp > 0;
  let remaining = rawDmg;
  let newBlock = enemy.block;
  if (newBlock > 0) {
    const absorbed = Math.min(newBlock, remaining);
    newBlock -= absorbed;
    remaining -= absorbed;
  }
  const newHp = Math.max(0, enemy.hp - remaining);
  const actualHpDmg = enemy.hp - newHp;
  let nextStatuses = enemy.statuses;

  pushVfx(vfx, enemy.uid, 'slash');
  if (actualHpDmg > 0) {
    pushFloat(floats, enemy.uid, `-${actualHpDmg}`, '#C93333');
    if (newHp > 0) {
      if ((nextStatuses.plated_armor ?? 0) > 0) {
        nextStatuses = addStatus(nextStatuses, 'plated_armor', -1);
        pushFloat(floats, enemy.uid, '-1 镀层', '#5A6475');
      }
      if ((nextStatuses.curled ?? 0) > 0) {
        const curlBlk = nextStatuses.curled!;
        newBlock += curlBlk;
        nextStatuses = addStatus(nextStatuses, 'curled', -curlBlk);
        pushFloat(floats, enemy.uid, `卷曲 +${curlBlk} 格挡!`, '#1F57A4');
        pushVfx(vfx, enemy.uid, 'block');
      }
    }
  } else if (rawDmg > 0) {
    pushFloat(floats, enemy.uid, '格挡!', '#1F57A4');
  }

  return {
    enemy: {
      ...enemy,
      hp: newHp,
      block: newBlock,
      statuses: nextStatuses,
      animState: actualHpDmg > 0 ? 'hit' : enemy.animState,
    },
    hpDamage: actualHpDmg,
    killed: wasAlive && newHp === 0,
  };
}

function dealDamageRandomEnemy(
  combat: CombatState,
  rawDmg: number,
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters: CombatCounters
) {
  const aliveIndices = combat.enemies.map((e, idx) => (e.hp > 0 ? idx : -1)).filter((i) => i !== -1);
  if (aliveIndices.length === 0) return;
  const pickIdx = aliveIndices[Math.floor(Math.random() * aliveIndices.length)];
  const res = dealDamageToEnemy(combat.enemies[pickIdx], rawDmg, floats, vfx);
  combat.enemies[pickIdx] = res.enemy;
  counters.damageDealtDelta += res.hpDamage;
  if (res.killed) {
    handleEnemyKilled(combat, res.enemy, relics, augments, floats, vfx, sfx, counters);
  }
}

function dealDamageAllEnemies(
  combat: CombatState,
  rawDmg: number,
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters: CombatCounters
) {
  for (let i = 0; i < combat.enemies.length; i++) {
    if (combat.enemies[i].hp > 0) {
      const res = dealDamageToEnemy(combat.enemies[i], rawDmg, floats, vfx);
      combat.enemies[i] = res.enemy;
      counters.damageDealtDelta += res.hpDamage;
      if (res.killed) {
        handleEnemyKilled(combat, res.enemy, relics, augments, floats, vfx, sfx, counters);
      }
    }
  }
}

function applyPoisonRandomEnemy(
  combat: CombatState,
  baseAmount: number,
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx']
) {
  const alive = combat.enemies.filter((e) => e.hp > 0);
  if (alive.length === 0) return;
  const pick = alive[Math.floor(Math.random() * alive.length)];
  const total = baseAmount + getExtraPoisonBonus(augments);
  if (applyDebuffToEnemy(pick, 'poison', total, floats, vfx)) {
    pushFloat(floats, pick.uid, `+${total} 晕染`, '#1E7D58');
    sfx.push('poison');
  }
}

function applyPoisonAllEnemies(
  combat: CombatState,
  baseAmount: number,
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx']
) {
  const total = baseAmount + getExtraPoisonBonus(augments);
  let applied = false;
  for (const e of combat.enemies) {
    if (e.hp > 0) {
      if (applyDebuffToEnemy(e, 'poison', total, floats, vfx)) {
        pushFloat(floats, e.uid, `+${total} 晕染`, '#1E7D58');
        applied = true;
      }
    }
  }
  if (applied) sfx.push('poison');
}

function applyPlayerHpLossTriggers(
  combat: CombatState,
  amount: number,
  attackerIdx: number | null,
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters: CombatCounters
) {
  if (amount <= 0) return;
  combat.hpLostThisCombat = (combat.hpLostThisCombat ?? 0) + amount;
  combat.hpLostThisTurn = (combat.hpLostThisTurn ?? 0) + amount;

  const bloodRage = combat.playerStatuses.blood_rage ?? 0;
  if (bloodRage > 0) {
    combat.playerStatuses = addStatus(combat.playerStatuses, 'strength', bloodRage);
    pushFloat(floats, 'player', `血怒 +${bloodRage} 力量`, '#C93333');
    sfx.push('buff');
  }

  for (const a of getActiveAugmentDefs(augments)) {
    const h = a.effect.onPlayerHpLoss;
    if (!h) continue;
    if (h.strength) {
      combat.playerStatuses = addStatus(combat.playerStatuses, 'strength', h.strength);
      pushFloat(floats, 'player', `+${h.strength} 力量`, '#C93333');
    }
    if (h.thorns) {
      combat.playerStatuses = addStatus(combat.playerStatuses, 'thorns', h.thorns);
    }
    if (h.block) {
      applyPlayerBlockGain(combat, h.block, relics, augments, floats, vfx, sfx, counters);
      pushFloat(floats, 'player', `+${h.block} 格挡`, '#1F57A4');
    }
    if (h.draw) {
      drawIntoCombat(combat, h.draw, relics, augments, floats, vfx, sfx, counters);
    }
    if (h.energyNextTurn) {
      combat.nextTurnEnergyBonus += h.energyNextTurn;
      pushFloat(floats, 'player', `下回合 +${h.energyNextTurn} 费`, '#B9770E');
    }
    if (h.damageAttacker && attackerIdx !== null && combat.enemies[attackerIdx]?.hp > 0) {
      const res = dealDamageToEnemy(combat.enemies[attackerIdx], h.damageAttacker, floats, vfx);
      combat.enemies[attackerIdx] = res.enemy;
      counters.damageDealtDelta += res.hpDamage;
      if (res.killed) {
        handleEnemyKilled(combat, res.enemy, relics, augments, floats, vfx, sfx, counters);
      }
    }
  }
}

function handleEnemyKilled(
  combat: CombatState,
  deadEnemy: EnemyInstance,
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters: CombatCounters
): void {
  counters.enemiesKilledDelta += 1;

  if (relics.includes('ink_dropper')) {
    counters.playerHp = Math.min(counters.maxHp, counters.playerHp + 4);
    pushFloat(floats, 'player', '+4 HP', '#1E7D58');
  }

  for (const a of getActiveAugmentDefs(augments)) {
    const k = a.effect.onEnemyKill;
    if (!k) continue;

    if (k.spreadPoison !== undefined) {
      const deadPoison = deadEnemy.statuses.poison ?? 0;
      const alive = combat.enemies.filter((e) => e.hp > 0);
      if (deadPoison > 0 && alive.length > 0) {
        const target = alive[Math.floor(Math.random() * alive.length)];
        target.statuses = addStatus(target.statuses, 'poison', deadPoison);
        pushFloat(floats, target.uid, `传染 +${deadPoison} 晕染`, '#1E7D58');
        pushVfx(vfx, target.uid, 'poison');
        if (k.spreadPoison > 0) {
          for (const e of alive) {
            e.statuses = addStatus(e.statuses, 'poison', k.spreadPoison);
            pushFloat(floats, e.uid, `+${k.spreadPoison} 扩散`, '#1E7D58');
          }
        }
        sfx.push('poison');
      }
    }
    if (k.strength) {
      combat.playerStatuses = addStatus(combat.playerStatuses, 'strength', k.strength);
    }
    if (k.energy) {
      combat.energy += k.energy;
    }
    if (k.draw) {
      drawIntoCombat(combat, k.draw, relics, augments, floats, vfx, sfx, counters);
    }
    if (k.gold) {
      combat.bountyGoldEarned = (combat.bountyGoldEarned ?? 0) + k.gold;
    }
    if (k.heal) {
      const healed = Math.min(counters.maxHp - counters.playerHp, k.heal);
      counters.playerHp += healed;
      if (healed > 0) pushFloat(floats, 'player', `+${healed} HP`, '#1E7D58');
    }
    if (k.block) {
      applyPlayerBlockGain(combat, k.block, relics, augments, floats, vfx, sfx, counters);
    }
    if (k.maxHp) {
      combat.maxHpEarnedInCombat = (combat.maxHpEarnedInCombat ?? 0) + k.maxHp;
      counters.maxHp += k.maxHp;
      counters.playerHp += k.maxHp;
      pushFloat(floats, 'player', `最大生命 +${k.maxHp}`, '#1E7D58');
    }
    if (k.damageAll) {
      dealDamageAllEnemies(combat, k.damageAll, relics, augments, floats, vfx, sfx, counters);
    }
    if (k.gold || k.strength || k.energy) {
      pushFloat(floats, 'player', `${a.name} 击杀触发!`, '#B9770E');
      sfx.push('buff');
    }
  }
}

function applyPlayerBlockGain(
  combat: CombatState,
  amount: number,
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters: CombatCounters
): void {
  if (amount <= 0) return;
  combat.playerBlock += amount;

  for (const a of getActiveAugmentDefs(augments)) {
    const gb = a.effect.onGainBlock;
    if (!gb) continue;
    const cap = gb.maxPerTurn ?? 12;
    if ((combat.blockCounterTriggersThisTurn ?? 0) >= cap) continue;
    combat.blockCounterTriggersThisTurn = (combat.blockCounterTriggersThisTurn ?? 0) + 1;

    if (gb.damageRandom) {
      dealDamageRandomEnemy(combat, gb.damageRandom, relics, augments, floats, vfx, sfx, counters);
    }
    if (gb.damageAll) {
      dealDamageAllEnemies(combat, gb.damageAll, relics, augments, floats, vfx, sfx, counters);
    }
    if (gb.poisonRandom) {
      applyPoisonRandomEnemy(combat, gb.poisonRandom, augments, floats, vfx, sfx);
    }
  }
}

function applyExhaustTriggers(
  combat: CombatState,
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters: CombatCounters
): CombatState {
  const c = { ...combat, enemies: combat.enemies.map((e) => ({ ...e })) };
  sfx.push('erase');

  if (!c.erasedOnceThisCombat && relics.includes('pink_eraser')) {
    c.erasedOnceThisCombat = true;
    c.energy += 1;
    drawIntoCombat(c, 1, relics, augments, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', '+1 能量 · 抽1', '#1F57A4');
  }

  const eraseBlk = c.playerStatuses.erase_block ?? 0;
  if (eraseBlk > 0) {
    applyPlayerBlockGain(c, eraseBlk, relics, augments, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', `+${eraseBlk} 格挡`, '#1F57A4');
    pushVfx(vfx, 'player', 'block');
  }

  for (const a of getActiveAugmentDefs(augments)) {
    const ex = a.effect.onExhaust;
    if (!ex) continue;
    if (ex.block) {
      applyPlayerBlockGain(c, ex.block, relics, augments, floats, vfx, sfx, counters);
      pushFloat(floats, 'player', `+${ex.block} 格挡`, '#1F57A4');
    }
    if (ex.energy) {
      c.energy += ex.energy;
      pushFloat(floats, 'player', `+${ex.energy} 能量`, '#B9770E');
    }
    if (ex.strength) {
      c.playerStatuses = addStatus(c.playerStatuses, 'strength', ex.strength);
      pushFloat(floats, 'player', `+${ex.strength} 力量`, '#C93333');
    }
    if (ex.heal) {
      const healed = Math.min(counters.maxHp - counters.playerHp, ex.heal);
      counters.playerHp += healed;
      if (healed > 0) pushFloat(floats, 'player', `+${healed} HP`, '#1E7D58');
    }
    if (ex.damageAll) {
      dealDamageAllEnemies(c, ex.damageAll, relics, augments, floats, vfx, sfx, counters);
    }
    if (ex.poisonAll) {
      applyPoisonAllEnemies(c, ex.poisonAll, augments, floats, vfx, sfx);
    }
    if (ex.draw) {
      drawIntoCombat(c, ex.draw, relics, augments, floats, vfx, sfx, counters);
    }
  }

  const eraseDraw = c.playerStatuses.erase_draw ?? 0;
  if (eraseDraw > 0) {
    drawIntoCombat(c, eraseDraw, relics, augments, floats, vfx, sfx, counters);
  }

  return c;
}

function applyDiscardTriggers(
  combat: CombatState,
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters: CombatCounters
) {
  for (const a of getActiveAugmentDefs(augments)) {
    const d = a.effect.onDiscard;
    if (!d) continue;
    if (d.block) {
      applyPlayerBlockGain(combat, d.block, relics, augments, floats, vfx, sfx, counters);
      pushFloat(floats, 'player', `+${d.block} 弃牌盾`, '#1F57A4');
      sfx.push('block');
    }
    if (d.energy) {
      combat.energy += d.energy;
      pushFloat(floats, 'player', `+${d.energy} 能量`, '#B9770E');
      sfx.push('buff');
    }
    if (d.damageRandom) {
      dealDamageRandomEnemy(combat, d.damageRandom, relics, augments, floats, vfx, sfx, counters);
    }
    if (d.poisonRandom) {
      applyPoisonRandomEnemy(combat, d.poisonRandom, augments, floats, vfx, sfx);
    }
    if (d.draw) {
      drawIntoCombat(combat, d.draw, relics, augments, floats, vfx, sfx, counters);
    }
  }
}

function applyBundleEffect(
  combat: CombatState,
  label: string,
  bundle: {
    energy?: number;
    draw?: number;
    block?: number;
    damageAll?: number;
    randomEnemyDmg?: number;
    poisonAll?: number;
    poisonRandom?: number;
    strength?: number;
    dexterity?: number;
    thorns?: number;
    heal?: number;
  },
  relics: string[],
  augments: string[],
  floats: FloatingText[],
  vfx: VfxEffect[],
  sfx: CombatUpdateResult['sfx'],
  counters: CombatCounters
) {
  if (bundle.energy) combat.energy += bundle.energy;
  if (bundle.block) {
    applyPlayerBlockGain(combat, bundle.block, relics, augments, floats, vfx, sfx, counters);
    pushVfx(vfx, 'player', 'block');
    sfx.push('block');
  }
  if (bundle.strength) combat.playerStatuses = addStatus(combat.playerStatuses, 'strength', bundle.strength);
  if (bundle.dexterity) combat.playerStatuses = addStatus(combat.playerStatuses, 'dexterity', bundle.dexterity);
  if (bundle.thorns) combat.playerStatuses = addStatus(combat.playerStatuses, 'thorns', bundle.thorns);
  if (bundle.heal) {
    const healed = Math.min(counters.maxHp - counters.playerHp, bundle.heal);
    counters.playerHp += healed;
    if (healed > 0) pushFloat(floats, 'player', `+${healed} HP`, '#1E7D58');
  }
  if (bundle.damageAll) {
    dealDamageAllEnemies(combat, bundle.damageAll, relics, augments, floats, vfx, sfx, counters);
  }
  if (bundle.randomEnemyDmg) {
    dealDamageRandomEnemy(combat, bundle.randomEnemyDmg, relics, augments, floats, vfx, sfx, counters);
  }
  if (bundle.poisonAll) {
    applyPoisonAllEnemies(combat, bundle.poisonAll, augments, floats, vfx, sfx);
  }
  if (bundle.poisonRandom) {
    applyPoisonRandomEnemy(combat, bundle.poisonRandom, augments, floats, vfx, sfx);
  }
  if (bundle.draw) {
    drawIntoCombat(combat, bundle.draw, relics, augments, floats, vfx, sfx, counters);
  }
  pushFloat(floats, 'player', `${label}!`, '#1F57A4');
  sfx.push('buff');
}

export function playCard(
  run: RunState,
  cardUid: string,
  targetEnemyUid?: string
): CombatUpdateResult | null {
  const prev = run.combat;
  if (!prev || prev.phase !== 'player' || prev.pendingChoice) return null;

  const cardIdx = prev.hand.findIndex((c) => c.uid === cardUid);
  if (cardIdx === -1) return null;

  const card = prev.hand[cardIdx];
  const def = CARD_DEFS[card.defId];
  const v = getCardValues(def, card.upgraded);
  const effCost = getCardEffectiveCost(card);
  const augs = run.augments ?? [];
  const active = getActiveAugmentDefs(augs);

  if (v.unplayable || effCost < 0 || effCost > prev.energy) return null;

  let resolvedTargetUid = targetEnemyUid;
  if (def.target === 'enemy') {
    const alive = prev.enemies.filter((e) => e.hp > 0);
    if (!resolvedTargetUid || !alive.some((e) => e.uid === resolvedTargetUid)) {
      if (alive.length === 1) {
        resolvedTargetUid = alive[0].uid;
      } else {
        return null;
      }
    }
  }

  const floats: FloatingText[] = [];
  const vfx: VfxEffect[] = [];
  const sfx: CombatUpdateResult['sfx'] = [];
  const counters: CombatCounters = {
    playerHp: run.hp,
    maxHp: run.maxHp,
    damageDealtDelta: 0,
    enemiesKilledDelta: 0,
  };

  // Evaluate all double-cast rules declaratively
  let doubleCastTriggered = false;
  let doubleCastLabel = '';
  let lastHandBonusBlock = 0;
  let paperCloneUsed = false;

  if (def.type !== 'status') {
    for (const a of active) {
      const pc = a.effect.onPlayCard;
      if (!pc) continue;
      if (pc.doubleCastFirstCard && prev.cardsPlayedThisTurn === 0) {
        doubleCastTriggered = true;
        doubleCastLabel = a.name;
      }
      if (pc.doubleCastLastHandCard && prev.hand.length === 1) {
        doubleCastTriggered = true;
        doubleCastLabel = a.name;
        lastHandBonusBlock += pc.doubleCastLastHandCard.bonusBlock ?? 0;
      }
      if (
        pc.doubleCastFirstRareOrPower &&
        !prev.firstRareOrPowerEchoed &&
        (def.type === 'power' || def.rarity === 'rare')
      ) {
        doubleCastTriggered = true;
        doubleCastLabel = a.name;
        paperCloneUsed = true;
      }
      if (pc.doubleCastFirstAttack && def.type === 'attack' && prev.attacksPlayedThisTurn === 0) {
        doubleCastTriggered = true;
        doubleCastLabel = a.name;
      }
      if (pc.doubleCastFirstSkill && def.type === 'skill' && prev.skillsPlayedThisTurn === 0) {
        doubleCastTriggered = true;
        doubleCastLabel = a.name;
      }
      if (
        pc.doubleCastEveryNthCard &&
        (prev.cardsPlayedThisTurn + 1) % pc.doubleCastEveryNthCard === 0
      ) {
        doubleCastTriggered = true;
        doubleCastLabel = a.name;
      }
    }
  }
  const castTimes = doubleCastTriggered ? 2 : 1;

  let combat: CombatState = {
    ...prev,
    energy: prev.energy - effCost,
    hand: prev.hand.filter((c) => c.uid !== cardUid),
    firstRareOrPowerEchoed: prev.firstRareOrPowerEchoed || paperCloneUsed,
    selectedCardUid: null,
    selectedPotionIndex: null,
    playerStatuses: { ...prev.playerStatuses },
    enemies: prev.enemies.map((e) => ({ ...e, statuses: { ...e.statuses }, animState: 'idle' })),
    drawPile: [...prev.drawPile],
    discardPile: [...prev.discardPile],
    exhaustPile: [...prev.exhaustPile],
    floatingTexts: [],
    vfxList: [],
    shake: false,
  };

  if (doubleCastTriggered && doubleCastLabel) {
    pushFloat(floats, 'player', `${doubleCastLabel} ×2!`, '#1F57A4');
  }
  if (lastHandBonusBlock > 0) {
    applyPlayerBlockGain(combat, lastHandBonusBlock, run.relics, augs, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', `孤注一掷 +${lastHandBonusBlock} 格挡!`, '#B9770E');
    pushVfx(vfx, 'player', 'block');
    sfx.push('block');
  }

  const extraPoison = getExtraPoisonBonus(augs);

  const runCardResolutionPass = (isRepeatPass: boolean) => {
    let passTargetUid = resolvedTargetUid;
    if (def.target === 'enemy') {
      const targetAlive = combat.enemies.some((e) => e.uid === passTargetUid && e.hp > 0);
      if (!targetAlive) {
        const nextAlive = combat.enemies.find((e) => e.hp > 0);
        passTargetUid = nextAlive?.uid;
      }
    }

    if (v.hpLoss && !isRepeatPass) {
      const prevHp = counters.playerHp;
      counters.playerHp = Math.max(1, counters.playerHp - v.hpLoss);
      const lost = prevHp - counters.playerHp;
      pushFloat(floats, 'player', `-${v.hpLoss} HP`, '#C93333');
      if (lost > 0) {
        applyPlayerHpLossTriggers(combat, lost, null, run.relics, augs, floats, vfx, sfx, counters);
      }
    }

    if (v.heal) {
      const healed = Math.min(counters.maxHp - counters.playerHp, v.heal);
      counters.playerHp += healed;
      if (healed > 0) {
        pushFloat(floats, 'player', `+${healed} HP`, '#1E7D58');
        sfx.push('heal');
      }
    }

    const totalBaseBlock =
      (v.block ?? 0) +
      (v.blockPerExhaust ? v.blockPerExhaust * combat.exhaustPile.length : 0) +
      (v.blockPerCardInHand ? v.blockPerCardInHand * combat.hand.length : 0);
    if (v.block !== undefined || v.blockPerExhaust !== undefined || v.blockPerCardInHand !== undefined) {
      const blk = calcBlockGain(totalBaseBlock, combat.playerStatuses, augs, def.type === 'skill');
      if (blk > 0) {
        applyPlayerBlockGain(combat, blk, run.relics, augs, floats, vfx, sfx, counters);
        combat.playerAnim = 'block';
        pushFloat(floats, 'player', `+${blk} 格挡`, '#1F57A4');
        pushVfx(vfx, 'player', 'block');
        sfx.push('block');
      }
    }

    if (v.blockPerEnemy) {
      const aliveCount = combat.enemies.filter((e) => e.hp > 0).length;
      if (aliveCount > 0) {
        const blk = calcBlockGain(v.blockPerEnemy * aliveCount, combat.playerStatuses, augs, def.type === 'skill');
        applyPlayerBlockGain(combat, blk, run.relics, augs, floats, vfx, sfx, counters);
        combat.playerAnim = 'block';
        pushFloat(floats, 'player', `+${blk} 格挡`, '#1F57A4');
        pushVfx(vfx, 'player', 'block');
        sfx.push('block');
      }
    }

    if (v.doubleBlock && combat.playerBlock > 0) {
      const bonus = combat.playerBlock;
      applyPlayerBlockGain(combat, bonus, run.relics, augs, floats, vfx, sfx, counters);
      combat.playerAnim = 'block';
      pushFloat(floats, 'player', `格挡 ×2 (+${bonus})`, '#1F57A4');
      pushVfx(vfx, 'player', 'block');
      sfx.push('block');
    }

    if (v.energy) {
      combat.energy += v.energy;
      pushFloat(floats, 'player', `+${v.energy} 能量`, '#B9770E');
      sfx.push('buff');
    }
    if (v.gainEnergyIfDiscarded && combat.discardedThisTurn) {
      combat.energy += v.gainEnergyIfDiscarded;
      pushFloat(floats, 'player', `+${v.gainEnergyIfDiscarded} 能量`, '#B9770E');
    }
    if (v.nextTurnEnergy) {
      combat.nextTurnEnergyBonus += v.nextTurnEnergy;
      pushFloat(floats, 'player', `下回合 +${v.nextTurnEnergy} 费`, '#B9770E');
    }
    if (v.nextTurnDraw) {
      combat.nextTurnExtraDraw = (combat.nextTurnExtraDraw ?? 0) + v.nextTurnDraw;
      pushFloat(floats, 'player', `下回合 +${v.nextTurnDraw} 牌`, '#1F57A4');
    }

    if (v.statusSelf) {
      combat.playerStatuses = mergeStatuses(combat.playerStatuses, v.statusSelf);
      pushVfx(vfx, 'player', 'buff');
      sfx.push('buff');
    }
    if (v.tempStrength) {
      combat.playerStatuses = addStatus(combat.playerStatuses, 'strength', v.tempStrength);
      combat.playerStatuses = addStatus(combat.playerStatuses, 'temp_strength', v.tempStrength);
      pushFloat(floats, 'player', `+${v.tempStrength} 瞬时力量`, '#C93333');
      pushVfx(vfx, 'player', 'buff');
      sfx.push('buff');
    }
    if (v.doubleStrength) {
      const cur = combat.playerStatuses.strength ?? 0;
      if (cur > 0) {
        combat.playerStatuses = addStatus(combat.playerStatuses, 'strength', cur);
        pushFloat(floats, 'player', '力量 ×2', '#C93333');
        sfx.push('buff');
      }
    }
    if (v.upgradeHand) {
      let upgradedCount = 0;
      combat.hand = combat.hand.map((hc) => {
        if (!hc.upgraded && CARD_DEFS[hc.defId].type !== 'status') {
          upgradedCount++;
          return { ...hc, upgraded: true };
        }
        return hc;
      });
      if (upgradedCount > 0) {
        pushFloat(floats, 'player', `精修手牌 ${upgradedCount} 张!`, '#1E7D58');
        sfx.push('buff');
      }
    }
    if (v.rewriteHand && !isRepeatPass) {
      const handCount = combat.hand.length;
      if (handCount > 0) {
        const oldHand = [...combat.hand];
        combat.hand = [];
        combat.discardedThisTurn = true;
        for (const hc of oldHand) {
          combat.discardPile.push({ ...hc, tempCostZero: false, tempCost: undefined });
          applyDiscardTriggers(combat, run.relics, augs, floats, vfx, sfx, counters);
        }
      }
      const drawn = drawIntoCombat(combat, handCount + 1, run.relics, augs, floats, vfx, sfx, counters);
      if (drawn > 0) {
        pushFloat(floats, 'player', `重稿抽 ${drawn} 牌`, '#1F57A4');
        sfx.push('card_draw');
      }
    }

    let fiendHits = 0;
    if (v.eraseAllHand && !isRepeatPass) {
      const toErase = [...combat.hand];
      combat.hand = [];
      fiendHits = toErase.length;
      for (const ec of toErase) {
        combat.exhaustPile.push({ ...ec, tempCostZero: false, tempCost: undefined });
        combat = applyExhaustTriggers(combat, run.relics, augs, floats, vfx, sfx, counters);
      }
    }

    const zeroBonus = def.type === 'attack' && effCost === 0 ? combat.playerStatuses.zero_bonus ?? 0 : 0;
    const sharpenerBonus =
      !isRepeatPass && def.type === 'attack' && !combat.firstAttackDoneThisCombat && run.relics.includes('sharpener')
        ? 7
        : 0;

    let firstAtkBonus = 0;
    if (!isRepeatPass && def.type === 'attack' && combat.attacksPlayedThisTurn === 0) {
      for (const a of active) {
        if (a.effect.onPlayCard?.firstAttackBonusDmg) {
          firstAtkBonus += a.effect.onPlayCard.firstAttackBonusDmg;
        }
      }
    }

    let computedBaseDmg: number | null = null;
    let hits = v.hits ?? 1;

    if (v.damageEqualsBlock) {
      computedBaseDmg = combat.playerBlock;
    } else if (v.detonatePoisonMult !== undefined) {
      const tEnemy = passTargetUid ? combat.enemies.find((e) => e.uid === passTargetUid) : undefined;
      computedBaseDmg = (tEnemy?.statuses.poison ?? 0) * v.detonatePoisonMult;
    } else if (v.damagePerCardInHand !== undefined) {
      computedBaseDmg = v.damagePerCardInHand * combat.hand.length;
    } else if (v.damagePerExhaust !== undefined) {
      computedBaseDmg = (v.damage ?? 0) + v.damagePerExhaust * combat.exhaustPile.length;
    } else if (v.damagePerAttackPlayed !== undefined) {
      computedBaseDmg = v.damagePerAttackPlayed * combat.attacksPlayedThisTurn;
    } else if (v.eraseAllHand && v.damagePerErased !== undefined) {
      computedBaseDmg = v.damagePerErased;
      hits = fiendHits;
    } else if (v.damage !== undefined) {
      computedBaseDmg = v.damage;
    }

    if (computedBaseDmg !== null) {
      if (v.bonusDmgIfHpLost && (combat.hpLostThisCombat ?? 0) > 0) {
        computedBaseDmg += v.bonusDmgIfHpLost;
      }
      if (v.bonusDmgIfDiscarded?.damage && combat.discardedThisTurn) {
        computedBaseDmg += v.bonusDmgIfDiscarded.damage;
      }
    }

    // Check bonusIfDebuffed before applying new debuffs on target
    let triggeredDebuffBonus = false;
    if (v.bonusIfDebuffed && passTargetUid) {
      const tEnemy = combat.enemies.find((e) => e.uid === passTargetUid && e.hp > 0);
      if (tEnemy && ((tEnemy.statuses.weak ?? 0) > 0 || (tEnemy.statuses.vulnerable ?? 0) > 0)) {
        triggeredDebuffBonus = true;
      }
    }

    if (computedBaseDmg !== null && hits > 0) {
      combat.playerAnim = 'attack';
      let heavyHit = false;
      let totalLifestealHpDmg = 0;

      const applyHitToIndex = (eIdx: number) => {
        const target = combat.enemies[eIdx];
        if (!target || target.hp <= 0) return;
        if (v.stripEnemyBlock && target.block > 0) {
          combat.enemies[eIdx] = { ...target, block: 0 };
          pushFloat(floats, target.uid, '破盾!', '#B9770E');
        }
        const liveTarget = combat.enemies[eIdx];
        const dmg = calcPlayerAttackDamage(
          computedBaseDmg!,
          combat.playerStatuses,
          liveTarget.statuses,
          augs,
          combat.turn,
          v.strengthMult ?? 1,
          zeroBonus + sharpenerBonus + firstAtkBonus,
          {
            effCost,
            relicCount: run.relics.length,
            gold: run.gold,
            exhaustCount: combat.exhaustPile.length,
            playerHp: counters.playerHp,
            playerMaxHp: counters.maxHp,
          }
        );
        if (dmg >= 14) heavyHit = true;
        const res = dealDamageToEnemy(liveTarget, dmg, floats, vfx);
        combat.enemies[eIdx] = res.enemy;
        counters.damageDealtDelta += res.hpDamage;

        if (res.hpDamage > 0) {
          totalLifestealHpDmg += res.hpDamage;

          const envenomAmt = combat.playerStatuses.envenom ?? 0;
          if (envenomAmt > 0 && combat.enemies[eIdx].hp > 0) {
            const pAmt = envenomAmt + extraPoison;
            if (applyDebuffToEnemy(combat.enemies[eIdx], 'poison', pAmt, floats, vfx)) {
              pushFloat(floats, liveTarget.uid, `+${pAmt} 淬毒`, '#1E7D58');
            }
          }

          for (const a of active) {
            const pc = a.effect.onPlayCard;
            if (!pc) continue;
            if (pc.hpDamageApplyPoison && combat.enemies[eIdx].hp > 0) {
              const pAmt = pc.hpDamageApplyPoison + extraPoison;
              if (applyDebuffToEnemy(combat.enemies[eIdx], 'poison', pAmt, floats, vfx)) {
                pushFloat(floats, liveTarget.uid, `+${pAmt} 浸染`, '#1E7D58');
              }
            }
            if (pc.hpDamageGainBlock) {
              applyPlayerBlockGain(combat, pc.hpDamageGainBlock, run.relics, augs, floats, vfx, sfx, counters);
            }
            if (
              pc.hpDamageHeal &&
              (combat.lifestealTriggersThisTurn ?? 0) < pc.hpDamageHeal.maxPerTurn
            ) {
              combat.lifestealTriggersThisTurn = (combat.lifestealTriggersThisTurn ?? 0) + 1;
              const healed = Math.min(counters.maxHp - counters.playerHp, pc.hpDamageHeal.amount);
              counters.playerHp += healed;
              if (healed > 0) pushFloat(floats, 'player', `+${healed} 吸血`, '#1E7D58');
            }
          }
        }

        const thorns = liveTarget.statuses.thorns ?? 0;
        if (thorns > 0) {
          let rem = thorns;
          if (combat.playerBlock > 0) {
            const abs = Math.min(combat.playerBlock, rem);
            combat.playerBlock -= abs;
            rem -= abs;
          }
          if (rem > 0) {
            counters.playerHp = Math.max(0, counters.playerHp - rem);
            pushFloat(floats, 'player', `-${rem} 荆棘`, '#C93333');
            applyPlayerHpLossTriggers(combat, rem, eIdx, run.relics, augs, floats, vfx, sfx, counters);
          }
        }

        if (res.killed) {
          if (v.maxHpOnKill) {
            combat.maxHpEarnedInCombat = (combat.maxHpEarnedInCombat ?? 0) + v.maxHpOnKill;
            counters.maxHp += v.maxHpOnKill;
            counters.playerHp += v.maxHpOnKill;
            pushFloat(floats, 'player', `斩杀 +${v.maxHpOnKill} 最大生命`, '#1E7D58');
            sfx.push('heal');
          }
          handleEnemyKilled(combat, res.enemy, run.relics, augs, floats, vfx, sfx, counters);
        }
      };

      if (def.target === 'enemy' && passTargetUid) {
        const eIdx = combat.enemies.findIndex((e) => e.uid === passTargetUid);
        for (let h = 0; h < hits; h++) {
          applyHitToIndex(eIdx);
        }
      } else if (def.target === 'all_enemies') {
        for (let h = 0; h < hits; h++) {
          for (let i = 0; i < combat.enemies.length; i++) {
            applyHitToIndex(i);
          }
        }
      }

      if (v.lifestealPct && totalLifestealHpDmg > 0) {
        const healAmt = Math.min(counters.maxHp - counters.playerHp, Math.max(1, Math.round(totalLifestealHpDmg * v.lifestealPct)));
        counters.playerHp += healAmt;
        if (healAmt > 0) {
          pushFloat(floats, 'player', `+${healAmt} 噬墨回血`, '#1E7D58');
          sfx.push('heal');
        }
      }

      if (heavyHit) {
        combat.shake = true;
        sfx.push('heavy_attack');
      } else {
        sfx.push('attack');
      }
    }

    if (triggeredDebuffBonus && v.bonusIfDebuffed) {
      if (v.bonusIfDebuffed.energy) {
        combat.energy += v.bonusIfDebuffed.energy;
        pushFloat(floats, 'player', `+${v.bonusIfDebuffed.energy} 能量`, '#B9770E');
      }
      if (v.bonusIfDebuffed.draw) {
        drawIntoCombat(combat, v.bonusIfDebuffed.draw, run.relics, augs, floats, vfx, sfx, counters);
        sfx.push('card_draw');
      }
    }

    if (v.bonusDmgIfDiscarded?.draw && combat.discardedThisTurn) {
      drawIntoCombat(combat, v.bonusDmgIfDiscarded.draw, run.relics, augs, floats, vfx, sfx, counters);
      sfx.push('card_draw');
    }

    if (v.statusTarget && passTargetUid) {
      const eIdx = combat.enemies.findIndex((e) => e.uid === passTargetUid);
      if (eIdx !== -1 && combat.enemies[eIdx].hp > 0) {
        const adjusted: StatusMap = { ...v.statusTarget };
        if (adjusted.poison) adjusted.poison += extraPoison;
        let appliedPoison = false;
        let appliedOther = false;
        for (const [k, amt] of Object.entries(adjusted) as [StatusType, number][]) {
          if (!amt) continue;
          if (k === 'poison' || k === 'weak' || k === 'vulnerable') {
            if (applyDebuffToEnemy(combat.enemies[eIdx], k, amt, floats, vfx)) {
              if (k === 'poison') {
                pushFloat(floats, passTargetUid, `+${amt} 晕染`, '#1E7D58');
                appliedPoison = true;
              } else {
                appliedOther = true;
              }
            }
          } else {
            combat.enemies[eIdx].statuses = addStatus(combat.enemies[eIdx].statuses, k, amt);
            appliedOther = true;
          }
        }
        if (appliedPoison) {
          sfx.push('poison');
        } else if (appliedOther) {
          pushFloat(floats, passTargetUid, '施加减益', '#B9770E');
          sfx.push('debuff');
        }
      }
    }

    if ((v.doublePoison || v.triplePoison) && passTargetUid) {
      const eIdx = combat.enemies.findIndex((e) => e.uid === passTargetUid);
      if (eIdx !== -1 && combat.enemies[eIdx].hp > 0) {
        const curP = combat.enemies[eIdx].statuses.poison ?? 0;
        if (curP > 0) {
          const mult = v.triplePoison ? 3 : 2;
          combat.enemies[eIdx].statuses = { ...combat.enemies[eIdx].statuses, poison: curP * mult };
          pushFloat(floats, passTargetUid, `晕染 ×${mult}!`, '#1E7D58');
          pushVfx(vfx, passTargetUid, 'poison');
          sfx.push('poison');
        }
      }
    }

    if (v.triggerPoisonNow && passTargetUid) {
      const eIdx = combat.enemies.findIndex((e) => e.uid === passTargetUid);
      if (eIdx !== -1 && combat.enemies[eIdx].hp > 0) {
        const curP = combat.enemies[eIdx].statuses.poison ?? 0;
        if (curP > 0) {
          const newHp = Math.max(0, combat.enemies[eIdx].hp - curP);
          const dealt = combat.enemies[eIdx].hp - newHp;
          combat.enemies[eIdx] = { ...combat.enemies[eIdx], hp: newHp };
          counters.damageDealtDelta += dealt;
          pushFloat(floats, passTargetUid, `-${dealt} 毒爆`, '#1E7D58');
          pushVfx(vfx, passTargetUid, 'poison');
          sfx.push('poison');
          if (newHp === 0) {
            handleEnemyKilled(combat, combat.enemies[eIdx], run.relics, augs, floats, vfx, sfx, counters);
          }
        }
      }
    }

    if (v.spreadPoison && passTargetUid) {
      const src = combat.enemies.find((e) => e.uid === passTargetUid);
      const curP = src?.statuses.poison ?? 0;
      if (curP > 0) {
        let spreadAny = false;
        for (let i = 0; i < combat.enemies.length; i++) {
          const e = combat.enemies[i];
          if (e.hp > 0 && e.uid !== passTargetUid) {
            if (applyDebuffToEnemy(e, 'poison', curP, floats, vfx)) {
              pushFloat(floats, e.uid, `+${curP} 蔓延`, '#1E7D58');
              spreadAny = true;
            }
          }
        }
        if (spreadAny) sfx.push('poison');
      }
    }

    if (v.statusAll) {
      const adjusted: StatusMap = { ...v.statusAll };
      if (adjusted.poison) adjusted.poison += extraPoison;
      let anyPoison = false;
      let anyOther = false;
      for (let i = 0; i < combat.enemies.length; i++) {
        if (combat.enemies[i].hp > 0) {
          let ePoison = false;
          let eOther = false;
          for (const [k, amt] of Object.entries(adjusted) as [StatusType, number][]) {
            if (!amt) continue;
            if (k === 'poison' || k === 'weak' || k === 'vulnerable') {
              if (applyDebuffToEnemy(combat.enemies[i], k, amt, floats, vfx)) {
                if (k === 'poison') {
                  pushFloat(floats, combat.enemies[i].uid, `+${amt} 晕染`, '#1E7D58');
                  ePoison = true;
                } else {
                  eOther = true;
                }
              }
            } else {
              combat.enemies[i].statuses = addStatus(combat.enemies[i].statuses, k, amt);
              eOther = true;
            }
          }
          if (ePoison) anyPoison = true;
          if (eOther) {
            if (!ePoison) pushFloat(floats, combat.enemies[i].uid, '群体减益', '#B9770E');
            anyOther = true;
          }
        }
      }
      if (anyPoison) sfx.push('poison');
      else if (anyOther) sfx.push('debuff');
    }

    if (v.randomPoisonHits) {
      const perHit = v.randomPoisonHits.amount + extraPoison;
      let applied = false;
      for (let t = 0; t < v.randomPoisonHits.times; t++) {
        const alive = combat.enemies.filter((e) => e.hp > 0);
        if (alive.length === 0) break;
        const pick = alive[Math.floor(Math.random() * alive.length)];
        if (applyDebuffToEnemy(pick, 'poison', perHit, floats, vfx)) {
          pushFloat(floats, pick.uid, `+${perHit} 晕染`, '#1E7D58');
          applied = true;
        }
      }
      if (applied) sfx.push('poison');
    }

    if (v.draw) {
      const drawnCount = drawIntoCombat(combat, v.draw, run.relics, augs, floats, vfx, sfx, counters);
      if (drawnCount > 0) sfx.push('card_draw');
    }

    if (v.addCardsToHand) {
      const maxHand = getMaxHandSize(augs);
      for (let i = 0; i < v.addCardsToHand.count; i++) {
        if (combat.hand.length < maxHand) {
          combat.hand.push(createCardInstance(v.addCardsToHand.defId, !!v.addCardsToHand.upgraded));
        } else {
          combat.discardPile.push(createCardInstance(v.addCardsToHand.defId, !!v.addCardsToHand.upgraded));
        }
      }
      sfx.push('card_draw');
    }

    if (v.reduceRandomHandCost) {
      makeRandomHandCardsZeroCost(combat.hand, v.reduceRandomHandCost, floats);
    }
  };

  for (let pass = 0; pass < castTimes; pass++) {
    if (combat.enemies.every((e) => e.hp <= 0) || counters.playerHp <= 0) break;
    runCardResolutionPass(pass > 0);
  }

  // Update counters
  combat.cardsPlayedThisTurn += 1;
  combat.cardsPlayedThisCombat += 1;

  if (def.type === 'attack') {
    combat.attacksPlayedThisTurn += 1;
    combat.firstAttackDoneThisCombat = true;
  } else if (def.type === 'skill') {
    combat.skillsPlayedThisTurn += 1;
    // Trigger enemy Enrage on skill played
    for (const e of combat.enemies) {
      const enrageAmt = e.statuses.enrage ?? 0;
      if (e.hp > 0 && enrageAmt > 0) {
        e.statuses = addStatus(e.statuses, 'strength', enrageAmt);
        pushFloat(floats, e.uid, `狂怒 +${enrageAmt} 力量`, '#C93333');
      }
    }
  }

  // Player power triggers on card play (After Image & Thousand Cuts)
  const afterImageAmt = combat.playerStatuses.after_image ?? 0;
  if (afterImageAmt > 0) {
    applyPlayerBlockGain(combat, afterImageAmt, run.relics, augs, floats, vfx, sfx, counters);
  }
  const thousandCutsAmt = combat.playerStatuses.thousand_cuts ?? 0;
  if (thousandCutsAmt > 0 && combat.enemies.some((e) => e.hp > 0)) {
    dealDamageAllEnemies(combat, thousandCutsAmt, run.relics, augs, floats, vfx, sfx, counters);
  }

  // Declarative post-play Augment triggers
  const wasFirstZero = effCost === 0 && !combat.zeroCostPlayedThisTurn;
  if (effCost === 0) combat.zeroCostPlayedThisTurn = true;

  for (const a of active) {
    const pc = a.effect.onPlayCard;
    if (!pc) continue;

    if (pc.everyNCardsTurn) {
      const hit = pc.everyNCardsTurn.repeat
        ? combat.cardsPlayedThisTurn % pc.everyNCardsTurn.n === 0
        : combat.cardsPlayedThisTurn === pc.everyNCardsTurn.n;
      if (hit) {
        applyBundleEffect(combat, a.name, pc.everyNCardsTurn, run.relics, augs, floats, vfx, sfx, counters);
      }
    }

    if (pc.everyNCardsCombat && combat.cardsPlayedThisCombat % pc.everyNCardsCombat.n === 0) {
      applyBundleEffect(combat, a.name, pc.everyNCardsCombat, run.relics, augs, floats, vfx, sfx, counters);
    }

    if (def.type === 'attack' && pc.everyNAttacksTurn) {
      const hit = pc.everyNAttacksTurn.repeat
        ? combat.attacksPlayedThisTurn % pc.everyNAttacksTurn.n === 0
        : combat.attacksPlayedThisTurn === pc.everyNAttacksTurn.n;
      if (hit) {
        applyBundleEffect(combat, a.name, pc.everyNAttacksTurn, run.relics, augs, floats, vfx, sfx, counters);
      }
    }

    if (def.type === 'skill' && pc.everyNSkillsTurn) {
      const hit = pc.everyNSkillsTurn.repeat
        ? combat.skillsPlayedThisTurn % pc.everyNSkillsTurn.n === 0
        : combat.skillsPlayedThisTurn === pc.everyNSkillsTurn.n;
      if (hit) {
        applyBundleEffect(combat, a.name, pc.everyNSkillsTurn, run.relics, augs, floats, vfx, sfx, counters);
      }
    }

    if (def.type === 'skill' && combat.skillsPlayedThisTurn === 1 && pc.firstSkillBonusBlock) {
      applyPlayerBlockGain(combat, pc.firstSkillBonusBlock, run.relics, augs, floats, vfx, sfx, counters);
      pushFloat(floats, 'player', `+${pc.firstSkillBonusBlock} 格挡`, '#1F57A4');
      sfx.push('block');
    }

    if (def.type === 'attack' && pc.onAttackPlayed) {
      if (pc.onAttackPlayed.block) {
        applyPlayerBlockGain(combat, pc.onAttackPlayed.block, run.relics, augs, floats, vfx, sfx, counters);
      }
      if (pc.onAttackPlayed.poisonRandom) {
        applyPoisonRandomEnemy(combat, pc.onAttackPlayed.poisonRandom, augs, floats, vfx, sfx);
      }
      if (pc.onAttackPlayed.heal) {
        counters.playerHp = Math.min(counters.maxHp, counters.playerHp + pc.onAttackPlayed.heal);
      }
    }

    if (def.type === 'skill' && pc.onSkillPlayed) {
      if (pc.onSkillPlayed.damageRandom) {
        dealDamageRandomEnemy(combat, pc.onSkillPlayed.damageRandom, run.relics, augs, floats, vfx, sfx, counters);
      }
      if (pc.onSkillPlayed.damageAll) {
        dealDamageAllEnemies(combat, pc.onSkillPlayed.damageAll, run.relics, augs, floats, vfx, sfx, counters);
      }
      if (pc.onSkillPlayed.poisonAll) {
        applyPoisonAllEnemies(combat, pc.onSkillPlayed.poisonAll, augs, floats, vfx, sfx);
      }
      if (pc.onSkillPlayed.block) {
        applyPlayerBlockGain(combat, pc.onSkillPlayed.block, run.relics, augs, floats, vfx, sfx, counters);
      }
    }

    if (def.type === 'power' && pc.onPowerPlayed) {
      applyBundleEffect(combat, a.name, pc.onPowerPlayed, run.relics, augs, floats, vfx, sfx, counters);
    }

    if (effCost === 0 && pc.onZeroCostPlayed) {
      if (!pc.onZeroCostPlayed.firstOnly || wasFirstZero) {
        if (pc.onZeroCostPlayed.block) {
          applyPlayerBlockGain(combat, pc.onZeroCostPlayed.block, run.relics, augs, floats, vfx, sfx, counters);
        }
        if (pc.onZeroCostPlayed.energy) combat.energy += pc.onZeroCostPlayed.energy;
        if (pc.onZeroCostPlayed.damageRandom) {
          dealDamageRandomEnemy(
            combat,
            pc.onZeroCostPlayed.damageRandom,
            run.relics,
            augs,
            floats,
            vfx,
            sfx,
            counters
          );
        }
        if (pc.onZeroCostPlayed.poisonRandom) {
          applyPoisonRandomEnemy(combat, pc.onZeroCostPlayed.poisonRandom, augs, floats, vfx, sfx);
        }
        if (pc.onZeroCostPlayed.draw) {
          drawIntoCombat(combat, pc.onZeroCostPlayed.draw, run.relics, augs, floats, vfx, sfx, counters);
        }
      }
    }

    if (effCost >= (pc.onHighCostPlayed?.minCost ?? 99) && pc.onHighCostPlayed) {
      applyBundleEffect(combat, a.name, pc.onHighCostPlayed, run.relics, augs, floats, vfx, sfx, counters);
    }

    if (
      pc.luckyChance &&
      (combat.luckyTriggersThisTurn ?? 0) < pc.luckyChance.maxPerTurn &&
      Math.random() < pc.luckyChance.chance
    ) {
      combat.luckyTriggersThisTurn = (combat.luckyTriggersThisTurn ?? 0) + 1;
      applyBundleEffect(combat, `${a.name} 幸运触发`, pc.luckyChance, run.relics, augs, floats, vfx, sfx, counters);
    }
  }

  // Relic post-play triggers
  if (def.type === 'attack' && run.relics.includes('stapler') && combat.attacksPlayedThisTurn % 3 === 0) {
    dealDamageAllEnemies(combat, 5, run.relics, augs, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', '订书机连击!', '#B9770E');
  }
  if (def.type === 'skill' && run.relics.includes('red_blue_pencil') && combat.skillsPlayedThisTurn % 3 === 0) {
    applyPlayerBlockGain(combat, 5, run.relics, augs, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', '+5 红蓝格挡', '#1F57A4');
    sfx.push('block');
  }
  if (run.relics.includes('draft_pad') && combat.cardsPlayedThisTurn % 4 === 0) {
    drawIntoCombat(combat, 1, run.relics, augs, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', '草稿本抽1', '#1F57A4');
  }

  // Route played card to exhaust / power / discard
  const playedClean: CardInstance = { ...card, tempCostZero: false, tempCost: undefined };
  const forceSkillExhaust =
    def.type === 'skill' &&
    !combat.firstSkillErasedThisTurn &&
    active.some((a) => a.effect.onPlayCard?.forceExhaustFirstSkill);
  const forceAttackExhaust =
    def.type === 'attack' &&
    !combat.firstAttackErasedThisTurn &&
    active.some((a) => a.effect.onPlayCard?.forceExhaustFirstAttack);

  if (forceSkillExhaust) combat.firstSkillErasedThisTurn = true;
  if (forceAttackExhaust) combat.firstAttackErasedThisTurn = true;

  if (def.type === 'power') {
    // Powers leave deck for combat
  } else if (v.exhaust || forceSkillExhaust || forceAttackExhaust) {
    combat.exhaustPile.push(playedClean);
    combat = applyExhaustTriggers(combat, run.relics, augs, floats, vfx, sfx, counters);
  } else {
    combat.discardPile.push(playedClean);
  }

  const allDead = combat.enemies.every((e) => e.hp <= 0);
  if (counters.playerHp <= 0) {
    combat.phase = 'defeat';
  } else if (allDead) {
    combat.phase = 'victory';
  } else {
    if (v.eraseCount && combat.hand.length > 0) {
      combat.pendingChoice = {
        mode: 'erase_hand',
        prompt: `选择 ${Math.min(v.eraseCount, combat.hand.length)} 张手牌进行擦除`,
        count: Math.min(v.eraseCount, combat.hand.length),
        sourceCard: card,
        targetEnemyUid: resolvedTargetUid,
      };
    } else if (v.discardCount && combat.hand.length > 0) {
      combat.pendingChoice = {
        mode: 'discard_hand',
        prompt: `选择 ${Math.min(v.discardCount, combat.hand.length)} 张手牌弃置`,
        count: Math.min(v.discardCount, combat.hand.length),
        sourceCard: card,
      };
    } else if (v.exhumeCount) {
      const candidates = combat.exhaustPile.filter((c) => c.uid !== card.uid);
      if (candidates.length > 0) {
        combat.pendingChoice = {
          mode: 'exhume',
          prompt: '从擦除堆选择 1 张卡牌放回手牌（本回合 0 费）',
          count: 1,
          sourceCard: card,
        };
      }
    }
  }

  combat.floatingTexts = floats;
  combat.vfxList = vfx;

  return {
    combat,
    playerHp: counters.playerHp,
    damageDealtDelta: counters.damageDealtDelta,
    enemiesKilledDelta: counters.enemiesKilledDelta,
    sfx,
  };
}

export function resolvePendingChoice(run: RunState, chosenCardUid: string): CombatUpdateResult | null {
  const prev = run.combat;
  if (!prev || !prev.pendingChoice) return null;

  const augs = run.augments ?? [];
  const floats: FloatingText[] = [];
  const vfx: VfxEffect[] = [];
  const sfx: CombatUpdateResult['sfx'] = [];
  const counters: CombatCounters = {
    playerHp: run.hp,
    maxHp: run.maxHp,
    damageDealtDelta: 0,
    enemiesKilledDelta: 0,
  };

  let combat: CombatState = {
    ...prev,
    hand: [...prev.hand],
    discardPile: [...prev.discardPile],
    exhaustPile: [...prev.exhaustPile],
    drawPile: [...prev.drawPile],
    enemies: prev.enemies.map((e) => ({ ...e })),
    floatingTexts: [],
    vfxList: [],
    shake: false,
  };

  const mode = prev.pendingChoice.mode;
  if (mode === 'erase_hand') {
    const idx = combat.hand.findIndex((c) => c.uid === chosenCardUid);
    if (idx === -1) return null;
    const [erased] = combat.hand.splice(idx, 1);
    combat.exhaustPile.push({ ...erased, tempCostZero: false, tempCost: undefined });
    pushVfx(vfx, 'player', 'erase');
    pushFloat(floats, 'player', `擦除「${CARD_DEFS[erased.defId].name}」`, '#5A6475');
    combat = applyExhaustTriggers(combat, run.relics, augs, floats, vfx, sfx, counters);
  } else if (mode === 'discard_hand') {
    const idx = combat.hand.findIndex((c) => c.uid === chosenCardUid);
    if (idx === -1) return null;
    const [disc] = combat.hand.splice(idx, 1);
    combat.discardPile.push({ ...disc, tempCostZero: false, tempCost: undefined });
    combat.discardedThisTurn = true;
    pushFloat(floats, 'player', `弃置「${CARD_DEFS[disc.defId].name}」`, '#5A6475');
    applyDiscardTriggers(combat, run.relics, augs, floats, vfx, sfx, counters);
    sfx.push('card_draw');
  } else if (mode === 'exhume') {
    const idx = combat.exhaustPile.findIndex((c) => c.uid === chosenCardUid);
    if (idx === -1) return null;
    const [recovered] = combat.exhaustPile.splice(idx, 1);
    const maxHand = getMaxHandSize(augs);
    if (combat.hand.length < maxHand) {
      combat.hand.push({ ...recovered, tempCostZero: true, tempCost: 0 });
    } else {
      combat.discardPile.push({ ...recovered, tempCostZero: false, tempCost: undefined });
    }
    pushFloat(floats, 'player', `回溯「${CARD_DEFS[recovered.defId].name}」`, '#1F57A4');
    sfx.push('buff');
  }

  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.phase = 'victory';
    combat.pendingChoice = null;
  } else {
    const remaining = prev.pendingChoice.count - 1;
    if (
      remaining > 0 &&
      ((mode !== 'exhume' && combat.hand.length > 0) || (mode === 'exhume' && combat.exhaustPile.length > 0))
    ) {
      combat.pendingChoice = { ...prev.pendingChoice, count: remaining };
    } else {
      combat.pendingChoice = null;
    }
  }

  combat.floatingTexts = floats;
  combat.vfxList = vfx;

  return {
    combat,
    playerHp: counters.playerHp,
    damageDealtDelta: counters.damageDealtDelta,
    enemiesKilledDelta: counters.enemiesKilledDelta,
    sfx,
  };
}

export function usePotion(
  run: RunState,
  slotIndex: number,
  targetEnemyUid?: string
): {
  combat: CombatState;
  playerHp: number;
  potions: (string | null)[];
  damageDealtDelta: number;
  enemiesKilledDelta: number;
  sfx: CombatUpdateResult['sfx'];
} | null {
  const prev = run.combat;
  const potionId = run.potions[slotIndex];
  const augs = run.augments ?? [];
  const active = getActiveAugmentDefs(augs);
  if (!prev || prev.phase !== 'player' || prev.pendingChoice || !potionId) return null;

  const floats: FloatingText[] = [];
  const vfx: VfxEffect[] = [];
  const sfx: CombatUpdateResult['sfx'] = ['potion'];
  const counters: CombatCounters = {
    playerHp: run.hp,
    maxHp: run.maxHp,
    damageDealtDelta: 0,
    enemiesKilledDelta: 0,
  };

  const potionMult = 1 + active.reduce((acc, a) => acc + (a.effect.extraPotionPower ?? 0), 0);
  const scalePot = (val: number) => Math.round(val * potionMult);

  const combat: CombatState = {
    ...prev,
    enemies: prev.enemies.map((e) => ({ ...e, statuses: { ...e.statuses }, animState: 'idle' })),
    playerStatuses: { ...prev.playerStatuses },
    drawPile: [...prev.drawPile],
    discardPile: [...prev.discardPile],
    hand: [...prev.hand],
    selectedCardUid: null,
    selectedPotionIndex: null,
    floatingTexts: [],
    vfxList: [],
    shake: false,
  };

  const resolveSingleEnemy = (): number => {
    const alive = combat.enemies.filter((e) => e.hp > 0);
    if (targetEnemyUid) {
      const idx = combat.enemies.findIndex((e) => e.uid === targetEnemyUid && e.hp > 0);
      if (idx !== -1) return idx;
    }
    if (alive.length === 1) {
      return combat.enemies.findIndex((e) => e.uid === alive[0].uid);
    }
    return -1;
  };

  switch (potionId) {
    case 'red_ink': {
      const idx = resolveSingleEnemy();
      if (idx === -1) return null;
      const res = dealDamageToEnemy(combat.enemies[idx], scalePot(20), floats, vfx);
      combat.enemies[idx] = res.enemy;
      counters.damageDealtDelta += res.hpDamage;
      if (res.killed) {
        handleEnemyKilled(combat, res.enemy, run.relics, augs, floats, vfx, sfx, counters);
      }
      combat.shake = true;
      sfx.push('heavy_attack');
      break;
    }
    case 'blue_ink': {
      const blk = scalePot(15);
      applyPlayerBlockGain(combat, blk, run.relics, augs, floats, vfx, sfx, counters);
      pushFloat(floats, 'player', `+${blk} 格挡`, '#1F57A4');
      pushVfx(vfx, 'player', 'block');
      sfx.push('block');
      break;
    }
    case 'green_ink': {
      const idx = resolveSingleEnemy();
      if (idx === -1) return null;
      const pAmt = scalePot(7) + getExtraPoisonBonus(augs);
      if (applyDebuffToEnemy(combat.enemies[idx], 'poison', pAmt, floats, vfx)) {
        pushFloat(floats, combat.enemies[idx].uid, `+${pAmt} 晕染`, '#1E7D58');
        sfx.push('poison');
      }
      break;
    }
    case 'bold_ink': {
      const str = scalePot(2);
      combat.playerStatuses = addStatus(combat.playerStatuses, 'strength', str);
      pushFloat(floats, 'player', `+${str} 力量`, '#C93333');
      pushVfx(vfx, 'player', 'buff');
      break;
    }
    case 'mint_water': {
      const healed = Math.min(run.maxHp - counters.playerHp, scalePot(14));
      counters.playerHp += healed;
      pushFloat(floats, 'player', `+${healed} HP`, '#1E7D58');
      sfx.push('heal');
      break;
    }
    case 'sketch_elixir': {
      const drawnCount = drawIntoCombat(combat, scalePot(3), run.relics, augs, floats, vfx, sfx, counters);
      pushFloat(floats, 'player', `抽 ${drawnCount} 张牌`, '#1F57A4');
      sfx.push('card_draw');
      break;
    }
    case 'energy_drop': {
      const en = scalePot(2);
      combat.energy += en;
      pushFloat(floats, 'player', `+${en} 能量`, '#B9770E');
      break;
    }
    case 'correction_fluid': {
      const stacks = scalePot(2);
      for (const e of combat.enemies) {
        if (e.hp > 0) {
          const wOk = applyDebuffToEnemy(e, 'weak', stacks, floats, vfx);
          const vOk = applyDebuffToEnemy(e, 'vulnerable', stacks, floats, vfx);
          if (wOk || vOk) {
            pushFloat(floats, e.uid, `虚弱 & 易伤 ${stacks}`, '#5A6475');
          }
        }
      }
      sfx.push('debuff');
      break;
    }
  }

  // Augment onPotionUse hooks
  for (const a of active) {
    const pu = a.effect.onPotionUse;
    if (!pu) continue;
    applyBundleEffect(combat, a.name, pu, run.relics, augs, floats, vfx, sfx, counters);
  }

  const nextPotions = [...run.potions];
  nextPotions[slotIndex] = null;

  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.phase = 'victory';
  }

  combat.floatingTexts = floats;
  combat.vfxList = vfx;

  return {
    combat,
    playerHp: counters.playerHp,
    potions: nextPotions,
    damageDealtDelta: counters.damageDealtDelta,
    enemiesKilledDelta: counters.enemiesKilledDelta,
    sfx,
  };
}

export function prepareEnemyPhase(
  combat: CombatState,
  playerHp: number,
  maxHp: number,
  relics: string[],
  augments: string[]
): { combat: CombatState; playerHp: number; damageDealtDelta: number; enemiesKilledDelta: number } {
  const active = getActiveAugmentDefs(augments);
  const floats: FloatingText[] = [];
  const vfx: VfxEffect[] = [];
  const sfx: CombatUpdateResult['sfx'] = [];
  const counters: CombatCounters = { playerHp, maxHp, damageDealtDelta: 0, enemiesKilledDelta: 0 };

  const remainingHandCount = combat.hand.length;
  const unspentEnergy = combat.energy;

  let exhaustRandomCount = 0;
  let noAttackHpLoss = 0;
  let unspentEnergyBlock = 0;
  let unspentEnergyDamageAll = 0;
  let unspentEnergyDrawNext = false;
  let blockIfNoBlock = 0;
  let damageAllPerHandCard = 0;
  let blockPerCardsPlayed = 0;
  let healIfNoDamageTaken = 0;
  let discardBonusDamageAll = 0;

  for (const a of active) {
    const te = a.effect.onTurnEnd;
    if (!te) continue;
    if (te.exhaustRandomHand) exhaustRandomCount += te.exhaustRandomHand;
    if (te.noAttackHpLoss) noAttackHpLoss += te.noAttackHpLoss;
    if (te.unspentEnergyBlock) unspentEnergyBlock += te.unspentEnergyBlock;
    if (te.unspentEnergyDamageAll) unspentEnergyDamageAll += te.unspentEnergyDamageAll;
    if (te.unspentEnergyDrawNext) unspentEnergyDrawNext = true;
    if (te.blockIfNoBlock) blockIfNoBlock += te.blockIfNoBlock;
    if (te.damageAllPerHandCard) damageAllPerHandCard += te.damageAllPerHandCard;
    if (te.blockPerCardsPlayed) blockPerCardsPlayed += te.blockPerCardsPlayed;
    if (te.healIfNoDamageTaken) healIfNoDamageTaken += te.healIfNoDamageTaken;
    if (te.discardBonusDamageAll) discardBonusDamageAll += te.discardBonusDamageAll;
  }

  const nextDiscard = [...combat.discardPile];
  const nextExhaust = [...combat.exhaustPile];
  const exhaustedThisEnd: CardInstance[] = [];

  const nonEtherealIndices = combat.hand
    .map((c, idx) => (!getCardValues(CARD_DEFS[c.defId], c.upgraded).ethereal ? idx : -1))
    .filter((i) => i !== -1);
  const exhaustPickSet = new Set(shuffle(nonEtherealIndices).slice(0, exhaustRandomCount));

  combat.hand.forEach((c, idx) => {
    const v = getCardValues(CARD_DEFS[c.defId], c.upgraded);
    const clean = { ...c, tempCostZero: false, tempCost: undefined };
    if (v.ethereal || exhaustPickSet.has(idx)) {
      nextExhaust.push(clean);
      exhaustedThisEnd.push(clean);
    } else {
      nextDiscard.push(clean);
    }
  });

  if (noAttackHpLoss > 0 && combat.attacksPlayedThisTurn === 0) {
    counters.playerHp = Math.max(1, counters.playerHp - noAttackHpLoss);
    pushFloat(floats, 'player', `-${noAttackHpLoss} 未攻惩罚`, '#C93333');
  }

  // Expire temporary strength gained this turn
  let endStatuses = { ...combat.playerStatuses };
  const tempStr = endStatuses.temp_strength ?? 0;
  if (tempStr > 0) {
    endStatuses = addStatus(endStatuses, 'strength', -tempStr);
    delete endStatuses.temp_strength;
  }

  let nextCombat: CombatState = {
    ...combat,
    phase: 'enemy',
    hand: [],
    discardPile: nextDiscard,
    exhaustPile: nextExhaust,
    playerBlock: combat.playerBlock,
    playerStatuses: endStatuses,
    nextTurnExtraDraw:
      (combat.nextTurnExtraDraw ?? 0) + (unspentEnergyDrawNext && unspentEnergy > 0 ? 2 : 0),
    selectedCardUid: null,
    selectedPotionIndex: null,
    pendingChoice: null,
    playerAnim: 'idle',
    floatingTexts: floats,
    vfxList: vfx,
    shake: false,
  };

  if (blockIfNoBlock > 0 && nextCombat.playerBlock === 0) {
    applyPlayerBlockGain(nextCombat, blockIfNoBlock, relics, augments, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', `+${blockIfNoBlock} 静默护盾`, '#1F57A4');
  }

  if (unspentEnergy > 0 && unspentEnergyBlock > 0) {
    const blk = unspentEnergy * unspentEnergyBlock;
    applyPlayerBlockGain(nextCombat, blk, relics, augments, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', `+${blk} 余能格挡`, '#1F57A4');
  }

  if (blockPerCardsPlayed > 0 && combat.cardsPlayedThisTurn > 0) {
    const blk = combat.cardsPlayedThisTurn * blockPerCardsPlayed;
    applyPlayerBlockGain(nextCombat, blk, relics, augments, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', `+${blk} 叠页盾`, '#1F57A4');
  }

  const metBlock = combat.playerStatuses.metallicize ?? 0;
  if (metBlock > 0) {
    applyPlayerBlockGain(nextCombat, metBlock, relics, augments, floats, vfx, sfx, counters);
    pushFloat(floats, 'player', `+${metBlock} 护墨`, '#1F57A4');
  }

  if (unspentEnergy > 0 && unspentEnergyDamageAll > 0) {
    dealDamageAllEnemies(
      nextCombat,
      unspentEnergy * unspentEnergyDamageAll,
      relics,
      augments,
      floats,
      vfx,
      sfx,
      counters
    );
  }

  if (remainingHandCount > 0 && damageAllPerHandCard > 0) {
    dealDamageAllEnemies(
      nextCombat,
      remainingHandCount * damageAllPerHandCard,
      relics,
      augments,
      floats,
      vfx,
      sfx,
      counters
    );
  }

  if (discardBonusDamageAll > 0 && combat.discardedThisTurn) {
    dealDamageAllEnemies(nextCombat, discardBonusDamageAll, relics, augments, floats, vfx, sfx, counters);
  }

  if (healIfNoDamageTaken > 0 && (combat.hpLostThisTurn ?? 0) === 0) {
    const healed = Math.min(counters.maxHp - counters.playerHp, healIfNoDamageTaken);
    counters.playerHp += healed;
    if (healed > 0) pushFloat(floats, 'player', `+${healed} 护眼回复`, '#1E7D58');
  }

  if (exhaustedThisEnd.length > 0) {
    if (exhaustPickSet.size > 0) {
      pushFloat(floats, 'player', `回合末擦除 ${exhaustPickSet.size} 张`, '#5A6475');
    }
    for (let i = 0; i < exhaustedThisEnd.length; i++) {
      nextCombat = applyExhaustTriggers(nextCombat, relics, augments, floats, vfx, sfx, counters);
    }
  }

  if (nextCombat.enemies.every((e) => e.hp <= 0)) {
    nextCombat.phase = 'victory';
  }

  nextCombat.floatingTexts = floats;
  nextCombat.vfxList = vfx;

  return {
    combat: nextCombat,
    playerHp: counters.playerHp,
    damageDealtDelta: counters.damageDealtDelta,
    enemiesKilledDelta: counters.enemiesKilledDelta,
  };
}

export function executeEnemyAction(
  combat: CombatState,
  enemyIndex: number,
  playerHp: number,
  maxHp: number,
  relics: string[],
  augments: string[],
  ascension = 0
): CombatUpdateResult {
  const active = getActiveAugmentDefs(augments);
  const poisonNoDecay = active.some((a) => a.effect.poisonNoDecay);

  const floats: FloatingText[] = [];
  const vfx: VfxEffect[] = [];
  const sfx: CombatUpdateResult['sfx'] = [];
  const counters: CombatCounters = {
    playerHp,
    maxHp,
    damageDealtDelta: 0,
    enemiesKilledDelta: 0,
  };

  const nextCombat: CombatState = {
    ...combat,
    enemies: combat.enemies.map((e) => ({ ...e, statuses: { ...e.statuses }, animState: 'idle' })),
    playerStatuses: { ...combat.playerStatuses },
    discardPile: [...combat.discardPile],
    playerAnim: 'idle',
    floatingTexts: [],
    vfxList: [],
    shake: false,
  };

  const enemy = nextCombat.enemies[enemyIndex];
  if (!enemy || enemy.hp <= 0) {
    return { combat: nextCombat, playerHp: counters.playerHp, damageDealtDelta: 0, enemiesKilledDelta: 0, sfx };
  }

  enemy.block = 0;

  // Tick poison before enemy acts
  const poison = enemy.statuses.poison ?? 0;
  if (poison > 0) {
    const newHp = Math.max(0, enemy.hp - poison);
    counters.damageDealtDelta += enemy.hp - newHp;
    enemy.hp = newHp;
    if (!poisonNoDecay) {
      enemy.statuses = addStatus(enemy.statuses, 'poison', -1);
    }
    pushFloat(floats, enemy.uid, `-${poison} 晕染`, '#1E7D58');
    pushVfx(vfx, enemy.uid, 'poison');
    sfx.push('poison');
    if (enemy.hp <= 0) {
      handleEnemyKilled(nextCombat, enemy, relics, augments, floats, vfx, sfx, counters);
      if (nextCombat.enemies.every((e) => e.hp <= 0)) {
        nextCombat.phase = 'victory';
      }
      nextCombat.floatingTexts = floats;
      nextCombat.vfxList = vfx;
      return {
        combat: nextCombat,
        playerHp: counters.playerHp,
        damageDealtDelta: counters.damageDealtDelta,
        enemiesKilledDelta: counters.enemiesKilledDelta,
        sfx,
      };
    }
  }

  const intent = enemy.intent;

  if (intent.block) {
    enemy.block += intent.block;
    pushFloat(floats, enemy.uid, `+${intent.block} 格挡`, '#1F57A4');
    pushVfx(vfx, enemy.uid, 'block');
    sfx.push('block');
  }

  if (intent.statusSelf) {
    enemy.statuses = mergeStatuses(enemy.statuses, intent.statusSelf);
    pushFloat(floats, enemy.uid, intent.label, '#B9770E');
    pushVfx(vfx, enemy.uid, 'buff');
    sfx.push('buff');
  }

  if (intent.healSelf) {
    const healed = Math.min(enemy.maxHp - enemy.hp, intent.healSelf);
    enemy.hp += healed;
    if (healed > 0) {
      pushFloat(floats, enemy.uid, `+${healed} 回复`, '#1E7D58');
      sfx.push('heal');
    }
  }

  if (intent.buffAllies) {
    for (const ally of nextCombat.enemies) {
      if (ally.hp > 0) {
        ally.statuses = mergeStatuses(ally.statuses, intent.buffAllies);
        pushFloat(floats, ally.uid, '群体强化', '#B9770E');
        pushVfx(vfx, ally.uid, 'buff');
      }
    }
    sfx.push('buff');
  }

  if (intent.damage !== undefined) {
    const hits = intent.hits ?? 1;
    enemy.animState = 'attack';
    let totalHpLoss = 0;

    for (let h = 0; h < hits; h++) {
      const dmg = calcEnemyAttackDamage(
        intent.damage,
        enemy.statuses,
        nextCombat.playerStatuses,
        augments,
        ascension,
        enemy.tier
      );
      let rem = dmg;
      if (nextCombat.playerBlock > 0) {
        const absorbed = Math.min(nextCombat.playerBlock, rem);
        nextCombat.playerBlock -= absorbed;
        rem -= absorbed;
      }
      if (rem > 0) {
        counters.playerHp = Math.max(0, counters.playerHp - rem);
        totalHpLoss += rem;
        pushFloat(floats, 'player', `-${rem}`, '#C93333');
        pushVfx(vfx, 'player', 'slash');
        applyPlayerHpLossTriggers(nextCombat, rem, enemyIndex, relics, augments, floats, vfx, sfx, counters);
      } else {
        pushFloat(floats, 'player', '格挡!', '#1F57A4');
        pushVfx(vfx, 'player', 'block');
      }

      const pThorns = nextCombat.playerStatuses.thorns ?? 0;
      if (pThorns > 0 && nextCombat.enemies[enemyIndex].hp > 0) {
        const res = dealDamageToEnemy(nextCombat.enemies[enemyIndex], pThorns, floats, vfx);
        nextCombat.enemies[enemyIndex] = res.enemy;
        counters.damageDealtDelta += res.hpDamage;
        if (res.killed) {
          handleEnemyKilled(nextCombat, res.enemy, relics, augments, floats, vfx, sfx, counters);
        }
      }
    }

    if (totalHpLoss > 0) {
      nextCombat.playerAnim = 'hit';
      nextCombat.shake = totalHpLoss >= 10;
      sfx.push(totalHpLoss >= 12 ? 'heavy_attack' : 'attack');
    } else {
      sfx.push('block');
    }
  }

  if (intent.statusPlayer) {
    nextCombat.playerStatuses = mergeStatuses(nextCombat.playerStatuses, intent.statusPlayer);
    pushFloat(floats, 'player', '遭受减益', '#B9770E');
    sfx.push('debuff');
  }

  if (intent.addStatusCard) {
    for (let i = 0; i < intent.addStatusCard.count; i++) {
      nextCombat.discardPile.push(createCardInstance(intent.addStatusCard.defId, false));
    }
    pushFloat(floats, 'player', `塞入「${CARD_DEFS[intent.addStatusCard.defId].name}」`, '#5A6475');
    sfx.push('debuff');
  }

  const curE = nextCombat.enemies[enemyIndex];
  if (curE.hp > 0) {
    const eMet = curE.statuses.metallicize ?? 0;
    if (eMet > 0) curE.block += eMet;
    const ePlated = curE.statuses.plated_armor ?? 0;
    if (ePlated > 0) {
      curE.block += ePlated;
      pushFloat(floats, curE.uid, `+${ePlated} 叠甲`, '#1F57A4');
    }
    const eRitual = curE.statuses.ritual ?? 0;
    if (eRitual > 0) {
      curE.statuses = addStatus(curE.statuses, 'strength', eRitual);
      pushFloat(floats, curE.uid, `蓄势 +${eRitual} 力量`, '#C93333');
    }
  }

  if (curE.statuses.vulnerable) curE.statuses = addStatus(curE.statuses, 'vulnerable', -1);
  if (curE.statuses.weak) curE.statuses = addStatus(curE.statuses, 'weak', -1);

  if (curE.hp > 0) {
    curE.stepIndex += 1;
    const def = ENEMY_DEFS[curE.defId];
    curE.intent = def.getIntent(nextCombat.turn + 1, curE.hp / curE.maxHp, curE.stepIndex);
  }

  if (counters.playerHp <= 0) {
    nextCombat.phase = 'defeat';
  } else if (nextCombat.enemies.every((e) => e.hp <= 0)) {
    nextCombat.phase = 'victory';
  }

  nextCombat.floatingTexts = floats;
  nextCombat.vfxList = vfx;

  return {
    combat: nextCombat,
    playerHp: counters.playerHp,
    damageDealtDelta: counters.damageDealtDelta,
    enemiesKilledDelta: counters.enemiesKilledDelta,
    sfx,
  };
}

export function startNextPlayerTurn(
  combat: CombatState,
  playerHp: number,
  augments: string[],
  maxHp = 100,
  relics: string[] = []
): { combat: CombatState; playerHp: number } {
  const active = getActiveAugmentDefs(augments);
  let nextStatuses = { ...combat.playerStatuses };
  if (nextStatuses.vulnerable) nextStatuses = addStatus(nextStatuses, 'vulnerable', -1);
  if (nextStatuses.weak) nextStatuses = addStatus(nextStatuses, 'weak', -1);

  const nextTurn = combat.turn + 1;
  const floats: FloatingText[] = [];
  const vfx: VfxEffect[] = [];
  const sfx: CombatUpdateResult['sfx'] = [];
  const counters: CombatCounters = {
    playerHp,
    maxHp,
    damageDealtDelta: 0,
    enemiesKilledDelta: 0,
  };

  let retainEnergy = false;
  let keepBlockCap = 0;
  let turnBonusEnergy = 0;
  let turnBonusDraw = combat.nextTurnExtraDraw ?? 0;
  let turnBonusBlock = 0;
  let turnDamageAll = 0;
  let turnPoisonAll = 0;
  let randomEnemyBlock = 0;
  let randomZeroCount = 0;
  const handAddQueue: { defId: string; upgraded?: boolean; tempCostZero?: boolean }[] = [];

  const nextEnemies = combat.enemies.map((e) => ({ ...e, animState: 'idle' as const }));

  for (const a of active) {
    const ts = a.effect.onTurnStart;
    if (!ts) continue;

    if (ts.retainsUnspentEnergy) retainEnergy = true;
    if (ts.keepBlockCap) keepBlockCap = Math.max(keepBlockCap, ts.keepBlockCap);
    if (ts.energy) turnBonusEnergy += ts.energy;
    if (ts.block) turnBonusBlock += ts.block;
    if (ts.playerStatuses) nextStatuses = mergeStatuses(nextStatuses, ts.playerStatuses);
    if (ts.damageAllEnemies) turnDamageAll += ts.damageAllEnemies;
    if (ts.poisonAllEnemies) turnPoisonAll += ts.poisonAllEnemies;
    if (ts.randomEnemyBlock) randomEnemyBlock += ts.randomEnemyBlock;
    if (ts.randomHandCardZeroCost) randomZeroCount += ts.randomHandCardZeroCost;
    if (ts.addHandCard) handAddQueue.push(ts.addHandCard);

    if (ts.hpLoss) {
      const before = counters.playerHp;
      counters.playerHp = Math.max(1, counters.playerHp - ts.hpLoss);
      if (before > counters.playerHp) {
        pushFloat(floats, 'player', `-${before - counters.playerHp} ${a.name}`, '#C93333');
      }
    }
    if (ts.heal) {
      const healed = Math.min(counters.maxHp - counters.playerHp, ts.heal);
      counters.playerHp += healed;
      if (healed > 0) pushFloat(floats, 'player', `+${healed} HP`, '#1E7D58');
    }

    if (ts.enemyStrengthFromTurn && nextTurn >= ts.enemyStrengthFromTurn.fromTurn) {
      for (const e of nextEnemies) {
        if (e.hp > 0) {
          e.statuses = addStatus(e.statuses, 'strength', ts.enemyStrengthFromTurn.amount);
          pushFloat(floats, e.uid, `+${ts.enemyStrengthFromTurn.amount} 力量`, '#C93333');
        }
      }
    }

    const applyCycleBonus = (b?: {
      energy?: number;
      draw?: number;
      block?: number;
      damageAll?: number;
      strength?: number;
    }) => {
      if (!b) return;
      if (b.energy) turnBonusEnergy += b.energy;
      if (b.draw) turnBonusDraw += b.draw;
      if (b.block) turnBonusBlock += b.block;
      if (b.damageAll) turnDamageAll += b.damageAll;
      if (b.strength) nextStatuses = addStatus(nextStatuses, 'strength', b.strength);
      pushFloat(floats, 'player', `${a.name} 触发!`, '#1F57A4');
    };

    if (ts.evenTurnBonus && nextTurn % 2 === 0) applyCycleBonus(ts.evenTurnBonus);
    if (ts.oddTurnBonus && nextTurn % 2 === 1) applyCycleBonus(ts.oddTurnBonus);
    if (ts.everyNTurns && nextTurn % ts.everyNTurns.n === 0) applyCycleBonus(ts.everyNTurns);
  }

  if (randomEnemyBlock > 0) {
    const alive = nextEnemies.filter((e) => e.hp > 0);
    if (alive.length > 0) {
      const pick = alive[Math.floor(Math.random() * alive.length)];
      pick.block += randomEnemyBlock;
      pushFloat(floats, pick.uid, `+${randomEnemyBlock} 格挡`, '#1F57A4');
    }
  }

  const retainAllBlock = (nextStatuses.retain_block ?? 0) > 0;
  const carriedBlock = retainAllBlock
    ? combat.playerBlock
    : keepBlockCap > 0
    ? Math.min(combat.playerBlock, keepBlockCap)
    : 0;
  const carriedEnergy = retainEnergy ? combat.energy : 0;

  const nextCombat: CombatState = {
    ...combat,
    turn: nextTurn,
    phase: 'player',
    energy: carriedEnergy + combat.maxEnergy + combat.nextTurnEnergyBonus + turnBonusEnergy,
    nextTurnEnergyBonus: 0,
    nextTurnExtraDraw: 0,
    playerBlock: carriedBlock,
    playerStatuses: nextStatuses,
    playerAnim: 'idle',
    drawPile: [...combat.drawPile],
    discardPile: [...combat.discardPile],
    hand: [],
    attacksPlayedThisTurn: 0,
    skillsPlayedThisTurn: 0,
    cardsPlayedThisTurn: 0,
    zeroCostPlayedThisTurn: false,
    discardedThisTurn: false,
    firstSkillErasedThisTurn: false,
    firstAttackErasedThisTurn: false,
    zeroGravityUsedThisTurn: false,
    firstAttackDiscountUsed: false,
    firstSkillDiscountUsed: false,
    luckyTriggersThisTurn: 0,
    lifestealTriggersThisTurn: 0,
    blockCounterTriggersThisTurn: 0,
    hpLostThisTurn: 0,
    enemies: nextEnemies,
    floatingTexts: floats,
    vfxList: vfx,
    shake: false,
  };

  // Trigger onPlayerHpLoss if turn-start hpLoss occurred
  const turnStartLoss = playerHp - counters.playerHp;
  if (turnStartLoss > 0) {
    applyPlayerHpLossTriggers(nextCombat, turnStartLoss, null, relics, augments, floats, vfx, sfx, counters);
  }

  // Player power turn-start triggers: ritual, noxious_fumes, crumb_gen
  const pRitual = nextCombat.playerStatuses.ritual ?? 0;
  if (pRitual > 0) {
    nextCombat.playerStatuses = addStatus(nextCombat.playerStatuses, 'strength', pRitual);
    pushFloat(floats, 'player', `魔笔 +${pRitual} 力量`, '#C93333');
  }
  const pFumes = nextCombat.playerStatuses.noxious_fumes ?? 0;
  if (pFumes > 0) {
    turnPoisonAll += pFumes;
  }
  const pCrumbs = nextCombat.playerStatuses.crumb_gen ?? 0;
  for (let i = 0; i < pCrumbs; i++) {
    handAddQueue.push({ defId: 'sp_crumb' });
  }

  if (turnBonusBlock > 0) {
    applyPlayerBlockGain(nextCombat, turnBonusBlock, relics, augments, floats, vfx, sfx, counters);
  }
  if (turnDamageAll > 0) {
    dealDamageAllEnemies(nextCombat, turnDamageAll, relics, augments, floats, vfx, sfx, counters);
  }
  if (turnPoisonAll > 0) {
    applyPoisonAllEnemies(nextCombat, turnPoisonAll, augments, floats, vfx, sfx);
  }

  drawIntoCombat(
    nextCombat,
    getBaseDrawCount(augments) + turnBonusDraw,
    relics,
    augments,
    floats,
    vfx,
    sfx,
    counters
  );

  const maxHand = getMaxHandSize(augments);
  for (const hc of handAddQueue) {
    const inst = createCardInstance(hc.defId, !!hc.upgraded);
    if (hc.tempCostZero) {
      inst.tempCost = 0;
      inst.tempCostZero = true;
    }
    if (nextCombat.hand.length < maxHand) nextCombat.hand.push(inst);
    else nextCombat.discardPile.push(inst);
  }

  if (randomZeroCount > 0) {
    makeRandomHandCardsZeroCost(nextCombat.hand, randomZeroCount, floats);
  }

  if (nextCombat.enemies.every((e) => e.hp <= 0)) {
    nextCombat.phase = 'victory';
  }

  nextCombat.floatingTexts = floats;
  nextCombat.vfxList = vfx;

  return {
    playerHp: counters.playerHp,
    combat: nextCombat,
  };
}

export function rollCardChoices(
  heroId: HeroClassId,
  count = 3,
  guaranteedRare = false,
  forceUpgraded = false
): CardInstance[] {
  const pool = getRewardPoolForHero(heroId);
  const commons = pool.filter((c) => c.rarity === 'common');
  const uncommons = pool.filter((c) => c.rarity === 'uncommon');
  const rares = pool.filter((c) => c.rarity === 'rare');

  const pickedIds = new Set<string>();
  const result: CardInstance[] = [];

  for (let i = 0; i < count; i++) {
    let bucket = commons;
    if (guaranteedRare && i === 0) {
      bucket = rares;
    } else {
      const r = Math.random();
      if (r < 0.16 && rares.length > 0) bucket = rares;
      else if (r < 0.52 && uncommons.length > 0) bucket = uncommons;
    }
    const candidates = bucket.filter((c) => !pickedIds.has(c.id));
    const fallback = pool.filter((c) => !pickedIds.has(c.id));
    const list = candidates.length > 0 ? candidates : fallback;
    if (list.length === 0) break;
    const chosen = list[Math.floor(Math.random() * list.length)];
    pickedIds.add(chosen.id);
    result.push(createCardInstance(chosen.id, forceUpgraded || Math.random() < 0.12));
  }
  return result;
}

export function generateCombatReward(
  run: RunState,
  encounterType: 'combat' | 'elite' | 'boss',
  bountyBonusGold = 0
): RewardState {
  const active = getActiveAugmentDefs(run.augments);
  const ascMods = getAscensionModifiers(run.ascension ?? 0);
  const actGoldMult = 1 + ((run.act ?? 1) - 1) * 0.25;
  let baseGold = encounterType === 'boss' ? 95 : encounterType === 'elite' ? 42 : 22;
  baseGold = Math.round((baseGold + Math.floor(Math.random() * 12)) * actGoldMult * ascMods.combatGoldMult);
  if (run.relics.includes('gold_bookmark')) {
    baseGold = Math.round(baseGold * 1.25);
  }

  let flatPostGold = 0;
  let potionDisabled = false;
  let draftDelta = 0;
  let forceUpgraded = false;

  for (const a of active) {
    const e = a.effect;
    if (e.combatGoldMult) baseGold = Math.round(baseGold * e.combatGoldMult);
    if (e.normalCombatGoldMult && encounterType === 'combat') {
      baseGold = Math.round(baseGold * e.normalCombatGoldMult);
    }
    if (e.postCombatGold) flatPostGold += e.postCombatGold;
    if (e.disablePotionDrop) potionDisabled = true;
    if (e.extraRewardCardChoice) draftDelta += e.extraRewardCardChoice;
    if (e.forceUpgradedRewards) forceUpgraded = true;
  }

  baseGold += bountyBonusGold + flatPostGold;

  let relicId: string | null = null;
  if (encounterType === 'elite' || encounterType === 'boss') {
    const pool = getCollectibleRelics(run.relics);
    if (pool.length > 0) {
      relicId = pool[Math.floor(Math.random() * pool.length)].id;
    }
  }

  const potionChance = encounterType === 'elite' ? 0.65 : 0.4;
  const potionId = !potionDisabled && Math.random() < potionChance ? getRandomPotionId() : null;

  const draftCount = Math.max(2, Math.min(5, 3 + draftDelta));

  return {
    gold: Math.max(0, baseGold),
    goldClaimed: false,
    cards: rollCardChoices(run.heroId, draftCount, encounterType === 'boss', forceUpgraded),
    cardClaimed: false,
    relicId,
    relicClaimed: false,
    potionId,
    potionClaimed: false,
    isBoss: encounterType === 'boss',
    isElite: encounterType === 'elite',
  };
}

export function generateShop(run: RunState): ShopState {
  const active = getActiveAugmentDefs(run.augments);
  const priceMult = getShopPriceMult(run.augments, run.ascension ?? 0);
  const forceUpgraded = active.some((a) => a.effect.forceUpgradedRewards);
  const scalePrice = (p: number) => Math.max(10, Math.round(p * priceMult));

  const cards = rollCardChoices(run.heroId, 5, false, forceUpgraded).map((card) => {
    const rarity = CARD_DEFS[card.defId].rarity;
    const base = rarity === 'rare' ? 125 : rarity === 'uncommon' ? 75 : 48;
    const price = scalePrice(base + Math.floor(Math.random() * 14));
    return { card, price, sold: false };
  });

  const availRelics = shuffle(getCollectibleRelics(run.relics)).slice(0, 3);
  const relics = availRelics.map((r) => ({
    relicId: r.id,
    price: scalePrice(r.rarity === 'rare' ? 180 : r.rarity === 'uncommon' ? 135 : 95),
    sold: false,
  }));

  const potionIds = [getRandomPotionId(), getRandomPotionId(), getRandomPotionId()];
  const potions = potionIds.map((potionId) => ({
    potionId,
    price: scalePrice(45 + Math.floor(Math.random() * 12)),
    sold: false,
  }));

  return {
    cards,
    relics,
    potions,
    removePrice: scalePrice(65),
    removeUsed: false,
  };
}

export function getActiveAugmentHintLines(augments: string[]): AugmentDef[] {
  return getActiveAugmentDefs(augments);
}
