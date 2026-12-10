import React, { useState } from 'react';
import { getActiveAugmentDefs } from '../game/data/augments';
import { CARD_DEFS } from '../game/data/cards';
import { EVENT_DEFS } from '../game/data/events';
import { POTION_DEFS } from '../game/data/potions';
import { RELIC_DEFS } from '../game/data/relics';
import { getCampfireHealAmount, getShopPriceMult } from '../game/engine';
import { CardInstance, RewardState, RunState, ShopState } from '../game/types';
import { CardView } from './CardView';
import { PixelCampfireArt, PixelPotionIcon, PixelRelicIcon, PixelTreasureArt } from './PixelSprites';

// ===================== 1. REWARD VIEW =====================
interface RewardViewProps {
  act: 1 | 2 | 3;
  reward: RewardState;
  augments: string[];
  hasEmptyPotionSlot: boolean;
  onClaimGold: () => void;
  onClaimRelic: () => void;
  onClaimPotion: () => void;
  onPickCard: (card: CardInstance) => void;
  onSkipCard: () => void;
  onContinue: () => void;
}

export const RewardView: React.FC<RewardViewProps> = ({
  act,
  reward,
  augments,
  hasEmptyPotionSlot,
  onClaimGold,
  onClaimRelic,
  onClaimPotion,
  onPickCard,
  onSkipCard,
  onContinue,
}) => {
  const [showCards, setShowCards] = useState(false);
  const relic = reward.relicId ? RELIC_DEFS[reward.relicId] : null;
  const potion = reward.potionId ? POTION_DEFS[reward.potionId] : null;
  const forceUpgraded = getActiveAugmentDefs(augments).some((a) => a.effect.forceUpgradedRewards);

  return (
    <div className="w-full h-full flex items-center justify-center p-4 sm:p-6 overflow-y-auto pb-safe bg-white text-black">
      <div className="sketch-box max-w-2xl w-full p-5 sm:p-6">
        <div className="flex items-baseline justify-between gap-3 border-b-2 border-black pb-2.5">
          <h2 className="text-xl sm:text-2xl font-bold text-black">
            {reward.isBoss ? (act < 3 ? `第 ${act} 幕 BOSS 战利品` : '终局战利品') : '战利品'}
          </h2>
          <span className="text-xs font-mono-num font-bold text-[#666666]">CLEAR</span>
        </div>

        {!showCards ? (
          <div className="mt-4 space-y-2.5">
            {!reward.goldClaimed && (
              <button
                type="button"
                onClick={onClaimGold}
                className="w-full min-h-[46px] sketch-btn bg-white px-4 py-2.5 flex items-center justify-between cursor-pointer"
              >
                <span className="font-bold text-sm">金币</span>
                <span className="font-mono-num text-sm font-bold">+{reward.gold}G</span>
              </button>
            )}

            {relic && !reward.relicClaimed && (
              <button
                type="button"
                onClick={onClaimRelic}
                className="w-full min-h-[52px] sketch-btn bg-white px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 border-2 border-black bg-[#D4D4D4] flex items-center justify-center shrink-0">
                    <PixelRelicIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm">{relic.name}</div>
                    <div className="text-xs text-[#666666] truncate">{relic.description}</div>
                  </div>
                </div>
                <span className="text-xs font-bold shrink-0">拾取</span>
              </button>
            )}

            {potion && !reward.potionClaimed && (
              <button
                type="button"
                disabled={!hasEmptyPotionSlot}
                onClick={onClaimPotion}
                className="w-full min-h-[52px] sketch-btn bg-white px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 border-2 border-black bg-[#D4D4D4] flex items-center justify-center shrink-0">
                    <PixelPotionIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm">{potion.name}</div>
                    <div className="text-xs text-[#666666] truncate">{potion.description}</div>
                  </div>
                </div>
                <span className="text-xs font-bold shrink-0">
                  {hasEmptyPotionSlot ? '拾取' : '槽满'}
                </span>
              </button>
            )}

            {!reward.cardClaimed && reward.cards.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCards(true)}
                className="w-full min-h-[48px] sketch-btn bg-[#D4D4D4] px-4 py-2.5 flex items-center justify-between cursor-pointer"
              >
                <span className="font-bold text-sm">
                  选牌（{reward.cards.length} 选 1{forceUpgraded ? ' · +' : ''}）
                </span>
                <span className="text-xs font-bold">展开 →</span>
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold font-mono-num">{reward.cards.length} 选 1</span>
              <button
                type="button"
                onClick={() => {
                  onSkipCard();
                  setShowCards(false);
                }}
                className="min-h-[34px] px-3 py-1 border border-black text-xs font-bold cursor-pointer"
              >
                跳过
              </button>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              {reward.cards.map((c) => (
                <CardView
                  key={c.uid}
                  card={c}
                  playable
                  onClick={() => {
                    onPickCard(c);
                    setShowCards(false);
                  }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 pt-3.5 border-t-2 border-black flex justify-end">
          <button
            type="button"
            onClick={onContinue}
            className="sketch-btn min-h-[44px] bg-black text-white px-6 py-2 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {reward.isBoss ? (act < 3 ? `进入第 ${act + 1} 幕 →` : '通关结算 →') : '继续 →'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ===================== 2. CAMPFIRE VIEW =====================
interface CampfireViewProps {
  run: RunState;
  onRest: () => void;
  onOpenUpgradePicker: () => void;
  onLeave: () => void;
}

export const CampfireView: React.FC<CampfireViewProps> = ({
  run,
  onRest,
  onOpenUpgradePicker,
  onLeave,
}) => {
  const activeAugs = getActiveAugmentDefs(run.augments);
  const healAmt = getCampfireHealAmount(run);
  const hasDoubleUpgrade = activeAugs.some((a) => a.effect.campfireExtraUpgrade);
  const hasUpgradeable = run.deck.some((c) => !c.upgraded && CARD_DEFS[c.defId].type !== 'status');

  return (
    <div className="w-full h-full flex items-center justify-center p-4 sm:p-6 overflow-y-auto pb-safe bg-white text-black">
      <div className="sketch-box max-w-xl w-full p-5 sm:p-7 text-center">
        <div className="w-20 h-20 mx-auto border-2 border-black bg-[#D4D4D4] flex items-center justify-center">
          <PixelCampfireArt className="w-16 h-16" />
        </div>

        <h2 className="text-2xl font-bold text-black mt-3">篝火休整</h2>

        {!run.campfireDone ? (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onRest}
              className="sketch-btn min-h-[72px] bg-white p-4 text-left cursor-pointer"
            >
              <div className="text-base font-bold">休息</div>
              <div className="mt-1 font-mono-num text-xs font-bold text-[#666666]">+{healAmt} HP</div>
            </button>

            <button
              type="button"
              disabled={!hasUpgradeable}
              onClick={onOpenUpgradePicker}
              className="sketch-btn min-h-[72px] bg-white p-4 text-left cursor-pointer"
            >
              <div className="text-base font-bold">
                升级卡牌{hasDoubleUpgrade ? ' ×2' : ''}
              </div>
              <div className="mt-1 text-xs font-bold text-[#666666]">
                {hasUpgradeable ? '选择 1 张永久强化' : '无可升级卡牌'}
              </div>
            </button>
          </div>
        ) : (
          <div className="mt-5">
            <button
              type="button"
              onClick={onLeave}
              className="sketch-btn min-h-[44px] bg-black text-white px-7 py-2 text-sm font-bold cursor-pointer"
            >
              继续 →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ===================== 3. SHOP VIEW =====================
interface ShopViewProps {
  run: RunState;
  shop: ShopState;
  onBuyCard: (index: number) => void;
  onBuyRelic: (index: number) => void;
  onBuyPotion: (index: number) => void;
  onOpenRemoveCard: () => void;
  onLeave: () => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  run,
  shop,
  onBuyCard,
  onBuyRelic,
  onBuyPotion,
  onOpenRemoveCard,
  onLeave,
}) => {
  const hasEmptyPotion = run.potions.some((p) => p === null);
  const pricePct = Math.round(getShopPriceMult(run.augments, run.ascension ?? 0) * 100);

  return (
    <div className="w-full h-full overflow-y-auto p-3.5 sm:p-6 pb-safe bg-white text-black">
      <div className="max-w-5xl mx-auto sketch-box p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-black">
          <div className="flex items-baseline gap-2">
            <h2 className="text-xl sm:text-2xl font-bold">商店</h2>
            {pricePct !== 100 && (
              <span className="font-mono-num text-xs font-bold text-[#666666]">价格 {pricePct}%</span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-sm font-bold">G {run.gold}</span>
            <button
              type="button"
              onClick={onLeave}
              className="sketch-btn min-h-[40px] bg-black text-white px-4 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              离开 →
            </button>
          </div>
        </div>

        {/* Cards Shelf */}
        <div className="mt-4">
          <div className="text-xs font-bold text-[#666666] mb-2.5">卡牌</div>
          <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start">
            {shop.cards.map((item, idx) => {
              const canAfford = run.gold >= item.price && !item.sold;
              return (
                <div
                  key={item.card.uid}
                  className="w-[calc(50%-6px)] sm:w-auto flex flex-col items-center gap-1.5"
                >
                  <div className={`w-full sm:w-auto flex justify-center ${item.sold ? 'opacity-25 pointer-events-none' : ''}`}>
                    <CardView
                      card={item.card}
                      compact
                      playable={canAfford}
                      onClick={() => canAfford && onBuyCard(idx)}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyCard(idx)}
                    className="sketch-btn min-h-[34px] bg-white px-3 py-1 text-xs font-mono-num font-bold cursor-pointer whitespace-nowrap"
                  >
                    {item.sold ? '售罄' : `${item.price}G`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Relics, Potions, Card Removal */}
        <div className="mt-5 pt-4 border-t-2 border-black grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Relics */}
          <div>
            <div className="text-xs font-bold text-[#666666] mb-2">遗物</div>
            <div className="space-y-2">
              {shop.relics.map((item, idx) => {
                const relic = RELIC_DEFS[item.relicId];
                const canAfford = run.gold >= item.price && !item.sold;
                return (
                  <button
                    key={item.relicId}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyRelic(idx)}
                    className="w-full sketch-btn bg-white p-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <PixelRelicIcon className="w-5 h-5" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{relic.name}</div>
                        <div className="text-[11px] text-[#666666] line-clamp-2">{relic.description}</div>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold shrink-0">
                      {item.sold ? '已购' : `${item.price}G`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Potions */}
          <div>
            <div className="text-xs font-bold text-[#666666] mb-2">药水</div>
            <div className="space-y-2">
              {shop.potions.map((item, idx) => {
                const pot = POTION_DEFS[item.potionId];
                const canAfford = run.gold >= item.price && !item.sold && hasEmptyPotion;
                return (
                  <button
                    key={`${item.potionId}_${idx}`}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyPotion(idx)}
                    className="w-full sketch-btn bg-white p-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <PixelPotionIcon className="w-5 h-5" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{pot.name}</div>
                        <div className="text-[11px] text-[#666666] truncate">{pot.description}</div>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold shrink-0">
                      {item.sold ? '已购' : !hasEmptyPotion ? '槽满' : `${item.price}G`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Remove Card */}
          <div>
            <div className="text-xs font-bold text-[#666666] mb-2">删牌</div>
            <button
              type="button"
              disabled={shop.removeUsed || run.gold < shop.removePrice || run.deck.length <= 5}
              onClick={onOpenRemoveCard}
              className="w-full min-h-[64px] sketch-btn bg-[#D4D4D4] p-3.5 text-left cursor-pointer flex items-center justify-between"
            >
              <span className="text-sm font-bold">永久移除 1 张卡牌</span>
              <span className="font-mono-num text-sm font-bold">
                {shop.removeUsed ? '已用' : `${shop.removePrice}G`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ===================== 4. EVENT VIEW =====================
interface EventViewProps {
  run: RunState;
  onChooseEvent: (choiceIndex: number) => void;
  onLeave: () => void;
}

export const EventView: React.FC<EventViewProps> = ({ run, onChooseEvent, onLeave }) => {
  const ev = EVENT_DEFS.find((e) => e.id === run.activeEventId) ?? EVENT_DEFS[0];

  return (
    <div className="w-full h-full flex items-center justify-center p-4 sm:p-6 overflow-y-auto pb-safe bg-white text-black">
      <div className="sketch-box max-w-2xl w-full p-5 sm:p-6">
        <div className="border-b-2 border-black pb-2.5">
          <h2 className="text-xl sm:text-2xl font-bold">{ev.title}</h2>
        </div>

        <p className="mt-3.5 text-sm leading-relaxed">{ev.body}</p>

        {!run.eventResultLog ? (
          <div className="mt-5 space-y-2.5">
            {ev.choices.map((ch, idx) => {
              const disabled = ch.disabled ? ch.disabled(run) : false;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChooseEvent(idx)}
                  className="w-full min-h-[48px] sketch-btn bg-white px-4 py-3 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 cursor-pointer"
                >
                  <span className="font-bold text-sm">{ch.label}</span>
                  <span className="text-xs font-mono-num text-[#666666]">{ch.hint}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-5">
            <div className="p-3.5 border-2 border-black bg-[#D4D4D4]/40 text-sm leading-relaxed">
              {run.eventResultLog}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={onLeave}
                className="sketch-btn min-h-[44px] bg-black text-white px-6 py-2 text-sm font-bold cursor-pointer"
              >
                继续 →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ===================== 5. TREASURE VIEW =====================
interface TreasureViewProps {
  run: RunState;
  onClaimTreasure: () => void;
  onLeave: () => void;
}

export const TreasureView: React.FC<TreasureViewProps> = ({
  run,
  onClaimTreasure,
  onLeave,
}) => {
  const relic = run.treasureRelicId ? RELIC_DEFS[run.treasureRelicId] : null;

  return (
    <div className="w-full h-full flex items-center justify-center p-4 sm:p-6 pb-safe bg-white text-black">
      <div className="sketch-box max-w-lg w-full p-5 sm:p-7 text-center">
        <div className="w-20 h-20 mx-auto border-2 border-black bg-[#D4D4D4] flex items-center justify-center">
          <PixelTreasureArt className="w-16 h-16" />
        </div>

        <h2 className="text-2xl font-bold mt-3">宝箱</h2>

        {!run.treasureClaimed ? (
          <button
            type="button"
            onClick={onClaimTreasure}
            className="mt-5 sketch-btn min-h-[46px] bg-black text-white px-7 py-2.5 text-sm font-bold cursor-pointer"
          >
            打开宝箱
          </button>
        ) : (
          <div className="mt-4">
            {relic && (
              <div className="p-3.5 border-2 border-black bg-[#D4D4D4]/35 flex items-center gap-3 text-left">
                <div className="w-10 h-10 border-2 border-black bg-white flex items-center justify-center shrink-0">
                  <PixelRelicIcon className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-bold text-sm">{relic.name}</div>
                  <div className="text-xs text-[#666666] mt-0.5">{relic.description}</div>
                </div>
              </div>
            )}
            <div className="mt-3 font-mono-num text-sm font-bold">+{run.treasureGold}G</div>
            <button
              type="button"
              onClick={onLeave}
              className="mt-5 sketch-btn min-h-[44px] bg-black text-white px-7 py-2 text-sm font-bold cursor-pointer"
            >
              继续 →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
