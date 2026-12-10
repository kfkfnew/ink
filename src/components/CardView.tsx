import React from 'react';
import { CARD_DEFS, getCardValues } from '../game/data/cards';
import { getCardEffectiveCost, getCardPreview } from '../game/engine';
import { CardInstance, CombatState, EnemyInstance } from '../game/types';
import { AnimeCardArt } from './AnimeCardArt';

interface CardViewProps {
  card: CardInstance;
  combat?: CombatState | null;
  relics?: string[];
  augments?: string[];
  runInfo?: { hp?: number; maxHp?: number; gold?: number };
  hoveredEnemy?: EnemyInstance | null;
  playable?: boolean;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  hotkey?: number;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

const TYPE_SHORT: Record<string, string> = {
  attack: '攻',
  skill: '技',
  power: '能',
  status: '扰',
};

export const CardView: React.FC<CardViewProps> = ({
  card,
  combat = null,
  relics = [],
  augments = [],
  runInfo,
  hoveredEnemy = null,
  playable = true,
  selected = false,
  disabled = false,
  compact = false,
  hotkey,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const def = CARD_DEFS[card.defId];
  const values = getCardValues(def, card.upgraded);
  const effCost = getCardEffectiveCost(card);
  const preview = getCardPreview(card, combat, relics, augments, hoveredEnemy, runInfo);
  const desc = def.descriptionTemplate(values, preview);
  const costChanged = card.tempCost !== undefined && card.tempCost !== values.cost;
  const costReduced = card.tempCostZero || (costChanged && effCost < values.cost);
  const costIncreased = costChanged && effCost > values.cost;

  const isDisabledState = !playable || disabled;
  const isClickable = !!onClick && !isDisabledState;

  return (
    <button
      type="button"
      onClick={isClickable ? onClick : undefined}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      disabled={isDisabledState}
      className={[
        'relative flex flex-col text-left select-none rounded-sm border-2 p-2 focus-visible:outline-2 focus-visible:outline-black',
        compact
          ? 'w-[calc(50%-6px)] sm:w-[154px] min-h-[168px]'
          : 'w-[calc(50%-4px)] sm:w-[164px] min-h-[180px]',
        selected
          ? 'bg-black text-white border-black shadow-[2px_2px_0_#666666] cursor-pointer'
          : isDisabledState
          ? 'bg-white text-[#666666] border-dashed border-[#666666] cursor-not-allowed'
          : 'bg-white text-black border-black shadow-[2px_2px_0_#000000] cursor-pointer',
      ].join(' ')}
    >
      {/* Top Row: Cost + Name + Hotkey */}
      <div
        className={`flex items-center justify-between gap-1 pb-1.5 border-b ${
          selected ? 'border-white' : isDisabledState ? 'border-[#D4D4D4]' : 'border-black'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={[
              'font-mono-num text-xs font-bold min-w-[22px] h-[22px] px-1 flex items-center justify-center shrink-0 border',
              selected
                ? 'bg-white text-black border-white'
                : isDisabledState
                ? 'bg-white text-[#666666] border-[#666666]'
                : costReduced
                ? 'bg-[#D4D4D4] text-black border-black'
                : 'bg-black text-white border-black',
            ].join(' ')}
          >
            {effCost < 0 ? '×' : `${effCost}${costReduced ? '↓' : costIncreased ? '↑' : ''}`}
          </span>
          <span className="text-[12px] sm:text-[13px] font-bold truncate leading-tight">
            {def.name}
            {card.upgraded ? '+' : ''}
          </span>
        </div>
        {hotkey !== undefined && (
          <span
            className={`hidden sm:inline font-mono-num text-[10px] font-bold shrink-0 ${
              selected ? 'text-[#D4D4D4]' : 'text-[#666666]'
            }`}
          >
            {hotkey}
          </span>
        )}
      </div>

      {/* Monochrome Anime Bishoujo Manga Illustration Frame */}
      <div
        className={[
          'mt-1.5 w-full overflow-hidden border bg-white shrink-0',
          compact ? 'h-[66px] sm:h-[74px]' : 'h-[72px] sm:h-[82px]',
          selected
            ? 'border-white'
            : isDisabledState
            ? 'border-[#D4D4D4]'
            : def.rarity === 'rare'
            ? 'border-2 border-black'
            : 'border-black',
        ].join(' ')}
      >
        <AnimeCardArt
          art={def.art}
          type={def.type}
          selected={selected}
          disabled={isDisabledState}
        />
      </div>

      {/* Concise Effect Text */}
      <p
        className={`mt-1.5 flex-1 text-[11px] sm:text-xs leading-[1.42] font-medium ${
          selected ? 'text-white' : isDisabledState ? 'text-[#666666]' : 'text-black'
        }`}
      >
        {desc}
      </p>

      {/* Compact Footer Markers */}
      <div className="mt-1 pt-1 border-t border-[#D4D4D4] flex items-center justify-between text-[10px] font-mono-num font-bold">
        <span>
          {TYPE_SHORT[def.type]}
          {def.rarity === 'rare' ? '·★' : def.rarity === 'uncommon' ? '·◆' : ''}
        </span>
        <span>
          {selected
            ? '已选'
            : preview.dmgState === 'buff' || preview.blkState === 'buff'
            ? '▲'
            : preview.dmgState === 'debuff' || preview.blkState === 'debuff'
            ? '▼'
            : ''}
        </span>
      </div>
    </button>
  );
};
