export type HeroClassId = 'swordsman' | 'eraser' | 'ranger';

export type CardType = 'attack' | 'skill' | 'power' | 'status';
export type CardRarity = 'starter' | 'common' | 'uncommon' | 'rare' | 'special';
export type TargetType = 'enemy' | 'all_enemies' | 'self';

export type StatusType =
  | 'strength'
  | 'dexterity'
  | 'vulnerable'
  | 'weak'
  | 'poison'
  | 'metallicize'
  | 'thorns'
  | 'erase_block'
  | 'erase_draw'
  | 'retain_block'
  | 'zero_bonus'
  | 'ritual'
  | 'plated_armor'
  | 'artifact'
  | 'enrage'
  | 'curled'
  | 'blood_rage'
  | 'after_image'
  | 'noxious_fumes'
  | 'envenom'
  | 'thousand_cuts'
  | 'crumb_gen'
  | 'temp_strength';

export type StatusMap = Partial<Record<StatusType, number>>;

export interface CardValues {
  cost: number;
  damage?: number;
  hits?: number;
  block?: number;
  draw?: number;
  energy?: number;
  nextTurnEnergy?: number;
  hpLoss?: number;
  heal?: number;
  strengthMult?: number;
  damageEqualsBlock?: boolean;
  damagePerExhaust?: number;
  damagePerAttackPlayed?: number;
  statusSelf?: StatusMap;
  statusTarget?: StatusMap;
  statusAll?: StatusMap;
  doubleStrength?: boolean;
  doublePoison?: boolean;
  triplePoison?: boolean;
  addCardsToHand?: { defId: string; count: number; upgraded?: boolean };
  addCardsToDiscard?: { defId: string; count: number };
  eraseCount?: number; // choose cards from hand to exhaust
  eraseAllHand?: boolean; // Fiend Fire style
  damagePerErased?: number;
  discardCount?: number; // choose cards from hand to discard
  gainEnergyIfDiscarded?: number;
  exhumeCount?: number; // pick card from exhaust pile back to hand cost 0
  randomPoisonHits?: { amount: number; times: number };
  doubleBlock?: boolean;
  upgradeHand?: boolean;
  lifestealPct?: number;
  bonusDmgIfHpLost?: number;
  bonusIfDebuffed?: { energy?: number; draw?: number };
  bonusDmgIfDiscarded?: { damage?: number; draw?: number };
  reduceRandomHandCost?: number;
  blockPerEnemy?: number;
  detonatePoisonMult?: number;
  tempStrength?: number;
  rewriteHand?: boolean;
  stripEnemyBlock?: boolean;
  nextTurnDraw?: number;
  damagePerCardInHand?: number;
  blockPerCardInHand?: number;
  blockPerExhaust?: number;
  maxHpOnKill?: number;
  triggerPoisonNow?: boolean;
  spreadPoison?: boolean;
  exhaust?: boolean;
  ethereal?: boolean;
  unplayable?: boolean;
}

export interface CardDef {
  id: string;
  name: string;
  heroClass: HeroClassId | 'neutral';
  type: CardType;
  rarity: CardRarity;
  target: TargetType;
  art: string;
  base: CardValues;
  upgraded: CardValues;
  descriptionTemplate: (v: CardValues, preview?: { dmg?: number; blk?: number }) => string;
}

export interface CardInstance {
  uid: string;
  defId: string;
  upgraded: boolean;
  tempCostZero?: boolean;
  tempCost?: number;
}

export type AugmentTier = 'silver' | 'gold' | 'prismatic';

export interface AugmentOnPickEffect {
  maxHpDelta?: number;
  maxHpMult?: number;
  hpDelta?: number;
  healFull?: boolean;
  goldDelta?: number;
  addRelics?: number;
  addPotions?: number;
  upgradeRandom?: number;
  upgradeAllRarity?: ('starter' | 'common' | 'uncommon' | 'rare')[];
  upgradeAllType?: ('attack' | 'skill' | 'power')[];
  addForeignCards?: { count: number; upgraded?: boolean; rarity?: ('uncommon' | 'rare')[] };
  addHeroCards?: {
    count: number;
    rarity?: 'common' | 'uncommon' | 'rare';
    type?: 'attack' | 'skill' | 'power';
    upgraded?: boolean;
  };
  addStatusCards?: { defId: string; count: number };
  openDeckRemove?: number;
  openDeckUpgrade?: number;
  openDeckDuplicate?: number;
  transformStarters?: number;
  removeRandomStarters?: number;
}

export interface AugmentEffect {
  onPick?: AugmentOnPickEffect;

  // Static & economy modifiers
  maxEnergyDelta?: number;
  maxEnergyIfDeckLte?: { limit: number; bonus: number };
  maxEnergyIfDeckGte?: { limit: number; bonus: number };
  baseDrawDelta?: number;
  maxHandCap?: number;
  flatAttackDamage?: number;
  attackDamageMult?: number;
  turn1AttackDamageMult?: number;
  zeroCostAttackDamageBonus?: number;
  highCostAttackDamageBonus?: number;
  attackDamagePerRelic?: number;
  attackDamagePerGold100?: number;
  attackDamagePerExhaust?: number;
  lowHpAttackDamageMult?: { thresholdRatio: number; mult: number };
  fullHpAttackDamageMult?: number;
  enemyDamageMult?: number;
  enemyMaxHpMult?: number;
  flatBlockDelta?: number;
  skillBlockDelta?: number;
  blockMult?: number;
  combatGoldMult?: number;
  normalCombatGoldMult?: number;
  shopPriceMult?: number;
  campfireHealMult?: number;
  campfireExtraUpgrade?: boolean;
  disablePotionDrop?: boolean;
  extraRewardCardChoice?: number;
  forceUpgradedRewards?: boolean;
  extraPotionPower?: number; // e.g., 0.5 means +50% potion output
  extraPoisonApplied?: number;
  poisonNoDecay?: boolean;
  vulnerableBonusPct?: number; // e.g., 0.25 -> 1.75x instead of 1.5x
  weakExtraReduction?: number; // e.g., 0.1 -> 0.65x instead of 0.75x
  goldPerCampfire?: number;
  healPerShop?: number;
  maxHpPerElite?: number;
  postCombatHeal?: number;
  postCombatGold?: number;
  postCombatMaxHpIfPerfect?: number;

  // Combat start hooks
  onCombatStart?: {
    playerBlock?: number;
    playerBlockPerDeck5?: number;
    playerStatuses?: StatusMap;
    startEnergyDelta?: number;
    startDrawDelta?: number;
    enemyStatuses?: StatusMap;
    eliteBossEnemyStatuses?: StatusMap;
    enemyStartBlock?: number;
    randomEnemyStartBlock?: number;
    enemyStartDamageAll?: number;
    addDiscardCards?: { defId: string; count: number };
    addHandCards?: { defId: string; count: number; upgraded?: boolean; tempCostZero?: boolean };
    randomHandCardZeroCost?: number;
  };

  // Turn start hooks (Turn 2+, or includeTurn1)
  onTurnStart?: {
    hpLoss?: number;
    heal?: number;
    block?: number;
    energy?: number;
    playerStatuses?: StatusMap;
    damageAllEnemies?: number;
    poisonAllEnemies?: number;
    randomEnemyBlock?: number;
    enemyStrengthFromTurn?: { fromTurn: number; amount: number };
    evenTurnBonus?: { energy?: number; draw?: number; block?: number; damageAll?: number; strength?: number };
    oddTurnBonus?: { energy?: number; draw?: number; block?: number; damageAll?: number; strength?: number };
    everyNTurns?: { n: number; energy?: number; draw?: number; block?: number; damageAll?: number; strength?: number };
    randomHandCardZeroCost?: number;
    addHandCard?: { defId: string; upgraded?: boolean; tempCostZero?: boolean };
    retainsUnspentEnergy?: boolean;
    keepBlockCap?: number; // retain up to N block between turns
  };

  // Draw & Reshuffle hooks
  onDraw?: {
    chaosCost?: boolean;
    firstHighCostZero?: boolean;
    firstAttackDiscount?: number;
    firstSkillDiscount?: number;
  };
  onReshuffle?: {
    energy?: number;
    draw?: number;
    block?: number;
    damageAll?: number;
    strength?: number;
    heal?: number;
    poisonAll?: number;
  };

  // On play card hooks
  onPlayCard?: {
    doubleCastFirstCard?: boolean;
    doubleCastLastHandCard?: { bonusBlock?: number };
    doubleCastFirstRareOrPower?: boolean;
    doubleCastFirstAttack?: boolean;
    doubleCastFirstSkill?: boolean;
    doubleCastEveryNthCard?: number;
    firstAttackBonusDmg?: number;
    firstSkillBonusBlock?: number;
    everyNCardsTurn?: {
      n: number;
      repeat?: boolean;
      energy?: number;
      draw?: number;
      block?: number;
      damageAll?: number;
      poisonAll?: number;
      strength?: number;
      dexterity?: number;
      heal?: number;
      randomEnemyDmg?: number;
    };
    everyNCardsCombat?: {
      n: number;
      energy?: number;
      draw?: number;
      block?: number;
      damageAll?: number;
      strength?: number;
      heal?: number;
    };
    everyNAttacksTurn?: {
      n: number;
      repeat?: boolean;
      energy?: number;
      draw?: number;
      block?: number;
      damageAll?: number;
      strength?: number;
      poisonRandom?: number;
    };
    everyNSkillsTurn?: {
      n: number;
      repeat?: boolean;
      energy?: number;
      draw?: number;
      block?: number;
      damageAll?: number;
      dexterity?: number;
      thorns?: number;
    };
    onAttackPlayed?: { block?: number; poisonRandom?: number; heal?: number };
    onSkillPlayed?: { damageRandom?: number; damageAll?: number; poisonAll?: number; block?: number };
    onPowerPlayed?: {
      energy?: number;
      draw?: number;
      block?: number;
      heal?: number;
      damageAll?: number;
      strength?: number;
      dexterity?: number;
    };
    onZeroCostPlayed?: {
      firstOnly?: boolean;
      draw?: number;
      block?: number;
      damageRandom?: number;
      poisonRandom?: number;
      energy?: number;
    };
    onHighCostPlayed?: {
      minCost: number;
      draw?: number;
      block?: number;
      energy?: number;
      damageAll?: number;
      strength?: number;
    };
    luckyChance?: {
      chance: number;
      maxPerTurn: number;
      energy?: number;
      draw?: number;
      block?: number;
      damageAll?: number;
    };
    hpDamageApplyPoison?: number;
    hpDamageHeal?: { amount: number; maxPerTurn: number };
    hpDamageGainBlock?: number;
    forceExhaustFirstSkill?: boolean;
    forceExhaustFirstAttack?: boolean;
  };

  // Event-driven triggers
  onGainBlock?: {
    damageRandom?: number;
    damageAll?: number;
    poisonRandom?: number;
    maxPerTurn?: number;
  };
  onExhaust?: {
    block?: number;
    energy?: number;
    damageAll?: number;
    draw?: number;
    heal?: number;
    strength?: number;
    poisonAll?: number;
  };
  onDiscard?: {
    block?: number;
    energy?: number;
    damageRandom?: number;
    draw?: number;
    poisonRandom?: number;
  };
  onEnemyKill?: {
    strength?: number;
    energy?: number;
    draw?: number;
    gold?: number;
    heal?: number;
    block?: number;
    spreadPoison?: number;
    damageAll?: number;
    maxHp?: number;
  };
  onPotionUse?: {
    draw?: number;
    energy?: number;
    block?: number;
    strength?: number;
    heal?: number;
    damageAll?: number;
  };
  onTurnEnd?: {
    noAttackHpLoss?: number;
    unspentEnergyBlock?: number;
    unspentEnergyDamageAll?: number;
    unspentEnergyDrawNext?: boolean;
    exhaustRandomHand?: number;
    blockIfNoBlock?: number;
    damageAllPerHandCard?: number;
    blockPerCardsPlayed?: number;
    healIfNoDamageTaken?: number;
    discardBonusDamageAll?: number;
  };
  onPlayerHpLoss?: {
    strength?: number;
    block?: number;
    draw?: number;
    energyNextTurn?: number;
    thorns?: number;
    damageAttacker?: number;
  };
}

export interface AugmentDef {
  id: string;
  name: string;
  tier: AugmentTier;
  art: string;
  tag: string;
  benefit: string;
  drawback: string;
  effect: AugmentEffect;
}

export interface HextechCustomConfig {
  actStartEnabled: [boolean, boolean, boolean];
  actStartBonusChance: number; // 0..100
  customFloors: number[]; // global floors 1..36
  triggerAfterElite: boolean;
  eliteChance: number; // 0..100
  triggerAfterBoss: boolean;
  triggerAfterTreasure: boolean;
  picksPerTrigger: number; // 1..3
  choicesPerOffer: number; // 2..5
  rerollsPerSlot: number; // 0..3
  rarityMode: 'staged' | 'custom';
  tierWeights: {
    silver: number;
    gold: number;
    prismatic: number;
  };
}

export interface AugmentOfferSlot {
  augmentId: string;
  rerolled: boolean;
  rerollsLeft?: number;
}

export interface AugmentOfferState {
  stage: 1 | 2 | 3;
  tier: AugmentTier;
  slots: AugmentOfferSlot[];
  isBonus?: boolean;
  sourceLabel?: string;
}

export interface PendingAugmentGrant {
  act: 1 | 2 | 3;
  isBonus: boolean;
  sourceLabel?: string;
}

export interface HeroDef {
  id: HeroClassId;
  name: string;
  title: string;
  tagline: string;
  archetypes: string;
  maxHp: number;
  starterRelicId: string;
  accentColor: string;
  starterDeck: string[];
}

export interface RelicDef {
  id: string;
  name: string;
  rarity: 'starter' | 'common' | 'uncommon' | 'rare';
  heroClass?: HeroClassId;
  description: string;
  art: string;
}

export interface PotionDef {
  id: string;
  name: string;
  target: TargetType;
  description: string;
  color: string;
  art: string;
}

export type IntentType = 'attack' | 'attack_debuff' | 'attack_block' | 'block' | 'buff' | 'debuff' | 'summon_status';

export interface EnemyIntent {
  type: IntentType;
  damage?: number;
  hits?: number;
  block?: number;
  healSelf?: number;
  buffAllies?: { block?: number; strength?: number };
  statusSelf?: StatusMap;
  statusPlayer?: StatusMap;
  addStatusCard?: { defId: string; count: number };
  label: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  tier: 'normal' | 'elite' | 'boss';
  maxHp: number;
  sprite: string;
  initialStatuses?: StatusMap;
  getIntent: (turn: number, hpRatio: number, stepIndex: number) => EnemyIntent;
}

export interface EnemyInstance {
  uid: string;
  defId: string;
  name: string;
  sprite: string;
  tier: 'normal' | 'elite' | 'boss';
  hp: number;
  maxHp: number;
  block: number;
  statuses: StatusMap;
  intent: EnemyIntent;
  stepIndex: number;
  animState?: 'idle' | 'attack' | 'hit';
}

export type MapNodeType = 'combat' | 'elite' | 'campfire' | 'shop' | 'event' | 'treasure' | 'boss';

export interface MapNode {
  id: string;
  floor: number; // 0..14 (display as 1..15)
  col: number; // 0..3
  type: MapNodeType;
  nextIds: string[];
  visited: boolean;
}

export interface SpireMap {
  floors: MapNode[][];
  totalFloors: number;
}

export interface EventChoiceOutcome {
  log: string;
  hpDelta?: number;
  maxHpDelta?: number;
  goldDelta?: number;
  addRandomRelic?: boolean;
  addRandomRareCard?: boolean;
  addRandomPotion?: boolean;
  addCardId?: string;
  upgradeRandomCard?: boolean;
  openDeckPicker?: 'remove' | 'upgrade' | 'duplicate';
}

export interface EventChoice {
  label: string;
  hint: string;
  disabled?: (run: RunState) => boolean;
  resolve: (run: RunState) => EventChoiceOutcome;
}

export interface EventDef {
  id: string;
  title: string;
  art: string;
  body: string;
  choices: EventChoice[];
}

export interface FloatingText {
  id: string;
  targetId: 'player' | string; // 'player' or enemy uid
  text: string;
  color: string;
}

export interface VfxEffect {
  id: string;
  targetId: 'player' | string;
  kind: 'slash' | 'block' | 'poison' | 'erase' | 'buff';
}

export interface PendingCardChoice {
  mode: 'erase_hand' | 'discard_hand' | 'exhume';
  prompt: string;
  count: number;
  sourceCard: CardInstance;
  targetEnemyUid?: string;
}

export interface CombatState {
  encounterType: 'combat' | 'elite' | 'boss';
  turn: number;
  phase: 'player' | 'enemy' | 'victory' | 'defeat';
  energy: number;
  maxEnergy: number;
  nextTurnEnergyBonus: number;
  playerBlock: number;
  playerStatuses: StatusMap;
  playerAnim: 'idle' | 'attack' | 'hit' | 'block';
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  enemies: EnemyInstance[];
  attacksPlayedThisTurn: number;
  skillsPlayedThisTurn: number;
  cardsPlayedThisTurn: number;
  cardsPlayedThisCombat: number;
  zeroCostPlayedThisTurn: boolean;
  discardedThisTurn: boolean;
  erasedOnceThisCombat: boolean;
  firstAttackDoneThisCombat: boolean;
  firstSkillErasedThisTurn?: boolean;
  firstAttackErasedThisTurn?: boolean;
  firstRareOrPowerEchoed?: boolean;
  zeroGravityUsedThisTurn?: boolean;
  firstAttackDiscountUsed?: boolean;
  firstSkillDiscountUsed?: boolean;
  luckyTriggersThisTurn?: number;
  lifestealTriggersThisTurn?: number;
  blockCounterTriggersThisTurn?: number;
  hpLostThisCombat?: number;
  hpLostThisTurn?: number;
  nextTurnExtraDraw?: number;
  bountyGoldEarned?: number;
  maxHpEarnedInCombat?: number;
  selectedCardUid: string | null;
  selectedPotionIndex: number | null;
  pendingChoice: PendingCardChoice | null;
  floatingTexts: FloatingText[];
  vfxList: VfxEffect[];
  shake: boolean;
}

export interface RewardState {
  gold: number;
  goldClaimed: boolean;
  cards: CardInstance[];
  cardClaimed: boolean;
  relicId: string | null;
  relicClaimed: boolean;
  potionId: string | null;
  potionClaimed: boolean;
  isBoss: boolean;
  isElite?: boolean;
}

export interface ShopState {
  cards: { card: CardInstance; price: number; sold: boolean }[];
  relics: { relicId: string; price: number; sold: boolean }[];
  potions: { potionId: string; price: number; sold: boolean }[];
  removePrice: number;
  removeUsed: boolean;
}

export type GameScreen =
  | 'TITLE'
  | 'AUGMENT'
  | 'MAP'
  | 'COMBAT'
  | 'REWARD'
  | 'CAMPFIRE'
  | 'SHOP'
  | 'EVENT'
  | 'TREASURE'
  | 'VICTORY'
  | 'GAME_OVER';

export interface RunStats {
  enemiesDefeated: number;
  elitesDefeated: number;
  cardsPlayed: number;
  maxFloorReached: number;
  damageDealt: number;
}

export interface RunState {
  screen: GameScreen;
  heroId: HeroClassId;
  act: 1 | 2 | 3;
  actFloor: number; // 0..12 within current act
  ascension: number; // 0..12
  hp: number;
  maxHp: number;
  gold: number;
  deck: CardInstance[];
  relics: string[];
  augments: string[];
  augmentStagesClaimed: number[];
  customAugmentFloorsClaimed?: number[];
  hextechConfig?: HextechCustomConfig;
  pendingAugmentQueue: PendingAugmentGrant[];
  augmentOffer: AugmentOfferState | null;
  potions: (string | null)[]; // 3 slots normally, 2 at Ascension >= 9
  map: SpireMap;
  currentNodeId: string | null;
  floor: number; // 0 before starting, 1..36 total global floor
  combat: CombatState | null;
  reward: RewardState | null;
  shop: ShopState | null;
  activeEventId: string | null;
  eventResultLog: string | null;
  treasureRelicId: string | null;
  treasureGold: number;
  treasureClaimed: boolean;
  campfireDone: boolean;
  newlyUnlockedAscension?: number | null;
  stats: RunStats;
}

export interface SavedRecords {
  totalRuns: number;
  victories: number;
  bestFloorByHero: Record<HeroClassId, number>;
  winsByHero: Record<HeroClassId, number>;
  unlockedAscensionByHero: Record<HeroClassId, number>;
  highestAscensionClearedByHero: Record<HeroClassId, number>;
}
