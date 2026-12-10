import React, { useState } from 'react';
import { Pause, RefreshCw } from 'lucide-react';
import { ACT_META, TOTAL_RUN_FLOORS } from '../game/data/ascension';
import { AUGMENT_DEFS, AUGMENT_TIER_META } from '../game/data/augments';
import { HEROES } from '../game/data/cards';
import { POTION_DEFS } from '../game/data/potions';
import { RELIC_DEFS } from '../game/data/relics';
import { RunState } from '../game/types';
import { PixelHexSeal, PixelPotionIcon, PixelRelicIcon } from './PixelSprites';

interface TopHudProps {
  run: RunState;
  onEinkRefresh: () => void;
  onOpenDeck: () => void;
  onOpenPause: () => void;
  onSelectPotion: (index: number) => void;
  onDiscardPotion: (index: number) => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  run,
  onEinkRefresh,
  onOpenDeck,
  onOpenPause,
  onSelectPotion,
  onDiscardPotion,
}) => {
  const hero = HEROES[run.heroId];
  const [showRelicsPopover, setShowRelicsPopover] = useState(false);
  const [activePotionSlot, setActivePotionSlot] = useState<number | null>(null);

  const hpPct = Math.max(0, Math.min(100, Math.round((run.hp / run.maxHp) * 100)));
  const inCombat =
    run.screen === 'COMBAT' && run.combat?.phase === 'player' && !run.combat?.pendingChoice;

  return (
    <header className="relative z-40 w-full pt-safe bg-white border-b-2 border-black px-2.5 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 select-none text-xs text-black">
      {/* Left: Core numeric stats */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 font-mono-num">
        <span className="font-bold text-black whitespace-nowrap">{hero.name}</span>
        <span>/</span>
        <span className="font-bold whitespace-nowrap">
          {ACT_META[run.act ?? 1].shortTitle}·F{Math.max(1, run.floor)}/{TOTAL_RUN_FLOORS}
        </span>
        {(run.ascension ?? 0) > 0 && (
          <span className="px-1.5 py-0.5 rounded-sm bg-black text-white text-[11px] font-bold whitespace-nowrap">
            A{run.ascension}
          </span>
        )}
        <span
          className={[
            'px-1.5 py-0.5 rounded-sm font-bold whitespace-nowrap border border-black',
            hpPct <= 28 ? 'bg-black text-white' : 'bg-white text-black',
          ].join(' ')}
        >
          HP {run.hp}/{run.maxHp}
          {hpPct <= 28 ? ' [危]' : ''}
        </span>
        <span className="font-bold whitespace-nowrap">G {run.gold}</span>
      </div>

      {/* Right: Tap-friendly controls */}
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {/* Augments & Relics Tap Drawer */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setActivePotionSlot(null);
              setShowRelicsPopover((v) => !v);
            }}
            className={`min-h-[38px] px-2 py-1 rounded border-2 border-black text-xs font-bold font-mono-num cursor-pointer whitespace-nowrap ${
              showRelicsPopover ? 'bg-black text-white' : 'bg-white text-black'
            }`}
          >
            印{run.augments.length}·遗{run.relics.length}
          </button>
          {showRelicsPopover && (
            <div className="fixed sm:absolute top-24 sm:top-11 left-2 right-2 sm:left-auto sm:right-0 sm:w-80 max-h-[68dvh] overflow-y-auto p-3.5 bg-white border-2 border-black shadow-[3px_3px_0_#000] z-50 space-y-3 text-black">
              <div className="flex items-center justify-between pb-2 border-b-2 border-black">
                <span className="text-xs font-bold">海克斯与遗物</span>
                <button
                  type="button"
                  onClick={() => setShowRelicsPopover(false)}
                  className="px-2 py-0.5 border border-black text-[11px] font-bold cursor-pointer"
                >
                  关闭
                </button>
              </div>
              {run.augments.length > 0 && (
                <div className="pb-2 border-b border-black space-y-2">
                  <div className="text-xs font-bold">海克斯（{run.augments.length}）</div>
                  {run.augments.map((aid) => {
                    const a = AUGMENT_DEFS[aid];
                    if (!a) return null;
                    return (
                      <div key={aid} className="text-xs leading-snug border-l-2 border-black pl-2">
                        <div className="font-bold flex items-center gap-1.5">
                          <PixelHexSeal tier={a.tier} className="w-4 h-4 shrink-0" />
                          <span>
                            {a.name} [{AUGMENT_TIER_META[a.tier].badge}]
                          </span>
                        </div>
                        <div>[+] {a.benefit}</div>
                        <div className="text-[#666666]">[-] {a.drawback}</div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="space-y-1.5">
                <div className="text-xs font-bold">遗物（{run.relics.length}）</div>
                {run.relics.map((rid) => {
                  const r = RELIC_DEFS[rid];
                  if (!r) return null;
                  return (
                    <div key={rid} className="text-xs leading-snug flex items-start gap-1.5">
                      <PixelRelicIcon className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">{r.name}：</span>
                        <span>{r.description}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Tap-friendly Potion Slots */}
        <div className="flex items-center gap-1">
          {run.potions.map((pid, idx) => {
            const pot = pid ? POTION_DEFS[pid] : null;
            const isSelected = run.combat?.selectedPotionIndex === idx;
            return (
              <div key={idx} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (!pot) return;
                    setShowRelicsPopover(false);
                    setActivePotionSlot(activePotionSlot === idx ? null : idx);
                  }}
                  className={[
                    'min-h-[38px] min-w-[36px] px-1.5 rounded border-2 text-xs font-bold flex items-center justify-center whitespace-nowrap',
                    pot
                      ? isSelected || activePotionSlot === idx
                        ? 'border-black bg-black text-white cursor-pointer'
                        : 'border-black bg-white text-black cursor-pointer'
                      : 'border-dashed border-[#666666] text-[#666666] bg-white cursor-default',
                  ].join(' ')}
                >
                  {pot ? pot.name.slice(0, 2) : '空'}
                </button>

                {pot && activePotionSlot === idx && (
                  <div className="fixed sm:absolute top-24 sm:top-11 left-3 right-3 sm:left-auto sm:right-0 sm:w-60 p-3 bg-white border-2 border-black shadow-[3px_3px_0_#000] z-50 text-black">
                    <div className="text-sm font-bold flex items-center gap-1.5">
                      <PixelPotionIcon className="w-4 h-4 shrink-0" />
                      <span>{pot.name}</span>
                    </div>
                    <p className="mt-1 text-xs leading-snug">{pot.description}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!inCombat}
                        onClick={() => {
                          setActivePotionSlot(null);
                          onSelectPotion(idx);
                        }}
                        className="flex-1 min-h-[40px] py-1.5 px-2 text-xs font-bold bg-black text-white border-2 border-black disabled:bg-white disabled:text-[#666666] disabled:border-dashed cursor-pointer whitespace-nowrap"
                      >
                        {inCombat ? (pot.target === 'enemy' ? '选目标' : '使用') : '战斗可用'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActivePotionSlot(null);
                          onDiscardPotion(idx);
                        }}
                        className="min-h-[40px] py-1.5 px-2.5 text-xs font-bold text-black border-2 border-black bg-white cursor-pointer whitespace-nowrap"
                      >
                        丢弃
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenDeck}
          className="min-h-[38px] px-2 py-1 border-2 border-black bg-white text-black font-mono-num text-xs font-bold cursor-pointer whitespace-nowrap"
        >
          牌{run.deck.length}
        </button>

        <button
          type="button"
          onClick={onEinkRefresh}
          aria-label="清残影"
          className="min-h-[38px] px-2 py-1 border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">清残影</span>
        </button>

        <button
          type="button"
          onClick={onOpenPause}
          aria-label="菜单与设置"
          className="min-h-[38px] min-w-[38px] px-2 py-1 rounded border-2 border-black bg-black text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Pause className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">菜单</span>
        </button>
      </div>
    </header>
  );
};
