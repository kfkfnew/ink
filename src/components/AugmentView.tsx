import React from 'react';
import { BookOpen, RefreshCw } from 'lucide-react';
import { AUGMENT_COUNT, AUGMENT_DEFS, AUGMENT_TIER_META } from '../game/data/augments';
import { AugmentOfferState, AugmentTier } from '../game/types';
import { PixelHexSeal } from './PixelSprites';

export const HexSealIcon: React.FC<{
  tier: AugmentTier;
  art?: string;
  size?: 'sm' | 'lg';
}> = ({ tier, size = 'lg' }) => (
  <PixelHexSeal tier={tier} className={size === 'lg' ? 'w-12 h-12' : 'w-6 h-6'} />
);

interface AugmentSelectViewProps {
  offer: AugmentOfferState;
  ownedCount: number;
  onSelectAugment: (augmentId: string) => void;
  onRerollSlot: (slotIndex: number) => void;
  onOpenCodex?: () => void;
}

export const AugmentSelectView: React.FC<AugmentSelectViewProps> = ({
  offer,
  ownedCount,
  onSelectAugment,
  onRerollSlot,
  onOpenCodex,
}) => {
  const tierMeta = AUGMENT_TIER_META[offer.tier];
  const heading = offer.sourceLabel
    ? offer.sourceLabel
    : offer.isBonus
    ? `第 ${offer.stage} 幕 · 加赠`
    : `第 ${offer.stage} 幕 · 海克斯`;

  const gridColsClass =
    offer.slots.length === 2
      ? 'grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto'
      : offer.slots.length >= 4
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-3';

  return (
    <div className="w-full h-full overflow-y-auto bg-white text-black p-4 sm:p-6 pb-safe">
      <div className="max-w-5xl mx-auto">
        <div className="pb-3 border-b-2 border-black flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <PixelHexSeal tier={offer.tier} className="w-10 h-10" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-num font-bold">
                <span className="px-1.5 py-0.5 bg-black text-white">{tierMeta.badge}</span>
                <span>已持 {ownedCount}</span>
                {offer.isBonus && (
                  <span className="px-1.5 py-0.5 border border-black bg-[#D4D4D4] text-black">
                    ★ 加赠
                  </span>
                )}
              </div>
              <h2 className="mt-0.5 text-lg sm:text-xl font-bold text-black truncate">{heading}</h2>
            </div>
          </div>

          {onOpenCodex && (
            <button
              type="button"
              onClick={onOpenCodex}
              className="min-h-[38px] px-3 py-1 rounded border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>图鉴 ({AUGMENT_COUNT})</span>
            </button>
          )}
        </div>

        <div className={`mt-4 grid gap-3.5 ${gridColsClass}`}>
          {offer.slots.map((slot, idx) => {
            const aug = AUGMENT_DEFS[slot.augmentId];
            if (!aug) return null;
            const tMeta = AUGMENT_TIER_META[aug.tier];
            const rerollsLeft = slot.rerollsLeft ?? (slot.rerolled ? 0 : 1);

            return (
              <div key={`${slot.augmentId}_${idx}`} className="flex flex-col gap-2">
                <div className="flex-1 sketch-box p-3.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2.5 pb-2 border-b-2 border-black">
                      <PixelHexSeal tier={aug.tier} className="w-9 h-9" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-mono-num font-bold text-[#666666]">
                          {tMeta.badge} · {aug.tag}
                        </div>
                        <h3 className="text-base font-bold text-black truncate">{aug.name}</h3>
                      </div>
                    </div>

                    <div className="mt-2.5 text-xs text-black leading-relaxed font-medium">
                      <span className="font-bold">[+] </span>
                      {aug.benefit}
                    </div>
                    <div className="mt-2 pt-2 border-t border-dashed border-[#666666] text-xs text-black leading-relaxed">
                      <span className="font-bold">[-] </span>
                      {aug.drawback}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectAugment(aug.id)}
                    className="mt-4 w-full min-h-[44px] py-2 bg-black text-white border-2 border-black text-xs font-bold cursor-pointer"
                  >
                    ▶ 选定「{aug.name}」
                  </button>
                </div>

                <button
                  type="button"
                  disabled={rerollsLeft <= 0}
                  onClick={() => onRerollSlot(idx)}
                  className="w-full min-h-[40px] py-1.5 border-2 border-black bg-white text-black text-xs font-bold disabled:border-dashed disabled:text-[#666666] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{rerollsLeft > 0 ? `刷新 (${rerollsLeft})` : '已刷新'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
