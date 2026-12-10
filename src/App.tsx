/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AugmentCodexModal } from './components/AugmentCodexModal';
import { AugmentSelectView } from './components/AugmentView';
import { CombatView } from './components/CombatView';
import { HextechConfigModal } from './components/HextechConfigModal';
import { DeckModal, EndRunModal, PauseModal } from './components/Modals';
import { CampfireView, EventView, RewardView, ShopView, TreasureView } from './components/NodeRooms';
import { SpireMapView } from './components/SpireMap';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { audio } from './game/audio';
import { ACT_META } from './game/data/ascension';
import { getActiveAugmentDefs, rerollAugmentSlot } from './game/data/augments';
import { CARD_DEFS } from './game/data/cards';
import { EVENT_DEFS, getRandomEvent } from './game/data/events';
import { getRandomPotionId, POTION_DEFS } from './game/data/potions';
import { getCollectibleRelics } from './game/data/relics';
import {
  advanceToNextAct,
  applyImmediateAugment,
  createCardInstance,
  createNewRun,
  executeEnemyAction,
  generateCombatReward,
  generateShop,
  getCampfireHealAmount,
  initCombat,
  playCard,
  prepareEnemyPhase,
  queueCustomAugmentsAfterRoom,
  resolvePendingChoice,
  rollCardChoices,
  startNextPlayerTurn,
  usePotion,
} from './game/engine';
import {
  loadActiveRun,
  loadHextechConfig,
  loadRecords,
  recordRunEnd,
  saveActiveRun,
  saveHextechConfig,
} from './game/storage';
import { CardInstance, HeroClassId, HextechCustomConfig, MapNode, RunState, SavedRecords } from './game/types';

type DeckModalState =
  | null
  | {
      title: string;
      cards: CardInstance[];
      mode: 'view' | 'upgrade' | 'remove' | 'duplicate';
      source: 'hud' | 'pile' | 'campfire' | 'shop' | 'event' | 'augment';
      eventLog?: string;
      remaining?: number;
    };

export default function App() {
  const [selectedHero, setSelectedHero] = useState<HeroClassId>('swordsman');
  const [run, setRun] = useState<RunState | null>(null);
  const [savedRunPreview, setSavedRunPreview] = useState<RunState | null>(() => loadActiveRun());
  const [records, setRecords] = useState<SavedRecords>(() => loadRecords());
  const [hextechConfig, setHextechConfig] = useState<HextechCustomConfig>(() => loadHextechConfig());
  const [selectedAscension, setSelectedAscension] = useState<number>(() => {
    const rec = loadRecords();
    return rec.unlockedAscensionByHero?.swordsman ?? 0;
  });
  const [einkFlash, setEinkFlash] = useState(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [deckModal, setDeckModal] = useState<DeckModalState>(null);
  const [showCodex, setShowCodex] = useState(false);
  const [showHextechConfig, setShowHextechConfig] = useState(false);

  const timersRef = useRef<number[]>([]);
  const runRef = useRef<RunState | null>(run);
  runRef.current = run;

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Persist active run cleanly
  useEffect(() => {
    if (!run) return;
    if (run.screen === 'VICTORY' || run.screen === 'GAME_OVER' || run.screen === 'TITLE') {
      saveActiveRun(null);
      setSavedRunPreview(null);
    } else if (!run.combat || run.combat.phase === 'player') {
      saveActiveRun(run);
    }
  }, [run]);

  // Full black->white flash pulse to clear residual ghosting on physical E-Ink screens
  const handleEinkRefresh = useCallback(() => {
    setEinkFlash(true);
    schedule(() => {
      setEinkFlash(false);
    }, 115);
  }, [schedule]);

  // Global Esc handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showHextechConfig) {
        setShowHextechConfig(false);
        return;
      }
      if (showCodex) {
        setShowCodex(false);
        return;
      }
      if (deckModal) {
        setDeckModal(null);
        return;
      }
      if (!run || run.screen === 'VICTORY' || run.screen === 'GAME_OVER') return;
      if (run.screen === 'COMBAT' && (run.combat?.selectedCardUid || run.combat?.selectedPotionIndex !== null)) {
        return;
      }
      setPaused((p) => !p);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deckModal, run, showCodex, showHextechConfig]);

  const handleToggleMute = useCallback(() => {
    const next = audio.toggleMute();
    setMuted(next);
  }, []);

  const handleSaveHextechConfig = useCallback((next: HextechCustomConfig) => {
    audio.play('click');
    saveHextechConfig(next);
    setHextechConfig(next);
  }, []);

  const leaveRoom = useCallback(
    (
      curr: RunState,
      roomKind: 'combat' | 'elite' | 'boss' | 'treasure' | 'campfire' | 'shop' | 'event'
    ): RunState => {
      const next = queueCustomAugmentsAfterRoom(curr, roomKind);
      if (next.screen === 'AUGMENT') {
        audio.play('hex_appear');
      }
      return next;
    },
    []
  );

  const handleStartRun = useCallback(
    (heroId: HeroClassId, ascension = 0) => {
      clearAllTimers();
      setSelectedHero(heroId);
      setSelectedAscension(ascension);
      setPaused(false);
      setDeckModal(null);
      const fresh = createNewRun(heroId, ascension, hextechConfig);
      audio.play(fresh.screen === 'AUGMENT' ? 'hex_appear' : 'click');
      setRun(fresh);
    },
    [clearAllTimers, hextechConfig]
  );

  const handleResumeSavedRun = useCallback(() => {
    if (!savedRunPreview) return;
    clearAllTimers();
    audio.play('click');
    setPaused(false);
    setDeckModal(null);
    setSelectedHero(savedRunPreview.heroId);
    setRun(savedRunPreview);
  }, [clearAllTimers, savedRunPreview]);

  const handleReturnTitle = useCallback(() => {
    clearAllTimers();
    audio.play('click');
    setPaused(false);
    setDeckModal(null);
    setSavedRunPreview(loadActiveRun());
    setRun(null);
  }, [clearAllTimers]);

  // ======================== HEXTECH AUGMENT SELECTION ========================
  const handleSelectAugment = useCallback((augmentId: string) => {
    const curr = runRef.current;
    if (!curr || !curr.augmentOffer) return;
    audio.play('hex_select');
    const {
      run: updated,
      openDeckRemoveCount,
      openDeckUpgradeCount,
      openDeckDuplicateCount,
      augmentName,
      hasNextAugment,
    } = applyImmediateAugment(curr, augmentId);
    if (hasNextAugment) {
      audio.play('hex_appear');
    }
    setRun(updated);

    if (openDeckRemoveCount > 0) {
      setDeckModal({
        title: `${augmentName} · 移除（剩余 ${openDeckRemoveCount}）`,
        cards: updated.deck,
        mode: 'remove',
        source: 'augment',
        remaining: openDeckRemoveCount,
      });
    } else if (openDeckUpgradeCount > 0) {
      setDeckModal({
        title: `${augmentName} · 升级`,
        cards: updated.deck,
        mode: 'upgrade',
        source: 'augment',
        remaining: openDeckUpgradeCount,
      });
    } else if (openDeckDuplicateCount > 0) {
      setDeckModal({
        title: `${augmentName} · 复制`,
        cards: updated.deck,
        mode: 'duplicate',
        source: 'augment',
        remaining: openDeckDuplicateCount,
      });
    }
  }, []);

  const handleRerollAugmentSlot = useCallback((slotIndex: number) => {
    audio.play('hex_reroll');
    setRun((curr) => {
      if (!curr || !curr.augmentOffer) return curr;
      return {
        ...curr,
        augmentOffer: rerollAugmentSlot(curr.augmentOffer, slotIndex, curr.augments),
      };
    });
  }, []);

  // ======================== COMBAT END TRANSITIONS ========================
  const finishCombatVictory = useCallback(
    (latestRun: RunState) => {
      const encType = latestRun.combat?.encounterType ?? 'combat';
      const bountyBonus = latestRun.combat?.bountyGoldEarned ?? 0;
      const combatEarnedMaxHp = latestRun.combat?.maxHpEarnedInCombat ?? 0;
      const perfectCombat = (latestRun.combat?.hpLostThisCombat ?? 0) === 0;
      schedule(() => {
        audio.play('victory');
        setRun((curr) => {
          if (!curr) return curr;
          const activeAugs = getActiveAugmentDefs(curr.augments);
          let maxHpBonus = combatEarnedMaxHp;
          let healTotal = curr.relics.includes('fountain_nib') ? 6 : 0;

          for (const a of activeAugs) {
            if (a.effect.postCombatHeal) healTotal += a.effect.postCombatHeal;
            if (perfectCombat && a.effect.postCombatMaxHpIfPerfect) {
              maxHpBonus += a.effect.postCombatMaxHpIfPerfect;
              healTotal += a.effect.postCombatMaxHpIfPerfect;
            }
            if ((encType === 'elite' || encType === 'boss') && a.effect.maxHpPerElite) {
              maxHpBonus += a.effect.maxHpPerElite;
              healTotal += a.effect.maxHpPerElite;
            }
          }

          const nextMaxHp = curr.maxHp + maxHpBonus;
          const healedHp = Math.min(nextMaxHp, curr.hp + healTotal);
          const reward = generateCombatReward(curr, encType, bountyBonus);
          return {
            ...curr,
            maxHp: nextMaxHp,
            hp: healedHp,
            screen: 'REWARD',
            combat: null,
            reward,
            stats: {
              ...curr.stats,
              elitesDefeated: curr.stats.elitesDefeated + (encType === 'elite' ? 1 : 0),
            },
          };
        });
      }, 40);
    },
    [schedule]
  );

  const finishCombatDefeat = useCallback(() => {
    schedule(() => {
      audio.play('defeat');
      setRun((curr) => {
        if (!curr) return curr;
        const { records: updatedRecords } = recordRunEnd(
          curr.heroId,
          curr.floor,
          false,
          curr.ascension ?? 0
        );
        setRecords(updatedRecords);
        return {
          ...curr,
          hp: 0,
          screen: 'GAME_OVER',
          combat: null,
        };
      });
    }, 40);
  }, [schedule]);

  // ======================== MAP NAVIGATION ========================
  const handleSelectMapNode = useCallback((node: MapNode) => {
    audio.play('click');
    setRun((curr) => {
      if (!curr) return curr;
      const nextFloors = curr.map.floors.map((row) =>
        row.map((n) => (n.id === node.id ? { ...n, visited: true } : n))
      );
      const nextActFloor = node.floor + 1;
      const nextGlobalFloor = ACT_META[curr.act ?? 1].floorOffset + nextActFloor;
      const base: RunState = {
        ...curr,
        map: { ...curr.map, floors: nextFloors },
        currentNodeId: node.id,
        actFloor: nextActFloor,
        floor: nextGlobalFloor,
        stats: {
          ...curr.stats,
          maxFloorReached: Math.max(curr.stats.maxFloorReached, nextGlobalFloor),
        },
      };

      if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
        audio.play('card_draw');
        return {
          ...base,
          screen: 'COMBAT',
          combat: initCombat(base, node.type),
        };
      }
      if (node.type === 'campfire') {
        const campfireGold = getActiveAugmentDefs(base.augments).reduce(
          (sum, a) => sum + (a.effect.goldPerCampfire ?? 0),
          0
        );
        return { ...base, gold: base.gold + campfireGold, screen: 'CAMPFIRE', campfireDone: false };
      }
      if (node.type === 'shop') {
        const shopHeal = getActiveAugmentDefs(base.augments).reduce(
          (sum, a) => sum + (a.effect.healPerShop ?? 0),
          0
        );
        return {
          ...base,
          hp: Math.min(base.maxHp, base.hp + shopHeal),
          screen: 'SHOP',
          shop: generateShop(base),
        };
      }
      if (node.type === 'event') {
        const ev = getRandomEvent();
        return { ...base, screen: 'EVENT', activeEventId: ev.id, eventResultLog: null };
      }
      const avail = getCollectibleRelics(base.relics);
      const relicId = avail.length > 0 ? avail[Math.floor(Math.random() * avail.length)].id : null;
      return {
        ...base,
        screen: 'TREASURE',
        treasureRelicId: relicId,
        treasureGold: 35 + Math.floor(Math.random() * 20),
        treasureClaimed: false,
      };
    });
  }, []);

  // ======================== COMBAT ACTIONS ========================
  const handleSelectCard = useCallback((uid: string | null) => {
    audio.play('click');
    setRun((curr) => {
      if (!curr || !curr.combat) return curr;
      return {
        ...curr,
        combat: { ...curr.combat, selectedCardUid: uid, selectedPotionIndex: null },
      };
    });
  }, []);

  const handlePlayCard = useCallback(
    (cardUid: string, targetEnemyUid?: string) => {
      const curr = runRef.current;
      if (!curr || !curr.combat) return;
      const res = playCard(curr, cardUid, targetEnemyUid);
      if (!res) return;

      res.sfx.forEach((s) => audio.play(s));

      const nextRun: RunState = {
        ...curr,
        hp: res.playerHp,
        combat: res.combat,
        stats: {
          ...curr.stats,
          cardsPlayed: curr.stats.cardsPlayed + 1,
          damageDealt: curr.stats.damageDealt + res.damageDealtDelta,
          enemiesDefeated: curr.stats.enemiesDefeated + res.enemiesKilledDelta,
        },
      };
      setRun(nextRun);

      if (res.combat.phase === 'victory') {
        finishCombatVictory(nextRun);
      } else if (res.combat.phase === 'defeat') {
        finishCombatDefeat();
      }
    },
    [finishCombatDefeat, finishCombatVictory]
  );

  const handleResolvePendingChoice = useCallback(
    (chosenCardUid: string) => {
      const curr = runRef.current;
      if (!curr || !curr.combat) return;
      const res = resolvePendingChoice(curr, chosenCardUid);
      if (!res) return;
      res.sfx.forEach((s) => audio.play(s));
      const nextRun: RunState = {
        ...curr,
        hp: res.playerHp,
        combat: res.combat,
        stats: {
          ...curr.stats,
          damageDealt: curr.stats.damageDealt + res.damageDealtDelta,
          enemiesDefeated: curr.stats.enemiesDefeated + res.enemiesKilledDelta,
        },
      };
      setRun(nextRun);
      if (res.combat.phase === 'victory') {
        finishCombatVictory(nextRun);
      }
    },
    [finishCombatVictory]
  );

  const handleSelectPotion = useCallback(
    (slotIdx: number) => {
      const curr = runRef.current;
      if (!curr || !curr.combat || curr.combat.phase !== 'player') return;
      const pid = curr.potions[slotIdx];
      if (!pid) return;
      const pot = POTION_DEFS[pid];
      const alive = curr.combat.enemies.filter((e) => e.hp > 0);

      if (pot.target === 'enemy' && alive.length > 1) {
        audio.play('click');
        setRun({
          ...curr,
          combat: { ...curr.combat, selectedCardUid: null, selectedPotionIndex: slotIdx },
        });
        return;
      }

      const res = usePotion(curr, slotIdx, alive[0]?.uid);
      if (!res) return;
      res.sfx.forEach((s) => audio.play(s));

      const nextRun: RunState = {
        ...curr,
        hp: res.playerHp,
        potions: res.potions,
        combat: res.combat,
        stats: {
          ...curr.stats,
          damageDealt: curr.stats.damageDealt + res.damageDealtDelta,
          enemiesDefeated: curr.stats.enemiesDefeated + res.enemiesKilledDelta,
        },
      };
      setRun(nextRun);
      if (res.combat.phase === 'victory') finishCombatVictory(nextRun);
    },
    [finishCombatVictory]
  );

  const handleUsePotionOnEnemy = useCallback(
    (slotIdx: number, targetEnemyUid: string) => {
      const curr = runRef.current;
      if (!curr || !curr.combat) return;
      const res = usePotion(curr, slotIdx, targetEnemyUid);
      if (!res) return;
      res.sfx.forEach((s) => audio.play(s));

      const nextRun: RunState = {
        ...curr,
        hp: res.playerHp,
        potions: res.potions,
        combat: res.combat,
        stats: {
          ...curr.stats,
          damageDealt: curr.stats.damageDealt + res.damageDealtDelta,
          enemiesDefeated: curr.stats.enemiesDefeated + res.enemiesKilledDelta,
        },
      };
      setRun(nextRun);
      if (res.combat.phase === 'victory') finishCombatVictory(nextRun);
    },
    [finishCombatVictory]
  );

  const handleDiscardPotion = useCallback((slotIdx: number) => {
    audio.play('click');
    setRun((curr) => {
      if (!curr) return curr;
      const nextPotions = [...curr.potions];
      nextPotions[slotIdx] = null;
      return { ...curr, potions: nextPotions };
    });
  }, []);

  const handleCancelTargeting = useCallback(() => {
    setRun((curr) => {
      if (!curr || !curr.combat) return curr;
      return {
        ...curr,
        combat: { ...curr.combat, selectedCardUid: null, selectedPotionIndex: null },
      };
    });
  }, []);

  const handleEndTurn = useCallback(() => {
    const curr = runRef.current;
    if (!curr || !curr.combat || curr.combat.phase !== 'player' || curr.combat.pendingChoice) return;

    audio.play('turn_end');
    const prep = prepareEnemyPhase(curr.combat, curr.hp, curr.maxHp, curr.relics, curr.augments);

    // Single-refresh synchronous enemy turn batching for E-Ink panels
    let curCombat = prep.combat;
    let curHp = prep.playerHp;
    let dmgDelta = prep.damageDealtDelta;
    let killsDelta = prep.enemiesKilledDelta;
    const turnLogTexts = [...prep.combat.floatingTexts];

    if (curCombat.phase === 'victory') {
      const winRun: RunState = {
        ...curr,
        hp: curHp,
        combat: curCombat,
        stats: {
          ...curr.stats,
          damageDealt: curr.stats.damageDealt + dmgDelta,
          enemiesDefeated: curr.stats.enemiesDefeated + killsDelta,
        },
      };
      setRun(winRun);
      finishCombatVictory(winRun);
      return;
    }

    const livingIndices = curCombat.enemies
      .map((e, idx) => (e.hp > 0 ? idx : -1))
      .filter((idx) => idx !== -1);

    for (const eIdx of livingIndices) {
      if (curCombat.phase !== 'enemy') break;
      const res = executeEnemyAction(
        curCombat,
        eIdx,
        curHp,
        curr.maxHp,
        curr.relics,
        curr.augments,
        curr.ascension ?? 0
      );
      curCombat = res.combat;
      curHp = res.playerHp;
      dmgDelta += res.damageDealtDelta;
      killsDelta += res.enemiesKilledDelta;
      turnLogTexts.push(...res.combat.floatingTexts);
    }

    if (curCombat.phase === 'defeat') {
      setRun({
        ...curr,
        hp: curHp,
        combat: { ...curCombat, floatingTexts: turnLogTexts.slice(0, 6), shake: false },
        stats: {
          ...curr.stats,
          damageDealt: curr.stats.damageDealt + dmgDelta,
          enemiesDefeated: curr.stats.enemiesDefeated + killsDelta,
        },
      });
      finishCombatDefeat();
      return;
    }

    if (curCombat.phase === 'victory') {
      const winRun: RunState = {
        ...curr,
        hp: curHp,
        combat: { ...curCombat, floatingTexts: turnLogTexts.slice(0, 6), shake: false },
        stats: {
          ...curr.stats,
          damageDealt: curr.stats.damageDealt + dmgDelta,
          enemiesDefeated: curr.stats.enemiesDefeated + killsDelta,
        },
      };
      setRun(winRun);
      finishCombatVictory(winRun);
      return;
    }

    const nextTurnRes = startNextPlayerTurn(curCombat, curHp, curr.augments, curr.maxHp, curr.relics);
    const mergedLogs = [...turnLogTexts, ...nextTurnRes.combat.floatingTexts].slice(-6);
    const finalRun: RunState = {
      ...curr,
      hp: nextTurnRes.playerHp,
      combat: {
        ...nextTurnRes.combat,
        shake: false,
        playerAnim: 'idle',
        enemies: nextTurnRes.combat.enemies.map((e) => ({ ...e, animState: 'idle' })),
        floatingTexts: mergedLogs,
      },
      stats: {
        ...curr.stats,
        damageDealt: curr.stats.damageDealt + dmgDelta,
        enemiesDefeated: curr.stats.enemiesDefeated + killsDelta,
      },
    };
    setRun(finalRun);
    if (finalRun.combat?.phase === 'victory') {
      finishCombatVictory(finalRun);
    }
  }, [finishCombatDefeat, finishCombatVictory]);

  // ======================== REWARD ACTIONS ========================
  const handleClaimGold = useCallback(() => {
    audio.play('gold');
    setRun((curr) => {
      if (!curr || !curr.reward || curr.reward.goldClaimed) return curr;
      return {
        ...curr,
        gold: curr.gold + curr.reward.gold,
        reward: { ...curr.reward, goldClaimed: true },
      };
    });
  }, []);

  const handleClaimRelic = useCallback(() => {
    audio.play('buff');
    setRun((curr) => {
      if (!curr || !curr.reward || !curr.reward.relicId || curr.reward.relicClaimed) return curr;
      return {
        ...curr,
        relics: [...curr.relics, curr.reward.relicId],
        reward: { ...curr.reward, relicClaimed: true },
      };
    });
  }, []);

  const handleClaimPotion = useCallback(() => {
    audio.play('potion');
    setRun((curr) => {
      if (!curr || !curr.reward || !curr.reward.potionId || curr.reward.potionClaimed) return curr;
      const emptyIdx = curr.potions.findIndex((p) => p === null);
      if (emptyIdx === -1) return curr;
      const nextPotions = [...curr.potions];
      nextPotions[emptyIdx] = curr.reward.potionId;
      return {
        ...curr,
        potions: nextPotions,
        reward: { ...curr.reward, potionClaimed: true },
      };
    });
  }, []);

  const handlePickRewardCard = useCallback((card: CardInstance) => {
    audio.play('card_draw');
    setRun((curr) => {
      if (!curr || !curr.reward || curr.reward.cardClaimed) return curr;
      return {
        ...curr,
        deck: [...curr.deck, card],
        reward: { ...curr.reward, cardClaimed: true },
      };
    });
  }, []);

  const handleSkipRewardCard = useCallback(() => {
    audio.play('click');
    setRun((curr) => {
      if (!curr || !curr.reward) return curr;
      return { ...curr, reward: { ...curr.reward, cardClaimed: true } };
    });
  }, []);

  const handleContinueFromReward = useCallback(() => {
    audio.play('click');
    setRun((curr) => {
      if (!curr) return curr;
      if (curr.reward?.isBoss) {
        if ((curr.act ?? 1) < 3) {
          const next = advanceToNextAct(curr);
          if (next.screen === 'AUGMENT') {
            audio.play('hex_appear');
          }
          return next;
        }
        const { records: updatedRecords, newlyUnlockedAscension } = recordRunEnd(
          curr.heroId,
          curr.floor,
          true,
          curr.ascension ?? 0
        );
        setRecords(updatedRecords);
        if (newlyUnlockedAscension !== null) {
          setSelectedAscension(newlyUnlockedAscension);
        }
        return {
          ...curr,
          screen: 'VICTORY',
          reward: null,
          newlyUnlockedAscension,
        };
      }
      return leaveRoom(curr, curr.reward?.isElite ? 'elite' : 'combat');
    });
  }, [leaveRoom]);

  // ======================== CAMPFIRE, SHOP, EVENT, TREASURE ========================
  const handleCampfireRest = useCallback(() => {
    setRun((curr) => {
      if (!curr || curr.campfireDone) return curr;
      audio.play('heal');
      const heal = getCampfireHealAmount(curr);
      return {
        ...curr,
        hp: Math.min(curr.maxHp, curr.hp + heal),
        campfireDone: true,
      };
    });
  }, []);

  const handleBuyShopCard = useCallback((idx: number) => {
    audio.play('gold');
    setRun((curr) => {
      if (!curr || !curr.shop) return curr;
      const item = curr.shop.cards[idx];
      if (!item || item.sold || curr.gold < item.price) return curr;
      const nextCards = curr.shop.cards.map((c, i) => (i === idx ? { ...c, sold: true } : c));
      return {
        ...curr,
        gold: curr.gold - item.price,
        deck: [...curr.deck, item.card],
        shop: { ...curr.shop, cards: nextCards },
      };
    });
  }, []);

  const handleBuyShopRelic = useCallback((idx: number) => {
    audio.play('gold');
    setRun((curr) => {
      if (!curr || !curr.shop) return curr;
      const item = curr.shop.relics[idx];
      if (!item || item.sold || curr.gold < item.price) return curr;
      const nextRelics = curr.shop.relics.map((r, i) => (i === idx ? { ...r, sold: true } : r));
      return {
        ...curr,
        gold: curr.gold - item.price,
        relics: [...curr.relics, item.relicId],
        shop: { ...curr.shop, relics: nextRelics },
      };
    });
  }, []);

  const handleBuyShopPotion = useCallback((idx: number) => {
    audio.play('potion');
    setRun((curr) => {
      if (!curr || !curr.shop) return curr;
      const item = curr.shop.potions[idx];
      const emptySlot = curr.potions.findIndex((p) => p === null);
      if (!item || item.sold || curr.gold < item.price || emptySlot === -1) return curr;
      const nextPotions = [...curr.potions];
      nextPotions[emptySlot] = item.potionId;
      const nextShopPotions = curr.shop.potions.map((p, i) => (i === idx ? { ...p, sold: true } : p));
      return {
        ...curr,
        gold: curr.gold - item.price,
        potions: nextPotions,
        shop: { ...curr.shop, potions: nextShopPotions },
      };
    });
  }, []);

  const handleChooseEvent = useCallback((choiceIndex: number) => {
    const curr = runRef.current;
    if (!curr || !curr.activeEventId) return;
    const ev = EVENT_DEFS.find((e) => e.id === curr.activeEventId);
    if (!ev) return;
    const ch = ev.choices[choiceIndex];
    if (!ch) return;

    const outcome = ch.resolve(curr);
    if (outcome.openDeckPicker) {
      audio.play('click');
      const mode = outcome.openDeckPicker;
      setDeckModal({
        title:
          mode === 'remove'
            ? '移除 1 张卡牌'
            : mode === 'upgrade'
            ? '升级 1 张卡牌'
            : '复制 1 张卡牌',
        cards: curr.deck,
        mode,
        source: 'event',
        eventLog: outcome.log,
      });
      return;
    }

    const nextMaxHp = curr.maxHp + (outcome.maxHpDelta ?? 0);
    const nextHp = Math.max(1, Math.min(nextMaxHp, curr.hp + (outcome.hpDelta ?? 0)));
    let nextGold = Math.max(0, curr.gold + (outcome.goldDelta ?? 0));
    let nextDeck = [...curr.deck];
    const nextRelics = [...curr.relics];
    const nextPotions = [...curr.potions];
    let extraNote = '';

    if (outcome.addRandomRelic) {
      const avail = getCollectibleRelics(nextRelics);
      if (avail.length > 0) {
        const picked = avail[Math.floor(Math.random() * avail.length)];
        nextRelics.push(picked.id);
        extraNote += ` 获得遗物「${picked.name}」。`;
      } else {
        nextGold += 60;
        extraNote += ' 遗物已集齐，改为获得 60 金币。';
      }
      audio.play('buff');
    }

    if (outcome.addRandomRareCard) {
      const rareCards = rollCardChoices(curr.heroId, 1, true);
      if (rareCards[0]) {
        nextDeck.push(rareCards[0]);
        extraNote += ` 获得稀有卡牌「${CARD_DEFS[rareCards[0].defId].name}」。`;
      }
      audio.play('card_draw');
    }

    if (outcome.addRandomPotion) {
      const empty = nextPotions.findIndex((p) => p === null);
      const pid = getRandomPotionId();
      if (empty !== -1) {
        nextPotions[empty] = pid;
        extraNote += ` 获得药水「${POTION_DEFS[pid].name}」。`;
      } else {
        extraNote += ' 但你的药水槽已满。';
      }
      audio.play('potion');
    }

    if (outcome.upgradeRandomCard) {
      const candidates = nextDeck.filter((c) => !c.upgraded && CARD_DEFS[c.defId].type !== 'status');
      if (candidates.length > 0) {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        nextDeck = nextDeck.map((c) => (c.uid === pick.uid ? { ...c, upgraded: true } : c));
        extraNote += ` 「${CARD_DEFS[pick.defId].name}」升级为「${CARD_DEFS[pick.defId].name}+」！`;
      }
      audio.play('buff');
    }

    if ((outcome.hpDelta ?? 0) > 0) audio.play('heal');
    else if ((outcome.goldDelta ?? 0) > 0) audio.play('gold');
    else if ((outcome.hpDelta ?? 0) < 0) audio.play('attack');

    setRun({
      ...curr,
      hp: nextHp,
      maxHp: nextMaxHp,
      gold: nextGold,
      deck: nextDeck,
      relics: nextRelics,
      potions: nextPotions,
      eventResultLog: outcome.log + extraNote,
    });
  }, []);

  const handleClaimTreasure = useCallback(() => {
    audio.play('gold');
    audio.play('buff');
    setRun((curr) => {
      if (!curr || curr.treasureClaimed) return curr;
      return {
        ...curr,
        gold: curr.gold + curr.treasureGold,
        relics: curr.treasureRelicId ? [...curr.relics, curr.treasureRelicId] : curr.relics,
        treasureClaimed: true,
      };
    });
  }, []);

  const handleDeckModalSelect = useCallback(
    (card: CardInstance) => {
      if (!deckModal) return;
      const { mode, source, eventLog, remaining } = deckModal;

      if (mode === 'upgrade') {
        audio.play('buff');
        setRun((curr) => {
          if (!curr) return curr;
          let nextDeck = curr.deck.map((c) => (c.uid === card.uid ? { ...c, upgraded: true } : c));
          if (
            source === 'campfire' &&
            getActiveAugmentDefs(curr.augments).some((a) => a.effect.campfireExtraUpgrade)
          ) {
            const extraCandidates = nextDeck.filter(
              (c) => !c.upgraded && CARD_DEFS[c.defId].type !== 'status'
            );
            if (extraCandidates.length > 0) {
              const extraPick = extraCandidates[Math.floor(Math.random() * extraCandidates.length)];
              nextDeck = nextDeck.map((c) => (c.uid === extraPick.uid ? { ...c, upgraded: true } : c));
            }
          }
          return {
            ...curr,
            deck: nextDeck,
            campfireDone: source === 'campfire' ? true : curr.campfireDone,
            eventResultLog:
              source === 'event' ? `${eventLog ?? ''} 已升级「${CARD_DEFS[card.defId].name}+」。` : curr.eventResultLog,
          };
        });
        setDeckModal(null);
      } else if (mode === 'remove') {
        audio.play('erase');
        let nextDeckSnapshot: CardInstance[] = [];
        setRun((curr) => {
          if (!curr) return curr;
          const filtered = curr.deck.filter((c) => c.uid !== card.uid);
          nextDeckSnapshot = filtered;
          return {
            ...curr,
            gold: source === 'shop' && curr.shop ? curr.gold - curr.shop.removePrice : curr.gold,
            deck: filtered,
            shop: source === 'shop' && curr.shop ? { ...curr.shop, removeUsed: true } : curr.shop,
            eventResultLog:
              source === 'event' ? `${eventLog ?? ''} 已永久移除「${CARD_DEFS[card.defId].name}」。` : curr.eventResultLog,
          };
        });
        const nextRem = (remaining ?? 1) - 1;
        if (source === 'augment' && nextRem > 0) {
          const updatedCards = (runRef.current?.deck ?? nextDeckSnapshot).filter((c) => c.uid !== card.uid);
          setDeckModal({
            ...deckModal,
            title: `${deckModal.title.split('：')[0]}：永久移除卡牌（剩余 ${nextRem} 张）`,
            cards: updatedCards,
            remaining: nextRem,
          });
        } else {
          setDeckModal(null);
        }
      } else if (mode === 'duplicate') {
        audio.play('card_draw');
        setRun((curr) => {
          if (!curr) return curr;
          const copy = createCardInstance(card.defId, card.upgraded);
          return {
            ...curr,
            deck: [...curr.deck, copy],
            eventResultLog:
              source === 'event'
                ? `${eventLog ?? ''} 已拓印「${CARD_DEFS[card.defId].name}${card.upgraded ? '+' : ''}」。`
                : curr.eventResultLog,
          };
        });
        setDeckModal(null);
      }
    },
    [deckModal]
  );

  // ======================== RENDER ========================
  if (!run) {
    return (
      <div className="w-full h-full theme-eink">
        <TitleScreen
          selectedHero={selectedHero}
          selectedAscension={selectedAscension}
          hextechConfig={hextechConfig}
          onSelectHero={(id) => {
            audio.play('click');
            setSelectedHero(id);
            const maxForHero = records.unlockedAscensionByHero?.[id] ?? 0;
            setSelectedAscension((prev) => Math.min(prev, maxForHero));
          }}
          onSelectAscension={(lv) => {
            audio.play('click');
            setSelectedAscension(lv);
          }}
          onStartRun={handleStartRun}
          hasSavedRun={!!savedRunPreview}
          onResumeRun={handleResumeSavedRun}
          records={records}
          onOpenHextechConfig={() => {
            audio.play('click');
            setShowHextechConfig(true);
          }}
          onOpenCodex={() => {
            audio.play('click');
            setShowCodex(true);
          }}
        />
        {showHextechConfig && (
          <HextechConfigModal
            config={hextechConfig}
            onSave={handleSaveHextechConfig}
            onClose={() => setShowHextechConfig(false)}
          />
        )}
        {showCodex && <AugmentCodexModal onClose={() => setShowCodex(false)} />}
        {einkFlash && <div className="fixed inset-0 z-[200] bg-black pointer-events-none" />}
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col overflow-hidden theme-eink">
      <TopHud
        run={run}
        onEinkRefresh={handleEinkRefresh}
        onOpenDeck={() => {
          audio.play('card_draw');
          setDeckModal({
            title: `牌组（${run.deck.length}）`,
            cards: run.deck,
            mode: 'view',
            source: 'hud',
          });
        }}
        onOpenPause={() => {
          audio.play('click');
          setPaused(true);
        }}
        onSelectPotion={handleSelectPotion}
        onDiscardPotion={handleDiscardPotion}
      />

      <main className="flex-1 min-h-0 relative overflow-hidden">
        {run.screen === 'AUGMENT' && run.augmentOffer && (
          <AugmentSelectView
            offer={run.augmentOffer}
            ownedCount={run.augments.length}
            onSelectAugment={handleSelectAugment}
            onRerollSlot={handleRerollAugmentSlot}
            onOpenCodex={() => {
              audio.play('click');
              setShowCodex(true);
            }}
          />
        )}

        {run.screen === 'MAP' && (
          <SpireMapView
            act={run.act ?? 1}
            map={run.map}
            currentNodeId={run.currentNodeId}
            currentFloor={run.actFloor ?? 0}
            scheduledAugmentFloors={run.hextechConfig?.customFloors ?? []}
            onSelectNode={handleSelectMapNode}
          />
        )}

        {run.screen === 'COMBAT' && run.combat && (
          <CombatView
            run={run}
            combat={run.combat}
            onSelectCard={handleSelectCard}
            onPlayCard={handlePlayCard}
            onUsePotionOnEnemy={handleUsePotionOnEnemy}
            onCancelTargeting={handleCancelTargeting}
            onResolveChoice={handleResolvePendingChoice}
            onEndTurn={handleEndTurn}
            onCardHoverSfx={() => audio.play('card_hover')}
            onInspectPile={(pile) => {
              audio.play('card_draw');
              const mapTitle = { draw: '抽牌堆', discard: '弃牌堆', exhaust: '擦除堆' };
              const cards =
                pile === 'draw'
                  ? [...run.combat!.drawPile]
                  : pile === 'discard'
                  ? [...run.combat!.discardPile]
                  : [...run.combat!.exhaustPile];
              setDeckModal({
                title: `${mapTitle[pile]}（${cards.length}）`,
                cards,
                mode: 'view',
                source: 'pile',
              });
            }}
          />
        )}

        {run.screen === 'REWARD' && run.reward && (
          <RewardView
            act={run.act ?? 1}
            reward={run.reward}
            augments={run.augments}
            hasEmptyPotionSlot={run.potions.some((p) => p === null)}
            onClaimGold={handleClaimGold}
            onClaimRelic={handleClaimRelic}
            onClaimPotion={handleClaimPotion}
            onPickCard={handlePickRewardCard}
            onSkipCard={handleSkipRewardCard}
            onContinue={handleContinueFromReward}
          />
        )}

        {run.screen === 'CAMPFIRE' && (
          <CampfireView
            run={run}
            onRest={handleCampfireRest}
            onOpenUpgradePicker={() => {
              audio.play('click');
              setDeckModal({
                title: '升级 1 张卡牌',
                cards: run.deck,
                mode: 'upgrade',
                source: 'campfire',
              });
            }}
            onLeave={() => {
              audio.play('click');
              setRun((curr) => (curr ? leaveRoom(curr, 'campfire') : curr));
            }}
          />
        )}

        {run.screen === 'SHOP' && run.shop && (
          <ShopView
            run={run}
            shop={run.shop}
            onBuyCard={handleBuyShopCard}
            onBuyRelic={handleBuyShopRelic}
            onBuyPotion={handleBuyShopPotion}
            onOpenRemoveCard={() => {
              audio.play('click');
              setDeckModal({
                title: `移除卡牌（${run.shop!.removePrice}G）`,
                cards: run.deck,
                mode: 'remove',
                source: 'shop',
              });
            }}
            onLeave={() => {
              audio.play('click');
              setRun((curr) => (curr ? leaveRoom(curr, 'shop') : curr));
            }}
          />
        )}

        {run.screen === 'EVENT' && (
          <EventView
            run={run}
            onChooseEvent={handleChooseEvent}
            onLeave={() => {
              audio.play('click');
              setRun((curr) => (curr ? leaveRoom(curr, 'event') : curr));
            }}
          />
        )}

        {run.screen === 'TREASURE' && (
          <TreasureView
            run={run}
            onClaimTreasure={handleClaimTreasure}
            onLeave={() => {
              audio.play('click');
              setRun((curr) => (curr ? leaveRoom(curr, 'treasure') : curr));
            }}
          />
        )}

        {(run.screen === 'VICTORY' || run.screen === 'GAME_OVER') && (
          <EndRunModal
            run={run}
            victory={run.screen === 'VICTORY'}
            onPlayAgain={() => handleStartRun(run.heroId, run.newlyUnlockedAscension ?? run.ascension ?? 0)}
            onReturnTitle={handleReturnTitle}
          />
        )}
      </main>

      {/* Modals */}
      {deckModal && (
        <DeckModal
          title={deckModal.title}
          cards={deckModal.cards}
          mode={deckModal.mode}
          onSelectCard={deckModal.mode !== 'view' ? handleDeckModalSelect : undefined}
          onClose={() => setDeckModal(null)}
        />
      )}

      {paused && (
        <PauseModal
          muted={muted}
          onToggleMute={handleToggleMute}
          onEinkRefresh={handleEinkRefresh}
          onResume={() => setPaused(false)}
          onRestartSameHero={() => handleStartRun(run.heroId, run.ascension ?? 0)}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {showCodex && (
        <AugmentCodexModal ownedAugments={run.augments} onClose={() => setShowCodex(false)} />
      )}

      {einkFlash && <div className="fixed inset-0 z-[200] bg-black pointer-events-none" />}
    </div>
  );
}
