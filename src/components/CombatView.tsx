import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ACT_META } from '../game/data/ascension';
import { CARD_DEFS, getCardValues, HEROES } from '../game/data/cards';
import { POTION_DEFS } from '../game/data/potions';
import { getCardEffectiveCost, getEnemyIntentDamage } from '../game/engine';
import { CombatState, EnemyInstance, RunState, StatusType } from '../game/types';
import { CardView } from './CardView';
import { AnimeEnemyPortrait, AnimeHeroPortrait } from './AnimeCharacterArt';
import { STATUS_META } from './SketchSprites';

interface CombatViewProps {
  run: RunState;
  combat: CombatState;
  onSelectCard: (uid: string | null) => void;
  onPlayCard: (uid: string, targetEnemyUid?: string) => void;
  onUsePotionOnEnemy: (slotIdx: number, targetEnemyUid: string) => void;
  onCancelTargeting: () => void;
  onResolveChoice: (cardUid: string) => void;
  onEndTurn: () => void;
  onInspectPile: (pile: 'draw' | 'discard' | 'exhaust') => void;
  onCardHoverSfx: () => void;
}

const StatusRow: React.FC<{
  statuses: Partial<Record<StatusType, number>>;
  onTapStatus: (key: StatusType, val: number) => void;
}> = ({ statuses, onTapStatus }) => {
  const entries = Object.entries(statuses).filter(([, v]) => typeof v === 'number' && v !== 0) as [
    StatusType,
    number
  ][];
  if (entries.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {entries.map(([key, val]) => {
        const meta = STATUS_META[key];
        if (!meta) return null;
        return (
          <button
            key={key}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTapStatus(key, val);
            }}
            className="min-h-[26px] px-1.5 py-0.5 border border-black bg-[#D4D4D4]/60 text-black text-[11px] font-mono-num font-bold cursor-pointer whitespace-nowrap"
          >
            {meta.label} {val}
          </button>
        );
      })}
    </div>
  );
};

const IntentDisplay: React.FC<{
  enemy: EnemyInstance;
  playerStatuses: CombatState['playerStatuses'];
  augments: string[];
  ascension: number;
}> = ({ enemy, playerStatuses, augments, ascension }) => {
  const intent = enemy.intent;
  const liveDmg = getEnemyIntentDamage(enemy, playerStatuses, augments, ascension);
  const hits = intent.hits ?? 1;

  return (
    <div className="flex flex-wrap items-center gap-1 text-xs font-mono-num whitespace-nowrap">
      {liveDmg !== null && (
        <span className="px-1.5 py-0.5 bg-black text-white font-bold">
          攻{liveDmg}
          {hits > 1 ? `×${hits}` : ''}
        </span>
      )}
      {intent.block && (
        <span className="px-1.5 py-0.5 border border-black bg-[#D4D4D4] text-black font-bold">
          防{intent.block}
        </span>
      )}
      {intent.healSelf && (
        <span className="px-1.5 py-0.5 border border-black bg-white text-black font-bold">
          +{intent.healSelf}
        </span>
      )}
      {intent.buffAllies && (
        <span className="px-1.5 py-0.5 border border-black bg-white text-black font-bold">群增</span>
      )}
      {intent.statusSelf && (
        <span className="px-1.5 py-0.5 border border-black bg-white text-black font-bold">强化</span>
      )}
      {intent.statusPlayer && (
        <span className="px-1.5 py-0.5 border border-dashed border-black bg-white text-black font-bold">减益</span>
      )}
      {intent.addStatusCard && (
        <span className="px-1.5 py-0.5 border border-dashed border-black bg-white text-black font-bold">塞牌</span>
      )}
    </div>
  );
};

export const CombatView: React.FC<CombatViewProps> = ({
  run,
  combat,
  onSelectCard,
  onPlayCard,
  onUsePotionOnEnemy,
  onCancelTargeting,
  onResolveChoice,
  onEndTurn,
  onInspectPile,
}) => {
  const [inspectedStatus, setInspectedStatus] = useState<{ key: StatusType; val: number } | null>(null);
  const handScrollRef = useRef<HTMLDivElement | null>(null);
  const hero = HEROES[run.heroId];
  const aliveEnemies = combat.enemies.filter((e) => e.hp > 0);

  const selectedCard = combat.selectedCardUid
    ? combat.hand.find((c) => c.uid === combat.selectedCardUid) ?? null
    : null;
  const selectedCardDef = selectedCard ? CARD_DEFS[selectedCard.defId] : null;
  const selectedPotion =
    combat.selectedPotionIndex !== null && run.potions[combat.selectedPotionIndex]
      ? POTION_DEFS[run.potions[combat.selectedPotionIndex]!]
      : null;

  const isTargetingEnemy =
    (selectedCardDef && selectedCardDef.target === 'enemy') ||
    (selectedPotion && selectedPotion.target === 'enemy');

  const previewEnemy = aliveEnemies.length === 1 ? aliveEnemies[0] : null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (combat.phase !== 'player' || combat.pendingChoice) return;
      if (e.key === 'Escape') {
        if (combat.selectedCardUid || combat.selectedPotionIndex !== null) {
          e.preventDefault();
          onCancelTargeting();
        }
        return;
      }
      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        onEndTurn();
        return;
      }
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= 9) {
        const card = combat.hand[num - 1];
        if (!card) return;
        const def = CARD_DEFS[card.defId];
        const v = getCardValues(def, card.upgraded);
        const cost = getCardEffectiveCost(card);
        if (v.unplayable || cost < 0 || cost > combat.energy) return;
        if (def.target === 'enemy' && aliveEnemies.length > 1) {
          onSelectCard(combat.selectedCardUid === card.uid ? null : card.uid);
        } else {
          onPlayCard(card.uid, aliveEnemies[0]?.uid);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [combat, aliveEnemies, onCancelTargeting, onEndTurn, onPlayCard, onSelectCard]);

  const handleCardClick = (cardUid: string) => {
    if (combat.phase !== 'player' || combat.pendingChoice) return;
    const card = combat.hand.find((c) => c.uid === cardUid);
    if (!card) return;
    const def = CARD_DEFS[card.defId];
    const cost = getCardEffectiveCost(card);
    if (cost < 0 || cost > combat.energy) return;

    if (def.target === 'enemy') {
      if (aliveEnemies.length === 1) {
        onPlayCard(cardUid, aliveEnemies[0].uid);
      } else {
        onSelectCard(combat.selectedCardUid === cardUid ? null : cardUid);
      }
    } else {
      onPlayCard(cardUid);
    }
  };

  const handleEnemyClick = (enemy: EnemyInstance) => {
    if (enemy.hp <= 0 || combat.phase !== 'player' || combat.pendingChoice) return;
    if (combat.selectedPotionIndex !== null && selectedPotion?.target === 'enemy') {
      onUsePotionOnEnemy(combat.selectedPotionIndex, enemy.uid);
      return;
    }
    if (selectedCard && selectedCardDef?.target === 'enemy') {
      onPlayCard(selectedCard.uid, enemy.uid);
    }
  };

  const handleTapStatus = (key: StatusType, val: number) => {
    setInspectedStatus((prev) => (prev && prev.key === key ? null : { key, val }));
  };

  const scrollHand = (dir: 'up' | 'down') => {
    const el = handScrollRef.current;
    if (!el) return;
    el.scrollBy({ top: dir === 'up' ? -156 : 156, behavior: 'auto' });
  };

  const playerHpPct = Math.max(0, Math.min(100, Math.round((run.hp / run.maxHp) * 100)));
  const latestLogs = combat.floatingTexts.slice(0, 5).map((f) => f.text).join(' · ');

  return (
    <div className="relative w-full h-full bg-white text-black flex flex-col overflow-hidden select-none">
      {/* Upper Battle Arena */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-2.5">
        <div className="max-w-4xl mx-auto space-y-2.5">
          {/* Compact Turn & Battle Report Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b-2 border-black text-xs font-mono-num font-bold">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>
                {ACT_META[run.act ?? 1].shortTitle} ·{' '}
                {combat.encounterType === 'boss'
                  ? 'BOSS'
                  : combat.encounterType === 'elite'
                  ? '精英'
                  : '战斗'}
              </span>
              <span>/</span>
              <span>T{combat.turn}</span>
              {run.augments.includes('hex_double_echo') &&
                combat.cardsPlayedThisTurn === 0 &&
                combat.phase === 'player' && (
                  <span className="px-1.5 py-0.5 bg-black text-white text-[11px]">回响</span>
                )}
              {run.augments.includes('hex_war_frenzy') && (
                <span className="px-1.5 py-0.5 border border-black text-[11px]">
                  狂潮 {combat.cardsPlayedThisCombat % 5}/5
                </span>
              )}
            </div>

            {latestLogs && !isTargetingEnemy && (
              <div className="text-xs font-mono-num font-bold text-[#666666] truncate max-w-full">
                {latestLogs}
              </div>
            )}
          </div>

          {/* Compact Targeting Bar */}
          {isTargetingEnemy && (
            <div className="px-3 py-2 border-2 border-black bg-black text-white flex items-center justify-between gap-2 text-xs font-bold">
              <span>目标：{selectedPotion ? selectedPotion.name : selectedCardDef?.name}</span>
              <button
                type="button"
                onClick={onCancelTargeting}
                className="min-h-[32px] px-3 py-0.5 bg-white text-black font-bold cursor-pointer shrink-0"
              >
                取消
              </button>
            </div>
          )}

          {/* Tap Status Detail */}
          {inspectedStatus && STATUS_META[inspectedStatus.key] && (
            <div className="px-2.5 py-1.5 border-2 border-black bg-[#D4D4D4]/40 flex items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold">
                  {STATUS_META[inspectedStatus.key].label} {inspectedStatus.val}：
                </span>
                <span>{STATUS_META[inspectedStatus.key].desc}</span>
              </div>
              <button
                type="button"
                onClick={() => setInspectedStatus(null)}
                className="px-2 py-0.5 border border-black bg-white font-bold shrink-0 cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {/* Player & Enemies Anime Cards */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start">
            {/* Player Unit Card */}
            <div className="md:col-span-5 sketch-box-sm p-2.5">
              <div className="flex items-start gap-2.5">
                <AnimeHeroPortrait
                  heroId={run.heroId}
                  className="w-16 h-16 shrink-0 border-2 border-black"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-bold truncate">{hero.name}</span>
                    <div className="flex items-center gap-1.5 font-mono-num text-xs font-bold shrink-0">
                      {combat.playerBlock > 0 && (
                        <span className="px-1.5 py-0.5 bg-black text-white">甲{combat.playerBlock}</span>
                      )}
                      <span>
                        {run.hp}/{run.maxHp}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full bg-white border-2 border-black overflow-hidden">
                    <div className="h-full bg-black" style={{ width: `${playerHpPct}%` }} />
                  </div>
                  <StatusRow statuses={combat.playerStatuses} onTapStatus={handleTapStatus} />
                </div>
              </div>
            </div>

            {/* Enemies Stack */}
            <div className="md:col-span-7 space-y-2">
              {combat.enemies.map((enemy) => {
                const dead = enemy.hp <= 0;
                const hpPct = Math.max(0, Math.min(100, Math.round((enemy.hp / enemy.maxHp) * 100)));
                const canTarget = !dead && isTargetingEnemy;

                return (
                  <div
                    key={enemy.uid}
                    onClick={() => canTarget && handleEnemyClick(enemy)}
                    className={[
                      'p-2.5 border-2',
                      dead
                        ? 'border-dashed border-[#666666] bg-white text-[#666666] pointer-events-none'
                        : canTarget
                        ? 'border-black ring-2 ring-black bg-[#D4D4D4]/30 cursor-pointer shadow-[2px_2px_0_#000000]'
                        : 'border-black bg-white shadow-[2px_2px_0_#000000]',
                    ].join(' ')}
                  >
                    <div className="flex items-start gap-2.5">
                      <AnimeEnemyPortrait
                        sprite={enemy.sprite}
                        dead={dead}
                        className={[
                          'w-16 h-16 shrink-0 border-2',
                          dead
                            ? 'border-dashed border-[#666666]'
                            : enemy.tier === 'boss'
                            ? 'border-black ring-2 ring-black'
                            : 'border-black',
                        ].join(' ')}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-sm font-bold truncate">{enemy.name}</span>
                            {enemy.tier !== 'normal' && !dead && (
                              <span className="px-1 py-0.5 border border-black text-[10px] font-mono-num font-bold">
                                {enemy.tier === 'boss' ? 'BOSS' : '精英'}
                              </span>
                            )}
                            {canTarget && (
                              <span className="px-1.5 py-0.5 bg-black text-white text-[10px] font-bold">
                                点选
                              </span>
                            )}
                          </div>

                          {!dead && (
                            <IntentDisplay
                              enemy={enemy}
                              playerStatuses={combat.playerStatuses}
                              augments={run.augments}
                              ascension={run.ascension ?? 0}
                            />
                          )}
                        </div>

                        <div className="mt-1.5 flex items-center gap-2 font-mono-num text-xs font-bold">
                          <div className="flex-1 h-2.5 bg-white border-2 border-black overflow-hidden">
                            <div
                              className={`h-full ${dead ? 'bg-[#666666]' : 'bg-black'}`}
                              style={{ width: `${hpPct}%` }}
                            />
                          </div>
                          {enemy.block > 0 && !dead && (
                            <span className="px-1.5 py-0.5 bg-[#D4D4D4] border border-black text-[11px]">
                              甲{enemy.block}
                            </span>
                          )}
                          <span className="shrink-0">
                            {dead ? '阵亡' : `${enemy.hp}/${enemy.maxHp}`}
                          </span>
                        </div>

                        {!dead && <StatusRow statuses={enemy.statuses} onTapStatus={handleTapStatus} />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Dock: Controls + Pixel Card Hand */}
      <div className="shrink-0 border-t-2 border-black bg-white px-2.5 sm:px-5 pt-2 pb-safe">
        <div className="max-w-5xl mx-auto">
          {/* Action Control Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-xs font-bold">
              <span className="min-h-[38px] px-2.5 py-1 bg-black text-white border-2 border-black flex items-center">
                能量 {combat.energy}/{combat.maxEnergy}
              </span>
              <button
                type="button"
                onClick={() => onInspectPile('draw')}
                className="min-h-[38px] px-2 py-1 border-2 border-black bg-white text-black cursor-pointer"
              >
                抽{combat.drawPile.length}
              </button>
              <button
                type="button"
                onClick={() => onInspectPile('discard')}
                className="min-h-[38px] px-2 py-1 border-2 border-black bg-white text-black cursor-pointer"
              >
                弃{combat.discardPile.length}
              </button>
              {combat.exhaustPile.length > 0 && (
                <button
                  type="button"
                  onClick={() => onInspectPile('exhaust')}
                  className="min-h-[38px] px-2 py-1 border-2 border-black bg-white text-black cursor-pointer"
                >
                  擦{combat.exhaustPile.length}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {combat.hand.length > 4 && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollHand('up')}
                    aria-label="手牌上翻"
                    className="min-w-[38px] min-h-[38px] border-2 border-black bg-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollHand('down')}
                    aria-label="手牌下翻"
                    className="min-w-[38px] min-h-[38px] border-2 border-black bg-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={combat.phase !== 'player' || !!combat.pendingChoice}
                onClick={onEndTurn}
                className="sketch-btn min-h-[42px] px-4 py-1.5 bg-black text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                结束回合
              </button>
            </div>
          </div>

          {/* Hand Cards Grid */}
          <div
            ref={handScrollRef}
            className="max-h-[42dvh] sm:max-h-[250px] overflow-y-auto pb-2.5 flex flex-wrap justify-start sm:justify-center gap-2"
          >
            {combat.hand.map((card, idx) => {
              const def = CARD_DEFS[card.defId];
              const v = getCardValues(def, card.upgraded);
              const effCost = getCardEffectiveCost(card);
              const playable =
                combat.phase === 'player' &&
                !combat.pendingChoice &&
                !v.unplayable &&
                effCost >= 0 &&
                effCost <= combat.energy;

              return (
                <CardView
                  key={card.uid}
                  card={card}
                  combat={combat}
                  relics={run.relics}
                  augments={run.augments}
                  runInfo={{ hp: run.hp, maxHp: run.maxHp, gold: run.gold }}
                  hoveredEnemy={previewEnemy}
                  playable={playable}
                  selected={combat.selectedCardUid === card.uid}
                  hotkey={idx < 9 ? idx + 1 : undefined}
                  onClick={() => handleCardClick(card.uid)}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Pending Card Choice Overlay */}
      {combat.pendingChoice && (
        <div className="fixed inset-0 z-50 bg-white/95 flex items-center justify-center p-3 sm:p-6">
          <div className="sketch-box max-w-4xl w-full max-h-[85dvh] flex flex-col overflow-hidden p-4 sm:p-5">
            <h3 className="text-base font-bold text-black text-center pb-3 border-b-2 border-black">
              {combat.pendingChoice.prompt}
            </h3>
            <div className="mt-4 flex-1 overflow-y-auto flex flex-wrap justify-center gap-2.5">
              {(combat.pendingChoice.mode === 'exhume' ? combat.exhaustPile : combat.hand).map((c) => (
                <CardView
                  key={c.uid}
                  card={c}
                  compact
                  playable
                  onClick={() => onResolveChoice(c.uid)}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
