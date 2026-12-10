import { AugmentDef, AugmentOfferState, AugmentTier, HextechCustomConfig } from '../types';
import { GOLD_AUGMENTS } from './augmentsGold';
import { PRISMATIC_AUGMENTS } from './augmentsPrismatic';
import { SILVER_AUGMENTS } from './augmentsSilver';

export const AUGMENT_DEFS: Record<string, AugmentDef> = {
  ...SILVER_AUGMENTS,
  ...GOLD_AUGMENTS,
  ...PRISMATIC_AUGMENTS,
};

export const AUGMENT_LIST: AugmentDef[] = Object.values(AUGMENT_DEFS);
export const AUGMENT_COUNT: number = AUGMENT_LIST.length;

export const AUGMENT_TAGS: string[] = Array.from(
  new Set(AUGMENT_LIST.map((a) => a.tag))
);

export const DEFAULT_HEXTECH_CONFIG: HextechCustomConfig = {
  actStartEnabled: [true, true, true],
  actStartBonusChance: 30,
  customFloors: [],
  triggerAfterElite: false,
  eliteChance: 100,
  triggerAfterBoss: false,
  triggerAfterTreasure: false,
  picksPerTrigger: 1,
  choicesPerOffer: 3,
  rerollsPerSlot: 1,
  rarityMode: 'staged',
  tierWeights: {
    silver: 40,
    gold: 40,
    prismatic: 20,
  },
};

export function normalizeTierWeights(weights: {
  silver: number;
  gold: number;
  prismatic: number;
}): { silver: number; gold: number; prismatic: number } {
  const s = Math.max(0, Math.round(weights.silver));
  const g = Math.max(0, Math.round(weights.gold));
  const p = Math.max(0, Math.round(weights.prismatic));
  const sum = s + g + p;
  if (sum <= 0) return { silver: 34, gold: 33, prismatic: 33 };
  const ps = Math.round((s / sum) * 100);
  const pg = Math.round((g / sum) * 100);
  const pp = Math.max(0, 100 - ps - pg);
  return { silver: ps, gold: pg, prismatic: pp };
}

export function isDefaultHextechConfig(cfg: HextechCustomConfig): boolean {
  return (
    cfg.actStartEnabled[0] === true &&
    cfg.actStartEnabled[1] === true &&
    cfg.actStartEnabled[2] === true &&
    cfg.actStartBonusChance === 30 &&
    cfg.customFloors.length === 0 &&
    !cfg.triggerAfterElite &&
    !cfg.triggerAfterBoss &&
    !cfg.triggerAfterTreasure &&
    cfg.picksPerTrigger === 1 &&
    cfg.choicesPerOffer === 3 &&
    cfg.rerollsPerSlot === 1 &&
    cfg.rarityMode === 'staged'
  );
}

export function getActiveAugmentDefs(ids?: string[]): AugmentDef[] {
  if (!ids || ids.length === 0) return [];
  const res: AugmentDef[] = [];
  for (const id of ids) {
    const def = AUGMENT_DEFS[id];
    if (def) res.push(def);
  }
  return res;
}

export const AUGMENT_TIER_META: Record<
  AugmentTier,
  { label: string; badge: string; accent: string; bg: string }
> = {
  silver: { label: '白银', badge: 'I阶·白银', accent: '#666666', bg: '#D4D4D4' },
  gold: { label: '黄金', badge: 'II阶·黄金', accent: '#000000', bg: '#D4D4D4' },
  prismatic: { label: '棱彩', badge: 'III阶·棱彩', accent: '#000000', bg: '#FFFFFF' },
};

function rollTierForStage(stage: 1 | 2 | 3, config?: HextechCustomConfig): AugmentTier {
  if (config && config.rarityMode === 'custom') {
    const norm = normalizeTierWeights(config.tierWeights);
    const r = Math.random() * 100;
    if (r < norm.silver) return 'silver';
    if (r < norm.silver + norm.gold) return 'gold';
    return 'prismatic';
  }
  const r = Math.random();
  if (stage === 1) {
    if (r < 0.48) return 'silver';
    if (r < 0.85) return 'gold';
    return 'prismatic';
  }
  if (stage === 2) {
    if (r < 0.16) return 'silver';
    if (r < 0.64) return 'gold';
    return 'prismatic';
  }
  if (r < 0.3) return 'gold';
  return 'prismatic';
}

function getPoolByTier(tier: AugmentTier, excludeIds: Set<string>): AugmentDef[] {
  const sameTier = AUGMENT_LIST.filter((a) => a.tier === tier && !excludeIds.has(a.id));
  if (sameTier.length > 0) return sameTier;
  return AUGMENT_LIST.filter((a) => !excludeIds.has(a.id));
}

export function createAugmentOffer(
  stage: 1 | 2 | 3,
  ownedAugments: string[],
  isBonus = false,
  config: HextechCustomConfig = DEFAULT_HEXTECH_CONFIG,
  sourceLabel?: string
): AugmentOfferState {
  const tier = rollTierForStage(stage, config);
  const exclude = new Set(ownedAugments);
  const choiceCount = Math.max(2, Math.min(5, config.choicesPerOffer ?? 3));
  const rerolls = Math.max(0, Math.min(3, config.rerollsPerSlot ?? 1));

  const primaryPool = [...getPoolByTier(tier, exclude)].sort(() => Math.random() - 0.5);
  const chosen: AugmentDef[] = primaryPool.slice(0, choiceCount);

  if (chosen.length < choiceCount) {
    const chosenIds = new Set([...exclude, ...chosen.map((c) => c.id)]);
    const fallbackPool = AUGMENT_LIST.filter((a) => !chosenIds.has(a.id)).sort(() => Math.random() - 0.5);
    chosen.push(...fallbackPool.slice(0, choiceCount - chosen.length));
  }

  return {
    stage,
    tier,
    isBonus,
    sourceLabel,
    slots: chosen.map((a) => ({
      augmentId: a.id,
      rerolled: rerolls <= 0,
      rerollsLeft: rerolls,
    })),
  };
}

export function rerollAugmentSlot(
  offer: AugmentOfferState,
  slotIndex: number,
  ownedAugments: string[]
): AugmentOfferState {
  const slot = offer.slots[slotIndex];
  if (!slot) return offer;
  const remaining = slot.rerollsLeft ?? (slot.rerolled ? 0 : 1);
  if (remaining <= 0) return offer;

  const exclude = new Set<string>([...ownedAugments, ...offer.slots.map((s) => s.augmentId)]);
  const pool = getPoolByTier(offer.tier, exclude);
  if (pool.length === 0) return offer;

  const replacement = pool[Math.floor(Math.random() * pool.length)];
  const nextRemaining = remaining - 1;
  const nextSlots = offer.slots.map((s, idx) =>
    idx === slotIndex
      ? { augmentId: replacement.id, rerolled: nextRemaining <= 0, rerollsLeft: nextRemaining }
      : s
  );
  return { ...offer, slots: nextSlots };
}
