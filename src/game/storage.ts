import { MAX_ASCENSION } from './data/ascension';
import { DEFAULT_HEXTECH_CONFIG, normalizeTierWeights } from './data/augments';
import { HeroClassId, HextechCustomConfig, RunState, SavedRecords } from './types';

const RECORDS_KEY = 'inkspire_records_v1';
const RUN_SAVE_KEY = 'inkspire_active_run_v1';
const HEXTECH_CONFIG_KEY = 'inkspire_hextech_config_v1';

const DEFAULT_RECORDS: SavedRecords = {
  totalRuns: 0,
  victories: 0,
  bestFloorByHero: { swordsman: 0, eraser: 0, ranger: 0 },
  winsByHero: { swordsman: 0, eraser: 0, ranger: 0 },
  unlockedAscensionByHero: { swordsman: 0, eraser: 0, ranger: 0 },
  highestAscensionClearedByHero: { swordsman: -1, eraser: -1, ranger: -1 },
};

export function loadRecords(): SavedRecords {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<SavedRecords>;
    const winsByHero = { ...DEFAULT_RECORDS.winsByHero, ...parsed.winsByHero };
    const unlockedAscensionByHero = { ...DEFAULT_RECORDS.unlockedAscensionByHero, ...parsed.unlockedAscensionByHero };
    const highestAscensionClearedByHero = {
      ...DEFAULT_RECORDS.highestAscensionClearedByHero,
      ...parsed.highestAscensionClearedByHero,
    };
    // Backfill Ascension 1 if a hero already won before the Ascension update
    (['swordsman', 'eraser', 'ranger'] as HeroClassId[]).forEach((hid) => {
      if ((winsByHero[hid] ?? 0) > 0 && (unlockedAscensionByHero[hid] ?? 0) === 0) {
        unlockedAscensionByHero[hid] = 1;
        if ((highestAscensionClearedByHero[hid] ?? -1) < 0) {
          highestAscensionClearedByHero[hid] = 0;
        }
      }
    });
    return {
      totalRuns: parsed.totalRuns ?? 0,
      victories: parsed.victories ?? 0,
      bestFloorByHero: { ...DEFAULT_RECORDS.bestFloorByHero, ...parsed.bestFloorByHero },
      winsByHero,
      unlockedAscensionByHero,
      highestAscensionClearedByHero,
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function recordRunEnd(
  heroId: HeroClassId,
  floorReached: number,
  victory: boolean,
  ascension = 0
): { records: SavedRecords; newlyUnlockedAscension: number | null } {
  const prev = loadRecords();
  const prevUnlocked = prev.unlockedAscensionByHero[heroId] ?? 0;
  const prevHighestCleared = prev.highestAscensionClearedByHero[heroId] ?? -1;

  let nextUnlocked = prevUnlocked;
  let nextHighestCleared = prevHighestCleared;
  let newlyUnlockedAscension: number | null = null;

  if (victory) {
    nextHighestCleared = Math.max(prevHighestCleared, ascension);
    if (ascension >= prevUnlocked && prevUnlocked < MAX_ASCENSION) {
      nextUnlocked = Math.min(MAX_ASCENSION, prevUnlocked + 1);
      newlyUnlockedAscension = nextUnlocked;
    }
  }

  const next: SavedRecords = {
    totalRuns: prev.totalRuns + 1,
    victories: prev.victories + (victory ? 1 : 0),
    bestFloorByHero: {
      ...prev.bestFloorByHero,
      [heroId]: Math.max(prev.bestFloorByHero[heroId] ?? 0, floorReached),
    },
    winsByHero: {
      ...prev.winsByHero,
      [heroId]: (prev.winsByHero[heroId] ?? 0) + (victory ? 1 : 0),
    },
    unlockedAscensionByHero: {
      ...prev.unlockedAscensionByHero,
      [heroId]: nextUnlocked,
    },
    highestAscensionClearedByHero: {
      ...prev.highestAscensionClearedByHero,
      [heroId]: nextHighestCleared,
    },
  };
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return { records: next, newlyUnlockedAscension };
}

export function saveActiveRun(run: RunState | null): void {
  try {
    if (!run || run.screen === 'TITLE' || run.screen === 'VICTORY' || run.screen === 'GAME_OVER') {
      localStorage.removeItem(RUN_SAVE_KEY);
      return;
    }
    const sanitized: RunState = {
      ...run,
      combat: run.combat
        ? {
            ...run.combat,
            selectedCardUid: null,
            selectedPotionIndex: null,
            floatingTexts: [],
            vfxList: [],
            shake: false,
            playerAnim: 'idle',
            enemies: run.combat.enemies.map((e) => ({ ...e, animState: 'idle' })),
          }
        : null,
    };
    localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore
  }
}

export function loadActiveRun(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RunState>;
    if (!parsed || !parsed.heroId || !parsed.map || !parsed.deck) return null;
    const act = (parsed.act === 1 || parsed.act === 2 || parsed.act === 3 ? parsed.act : 1) as 1 | 2 | 3;
    return {
      ...(parsed as RunState),
      act,
      actFloor: parsed.actFloor ?? parsed.floor ?? 0,
      ascension: parsed.ascension ?? 0,
      augments: parsed.augments ?? [],
      augmentStagesClaimed: parsed.augmentStagesClaimed ?? [],
      customAugmentFloorsClaimed: parsed.customAugmentFloorsClaimed ?? [],
      hextechConfig: parsed.hextechConfig
        ? sanitizeHextechConfig(parsed.hextechConfig)
        : cloneDefaultHextechConfig(),
      pendingAugmentQueue: parsed.pendingAugmentQueue ?? [],
      augmentOffer: parsed.augmentOffer ?? null,
      combat: parsed.combat
        ? {
            ...parsed.combat,
            cardsPlayedThisCombat: parsed.combat.cardsPlayedThisCombat ?? 0,
            zeroCostPlayedThisTurn: parsed.combat.zeroCostPlayedThisTurn ?? false,
          }
        : null,
    };
  } catch {
    return null;
  }
}

export function cloneDefaultHextechConfig(): HextechCustomConfig {
  return {
    ...DEFAULT_HEXTECH_CONFIG,
    actStartEnabled: [...DEFAULT_HEXTECH_CONFIG.actStartEnabled] as [boolean, boolean, boolean],
    customFloors: [...DEFAULT_HEXTECH_CONFIG.customFloors],
    tierWeights: { ...DEFAULT_HEXTECH_CONFIG.tierWeights },
  };
}

export function sanitizeHextechConfig(raw: Partial<HextechCustomConfig> | null | undefined): HextechCustomConfig {
  const def = cloneDefaultHextechConfig();
  if (!raw) return def;
  const actArr = Array.isArray(raw.actStartEnabled) && raw.actStartEnabled.length === 3
    ? ([Boolean(raw.actStartEnabled[0]), Boolean(raw.actStartEnabled[1]), Boolean(raw.actStartEnabled[2])] as [
        boolean,
        boolean,
        boolean
      ])
    : def.actStartEnabled;
  const floors = Array.isArray(raw.customFloors)
    ? Array.from(
        new Set(
          raw.customFloors
            .map((n) => Math.round(Number(n)))
            .filter((n) => Number.isFinite(n) && n >= 1 && n <= 36)
        )
      ).sort((a, b) => a - b)
    : [];
  const clampInt = (v: unknown, min: number, max: number, fb: number) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb;
  };
  return {
    actStartEnabled: actArr,
    actStartBonusChance: clampInt(raw.actStartBonusChance, 0, 100, def.actStartBonusChance),
    customFloors: floors,
    triggerAfterElite: Boolean(raw.triggerAfterElite),
    eliteChance: clampInt(raw.eliteChance, 0, 100, def.eliteChance),
    triggerAfterBoss: Boolean(raw.triggerAfterBoss),
    triggerAfterTreasure: Boolean(raw.triggerAfterTreasure),
    picksPerTrigger: clampInt(raw.picksPerTrigger, 1, 3, def.picksPerTrigger),
    choicesPerOffer: clampInt(raw.choicesPerOffer, 2, 5, def.choicesPerOffer),
    rerollsPerSlot: clampInt(raw.rerollsPerSlot, 0, 3, def.rerollsPerSlot),
    rarityMode: raw.rarityMode === 'custom' ? 'custom' : 'staged',
    tierWeights: raw.tierWeights
      ? normalizeTierWeights(raw.tierWeights)
      : { ...def.tierWeights },
  };
}

export function loadHextechConfig(): HextechCustomConfig {
  try {
    const raw = localStorage.getItem(HEXTECH_CONFIG_KEY);
    if (!raw) return cloneDefaultHextechConfig();
    return sanitizeHextechConfig(JSON.parse(raw) as Partial<HextechCustomConfig>);
  } catch {
    return cloneDefaultHextechConfig();
  }
}

export function saveHextechConfig(cfg: HextechCustomConfig): void {
  try {
    localStorage.setItem(HEXTECH_CONFIG_KEY, JSON.stringify(sanitizeHextechConfig(cfg)));
  } catch {
    // ignore storage quota errors
  }
}
