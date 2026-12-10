import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { AUGMENT_COUNT, AUGMENT_LIST, AUGMENT_TAGS, AUGMENT_TIER_META } from '../game/data/augments';
import { AugmentTier } from '../game/types';
import { PixelHexSeal } from './PixelSprites';

interface AugmentCodexModalProps {
  ownedAugments?: string[];
  onClose: () => void;
}

export const AugmentCodexModal: React.FC<AugmentCodexModalProps> = ({
  ownedAugments = [],
  onClose,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | AugmentTier>('all');
  const [tagFilter, setTagFilter] = useState<string>('全部');
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  const ownedSet = useMemo(() => new Set(ownedAugments), [ownedAugments]);

  const countsByTier = useMemo(() => {
    const c = { silver: 0, gold: 0, prismatic: 0 };
    for (const a of AUGMENT_LIST) c[a.tier] += 1;
    return c;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AUGMENT_LIST.filter((a) => {
      if (tierFilter !== 'all' && a.tier !== tierFilter) return false;
      if (tagFilter !== '全部' && a.tag !== tagFilter) return false;
      if (q) {
        const hay = `${a.name} ${a.tag} ${a.benefit} ${a.drawback}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tierFilter, tagFilter, query]);

  const scrollList = (dir: 'up' | 'down') => {
    const el = listRef.current;
    if (!el) return;
    const step = Math.max(200, Math.round(el.clientHeight * 0.78));
    el.scrollBy({ top: dir === 'up' ? -step : step, behavior: 'auto' });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-white/95 flex items-center justify-center p-2.5 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90dvh] flex flex-col overflow-hidden bg-white border-2 border-black shadow-[3px_3px_0_#000] text-black"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b-2 border-black bg-[#D4D4D4] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-base font-bold text-black">
              海克斯图鉴（{AUGMENT_COUNT}）
            </h3>
            <div className="text-xs font-mono-num text-black mt-0.5">
              白银 {countsByTier.silver} · 黄金 {countsByTier.gold} · 棱彩 {countsByTier.prismatic}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="min-w-[40px] min-h-[40px] border-2 border-black bg-white text-black flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="px-4 sm:px-5 py-2.5 border-b-2 border-black bg-white space-y-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `全部 ${AUGMENT_COUNT}` },
                  { id: 'silver', label: `白银 ${countsByTier.silver}` },
                  { id: 'gold', label: `黄金 ${countsByTier.gold}` },
                  { id: 'prismatic', label: `棱彩 ${countsByTier.prismatic}` },
                ] as const
              ).map((tab) => {
                const active = tierFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTierFilter(tab.id)}
                    className={`min-h-[34px] px-2.5 py-1 text-xs border-2 border-black font-bold cursor-pointer whitespace-nowrap ${
                      active ? 'bg-black text-white' : 'bg-white text-black'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-black" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索关键词"
                className="w-full min-h-[36px] pl-8 pr-3 py-1 text-xs bg-white text-black border-2 border-black focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['全部', ...AUGMENT_TAGS].map((tag) => {
              const active = tagFilter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTagFilter(tag)}
                  className={`px-2 py-0.5 text-[11px] border border-black cursor-pointer whitespace-nowrap ${
                    active ? 'bg-black text-white font-bold' : 'bg-white text-black font-medium'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Grid */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 sm:p-5 bg-white">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs font-bold text-[#666666]">无匹配项</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
              {filtered.map((aug) => {
                const tMeta = AUGMENT_TIER_META[aug.tier];
                const owned = ownedSet.has(aug.id);
                return (
                  <div
                    key={aug.id}
                    className={`border-2 border-black bg-white flex flex-col justify-between ${
                      owned ? 'shadow-[3px_3px_0_#000]' : ''
                    }`}
                  >
                    <div>
                      <div className="px-3 py-2 border-b-2 border-black bg-[#D4D4D4] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <PixelHexSeal tier={aug.tier} className="w-6 h-6 shrink-0" />
                          <span className="font-bold text-sm truncate text-black">{aug.name}</span>
                        </div>
                        <span className="text-[11px] font-mono-num font-bold text-black shrink-0">
                          {aug.tag}·{tMeta.badge}
                        </span>
                      </div>
                      <div className="p-3 space-y-1.5">
                        <div className="text-xs leading-relaxed text-black font-medium">
                          <span className="font-bold">[+] </span>
                          {aug.benefit}
                        </div>
                        <div className="text-xs leading-relaxed text-[#666666]">
                          <span className="font-bold text-black">[-] </span>
                          {aug.drawback}
                        </div>
                      </div>
                    </div>
                    {owned && (
                      <div className="px-3 pb-2.5">
                        <span className="text-[11px] font-mono-num font-bold px-1.5 py-0.5 bg-black text-white inline-block">
                          ✓ 已铭刻
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-2.5 border-t-2 border-black bg-[#D4D4D4] flex items-center justify-between gap-2 text-xs font-bold shrink-0">
          <span className="font-mono-num">
            {filtered.length}/{AUGMENT_COUNT}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollList('up')}
              className="min-h-[38px] px-2.5 py-1 border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
              <span>上翻</span>
            </button>
            <button
              type="button"
              onClick={() => scrollList('down')}
              className="min-h-[38px] px-2.5 py-1 border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>下翻</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-1 bg-black text-white border-2 border-black text-xs font-bold cursor-pointer"
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
