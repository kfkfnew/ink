import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { DEFAULT_HEXTECH_CONFIG, normalizeTierWeights } from '../game/data/augments';
import { HextechCustomConfig } from '../game/types';
import { PixelHexSeal } from './PixelSprites';

interface HextechConfigModalProps {
  config: HextechCustomConfig;
  onSave: (next: HextechCustomConfig) => void;
  onClose: () => void;
}

const PRESETS: { id: string; label: string; config: HextechCustomConfig }[] = [
  {
    id: 'default',
    label: '标准默认',
    config: {
      ...DEFAULT_HEXTECH_CONFIG,
      actStartEnabled: [true, true, true],
      customFloors: [],
      tierWeights: { silver: 40, gold: 40, prismatic: 20 },
    },
  },
  {
    id: 'high_freq',
    label: '高频爽局',
    config: {
      actStartEnabled: [true, true, true],
      actStartBonusChance: 100,
      customFloors: [4, 8, 16, 20, 28, 32],
      triggerAfterElite: true,
      eliteChance: 100,
      triggerAfterBoss: false,
      triggerAfterTreasure: true,
      picksPerTrigger: 1,
      choicesPerOffer: 4,
      rerollsPerSlot: 2,
      rarityMode: 'custom',
      tierWeights: { silver: 0, gold: 50, prismatic: 50 },
    },
  },
  {
    id: 'all_prismatic',
    label: '全棱彩狂欢',
    config: {
      actStartEnabled: [true, true, true],
      actStartBonusChance: 50,
      customFloors: [6, 18, 30],
      triggerAfterElite: true,
      eliteChance: 50,
      triggerAfterBoss: true,
      triggerAfterTreasure: false,
      picksPerTrigger: 1,
      choicesPerOffer: 4,
      rerollsPerSlot: 2,
      rarityMode: 'custom',
      tierWeights: { silver: 0, gold: 0, prismatic: 100 },
    },
  },
  {
    id: 'none',
    label: '无海克斯',
    config: {
      actStartEnabled: [false, false, false],
      actStartBonusChance: 0,
      customFloors: [],
      triggerAfterElite: false,
      eliteChance: 0,
      triggerAfterBoss: false,
      triggerAfterTreasure: false,
      picksPerTrigger: 1,
      choicesPerOffer: 3,
      rerollsPerSlot: 1,
      rarityMode: 'staged',
      tierWeights: { silver: 40, gold: 40, prismatic: 20 },
    },
  },
];

const RARITY_PRESETS: { label: string; weights: { silver: number; gold: number; prismatic: number } }[] = [
  { label: '均衡', weights: { silver: 34, gold: 33, prismatic: 33 } },
  { label: '金棱局', weights: { silver: 0, gold: 50, prismatic: 50 } },
  { label: '全棱彩', weights: { silver: 0, gold: 0, prismatic: 100 } },
  { label: '全黄金', weights: { silver: 0, gold: 100, prismatic: 0 } },
  { label: '纯白银', weights: { silver: 100, gold: 0, prismatic: 0 } },
];

export const HextechConfigModal: React.FC<HextechConfigModalProps> = ({
  config,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<HextechCustomConfig>(() => ({
    ...config,
    actStartEnabled: [...config.actStartEnabled] as [boolean, boolean, boolean],
    customFloors: [...config.customFloors],
    tierWeights: { ...config.tierWeights },
  }));
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const normWeights = normalizeTierWeights(draft.tierWeights);

  const toggleActStart = (idx: 0 | 1 | 2) => {
    setDraft((prev) => {
      const next: [boolean, boolean, boolean] = [...prev.actStartEnabled] as [boolean, boolean, boolean];
      next[idx] = !next[idx];
      return { ...prev, actStartEnabled: next };
    });
  };

  const toggleFloor = (floor: number) => {
    setDraft((prev) => {
      const exists = prev.customFloors.includes(floor);
      const nextFloors = exists
        ? prev.customFloors.filter((f) => f !== floor)
        : [...prev.customFloors, floor].sort((a, b) => a - b);
      return { ...prev, customFloors: nextFloors };
    });
  };

  const adjustTierWeight = (tier: 'silver' | 'gold' | 'prismatic', delta: number) => {
    setDraft((prev) => {
      const cur = normalizeTierWeights(prev.tierWeights);
      const nextVal = Math.max(0, Math.min(100, cur[tier] + delta));
      const diff = nextVal - cur[tier];
      if (diff === 0) return prev;
      const others = (['silver', 'gold', 'prismatic'] as const).filter((k) => k !== tier);
      let remaining = -diff;
      const updated = { ...cur, [tier]: nextVal };

      // Distribute inverse delta across the other two tiers
      for (const o of others) {
        if (remaining === 0) break;
        const share = remaining > 0 ? Math.ceil(remaining / 2) : Math.floor(remaining / 2);
        const clamped = Math.max(0, Math.min(100, updated[o] + share));
        const applied = clamped - updated[o];
        updated[o] = clamped;
        remaining -= applied;
      }
      for (const o of others) {
        if (remaining === 0) break;
        const clamped = Math.max(0, Math.min(100, updated[o] + remaining));
        const applied = clamped - updated[o];
        updated[o] = clamped;
        remaining -= applied;
      }
      return { ...prev, rarityMode: 'custom', tierWeights: normalizeTierWeights(updated) };
    });
  };

  const scrollBody = (dir: 'up' | 'down') => {
    const el = bodyRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientHeight * 0.72));
    el.scrollBy({ top: dir === 'up' ? -step : step, behavior: 'auto' });
  };

  const handleConfirm = () => {
    onSave({
      ...draft,
      tierWeights: normalizeTierWeights(draft.tierWeights),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-white/95 flex items-center justify-center p-2.5 sm:p-5"
      onClick={onClose}
    >
      <div
        className="sketch-box w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden bg-white text-black"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 border-b-2 border-black flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PixelHexSeal tier="prismatic" className="w-7 h-7" />
            <h3 className="text-base font-bold text-black truncate">海克斯自定义</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...DEFAULT_HEXTECH_CONFIG,
                  actStartEnabled: [...DEFAULT_HEXTECH_CONFIG.actStartEnabled] as [boolean, boolean, boolean],
                  customFloors: [],
                  tierWeights: { ...DEFAULT_HEXTECH_CONFIG.tierWeights },
                })
              }
              className="min-h-[38px] px-2.5 py-1 rounded border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>恢复默认</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="min-w-[38px] min-h-[38px] rounded border-2 border-black bg-white text-black flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Config Body */}
        <div ref={bodyRef} className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Quick Presets */}
          <div>
            <div className="text-xs font-bold mb-2">快捷方案</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...p.config,
                      actStartEnabled: [...p.config.actStartEnabled] as [boolean, boolean, boolean],
                      customFloors: [...p.config.customFloors],
                      tierWeights: { ...p.config.tierWeights },
                    })
                  }
                  className="min-h-[40px] px-2.5 py-1.5 rounded border-2 border-black bg-[#D4D4D4] text-black text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Section 1: Trigger Positions */}
          <div className="pt-4 border-t-2 border-black space-y-3">
            <div className="text-xs font-bold">触发位置</div>

            {/* Act Start Switches */}
            <div className="grid grid-cols-3 gap-2">
              {([0, 1, 2] as const).map((idx) => {
                const on = draft.actStartEnabled[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleActStart(idx)}
                    className={[
                      'min-h-[42px] px-2 py-1.5 rounded border-2 border-black text-xs font-bold cursor-pointer whitespace-nowrap',
                      on ? 'bg-black text-white' : 'bg-white text-[#666666] border-dashed',
                    ].join(' ')}
                  >
                    {on ? '✓ ' : ''}第 {idx + 1} 幕开局
                  </button>
                );
              })}
            </div>

            {/* Act Start Bonus Chance */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded border-2 border-black bg-white">
              <span className="text-xs font-bold">幕首额外加赠概率</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={draft.actStartBonusChance <= 0}
                  onClick={() =>
                    setDraft((p) => ({ ...p, actStartBonusChance: Math.max(0, p.actStartBonusChance - 10) }))
                  }
                  className="min-w-[38px] min-h-[38px] rounded border-2 border-black bg-white flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  aria-label="减少加赠概率"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono-num text-xs font-bold min-w-[48px] text-center">
                  {draft.actStartBonusChance}%
                </span>
                <button
                  type="button"
                  disabled={draft.actStartBonusChance >= 100}
                  onClick={() =>
                    setDraft((p) => ({ ...p, actStartBonusChance: Math.min(100, p.actStartBonusChance + 10) }))
                  }
                  className="min-w-[38px] min-h-[38px] rounded border-2 border-black bg-white flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  aria-label="增加加赠概率"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Node Type Triggers */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, triggerAfterElite: !p.triggerAfterElite }))}
                className={[
                  'min-h-[42px] px-2 py-1.5 rounded border-2 border-black text-xs font-bold cursor-pointer whitespace-nowrap',
                  draft.triggerAfterElite ? 'bg-black text-white' : 'bg-white text-[#666666] border-dashed',
                ].join(' ')}
              >
                {draft.triggerAfterElite ? '✓ ' : ''}精英战后
              </button>
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, triggerAfterBoss: !p.triggerAfterBoss }))}
                className={[
                  'min-h-[42px] px-2 py-1.5 rounded border-2 border-black text-xs font-bold cursor-pointer whitespace-nowrap',
                  draft.triggerAfterBoss ? 'bg-black text-white' : 'bg-white text-[#666666] border-dashed',
                ].join(' ')}
              >
                {draft.triggerAfterBoss ? '✓ ' : ''}Boss 战后
              </button>
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, triggerAfterTreasure: !p.triggerAfterTreasure }))}
                className={[
                  'min-h-[42px] px-2 py-1.5 rounded border-2 border-black text-xs font-bold cursor-pointer whitespace-nowrap',
                  draft.triggerAfterTreasure ? 'bg-black text-white' : 'bg-white text-[#666666] border-dashed',
                ].join(' ')}
              >
                {draft.triggerAfterTreasure ? '✓ ' : ''}宝箱后
              </button>
            </div>

            {draft.triggerAfterElite && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded border-2 border-black bg-white">
                <span className="text-xs font-bold">精英战后触发概率</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={draft.eliteChance <= 10}
                    onClick={() => setDraft((p) => ({ ...p, eliteChance: Math.max(10, p.eliteChance - 10) }))}
                    className="min-w-[38px] min-h-[38px] rounded border-2 border-black bg-white flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-num text-xs font-bold min-w-[48px] text-center">
                    {draft.eliteChance}%
                  </span>
                  <button
                    type="button"
                    disabled={draft.eliteChance >= 100}
                    onClick={() => setDraft((p) => ({ ...p, eliteChance: Math.min(100, p.eliteChance + 10) }))}
                    className="min-w-[38px] min-h-[38px] rounded border-2 border-black bg-white flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* 1-36 Custom Floor Matrix */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold font-mono-num">
                  指定楼层触发（已选 {draft.customFloors.length} 层）
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, customFloors: [6, 12, 18, 24, 30] }))}
                    className="px-2 py-1 rounded border border-black bg-white text-[11px] font-bold cursor-pointer"
                  >
                    每6层
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        customFloors: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33],
                      }))
                    }
                    className="px-2 py-1 rounded border border-black bg-white text-[11px] font-bold cursor-pointer"
                  >
                    每3层
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, customFloors: [] }))}
                    className="px-2 py-1 rounded border border-black bg-white text-[11px] font-bold cursor-pointer"
                  >
                    清空
                  </button>
                </div>
              </div>

              {([1, 2, 3] as const).map((actNum) => {
                const start = (actNum - 1) * 12 + 1;
                return (
                  <div key={actNum} className="space-y-1">
                    <div className="text-[11px] font-mono-num font-bold text-[#666666]">
                      第 {actNum} 幕（F{start}–F{start + 11}）
                    </div>
                    <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
                      {Array.from({ length: 12 }, (_, i) => start + i).map((fl) => {
                        const active = draft.customFloors.includes(fl);
                        return (
                          <button
                            key={fl}
                            type="button"
                            onClick={() => toggleFloor(fl)}
                            className={[
                              'min-h-[36px] rounded border text-xs font-mono-num font-bold cursor-pointer',
                              active
                                ? 'bg-black text-white border-black border-2'
                                : 'bg-white text-black border-[#666666]',
                            ].join(' ')}
                          >
                            {fl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Count & Rerolls */}
          <div className="pt-4 border-t-2 border-black space-y-2.5">
            <div className="text-xs font-bold">数量与刷新</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Picks per trigger */}
              <div className="p-2.5 rounded border-2 border-black bg-white flex items-center justify-between gap-2">
                <span className="text-xs font-bold">单次连抽</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={draft.picksPerTrigger <= 1}
                    onClick={() => setDraft((p) => ({ ...p, picksPerTrigger: Math.max(1, p.picksPerTrigger - 1) }))}
                    className="min-w-[36px] min-h-[36px] rounded border-2 border-black flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-num text-xs font-bold min-w-[32px] text-center">
                    {draft.picksPerTrigger}枚
                  </span>
                  <button
                    type="button"
                    disabled={draft.picksPerTrigger >= 3}
                    onClick={() => setDraft((p) => ({ ...p, picksPerTrigger: Math.min(3, p.picksPerTrigger + 1) }))}
                    className="min-w-[36px] min-h-[36px] rounded border-2 border-black flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Choices per offer */}
              <div className="p-2.5 rounded border-2 border-black bg-white flex items-center justify-between gap-2">
                <span className="text-xs font-bold">备选槽位</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={draft.choicesPerOffer <= 2}
                    onClick={() => setDraft((p) => ({ ...p, choicesPerOffer: Math.max(2, p.choicesPerOffer - 1) }))}
                    className="min-w-[36px] min-h-[36px] rounded border-2 border-black flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-num text-xs font-bold min-w-[36px] text-center">
                    {draft.choicesPerOffer}选1
                  </span>
                  <button
                    type="button"
                    disabled={draft.choicesPerOffer >= 5}
                    onClick={() => setDraft((p) => ({ ...p, choicesPerOffer: Math.min(5, p.choicesPerOffer + 1) }))}
                    className="min-w-[36px] min-h-[36px] rounded border-2 border-black flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Rerolls per slot */}
              <div className="p-2.5 rounded border-2 border-black bg-white flex items-center justify-between gap-2">
                <span className="text-xs font-bold">单格刷新</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={draft.rerollsPerSlot <= 0}
                    onClick={() => setDraft((p) => ({ ...p, rerollsPerSlot: Math.max(0, p.rerollsPerSlot - 1) }))}
                    className="min-w-[36px] min-h-[36px] rounded border-2 border-black flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-num text-xs font-bold min-w-[32px] text-center">
                    {draft.rerollsPerSlot}次
                  </span>
                  <button
                    type="button"
                    disabled={draft.rerollsPerSlot >= 3}
                    onClick={() => setDraft((p) => ({ ...p, rerollsPerSlot: Math.min(3, p.rerollsPerSlot + 1) }))}
                    className="min-w-[36px] min-h-[36px] rounded border-2 border-black flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Rarity Probabilities */}
          <div className="pt-4 border-t-2 border-black space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold">稀有度概率</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, rarityMode: 'staged' }))}
                  className={[
                    'min-h-[36px] px-3 py-1 rounded border-2 border-black text-xs font-bold cursor-pointer',
                    draft.rarityMode === 'staged' ? 'bg-black text-white' : 'bg-white text-black',
                  ].join(' ')}
                >
                  按幕阶梯
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, rarityMode: 'custom' }))}
                  className={[
                    'min-h-[36px] px-3 py-1 rounded border-2 border-black text-xs font-bold cursor-pointer',
                    draft.rarityMode === 'custom' ? 'bg-black text-white' : 'bg-white text-black',
                  ].join(' ')}
                >
                  自定义概率
                </button>
              </div>
            </div>

            {draft.rarityMode === 'staged' ? (
              <div className="grid grid-cols-3 gap-2 text-xs font-mono-num">
                <div className="p-2.5 rounded border border-black bg-[#D4D4D4]/40">
                  <div className="font-bold">第 1 幕</div>
                  <div className="mt-1">银48 · 金37 · 棱15</div>
                </div>
                <div className="p-2.5 rounded border border-black bg-[#D4D4D4]/40">
                  <div className="font-bold">第 2 幕</div>
                  <div className="mt-1">银16 · 金48 · 棱36</div>
                </div>
                <div className="p-2.5 rounded border border-black bg-[#D4D4D4]/40">
                  <div className="font-bold">第 3 幕</div>
                  <div className="mt-1">银0 · 金30 · 棱70</div>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* 4-shade visual proportion bar */}
                <div className="h-4 w-full border-2 border-black flex overflow-hidden">
                  {normWeights.silver > 0 && (
                    <div
                      className="h-full bg-[#D4D4D4] border-r border-black"
                      style={{ width: `${normWeights.silver}%` }}
                    />
                  )}
                  {normWeights.gold > 0 && (
                    <div
                      className="h-full bg-[#666666] border-r border-black"
                      style={{ width: `${normWeights.gold}%` }}
                    />
                  )}
                  {normWeights.prismatic > 0 && (
                    <div className="h-full bg-black" style={{ width: `${normWeights.prismatic}%` }} />
                  )}
                </div>

                {/* Quick rarity presets */}
                <div className="flex flex-wrap gap-1.5">
                  {RARITY_PRESETS.map((rp) => (
                    <button
                      key={rp.label}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          rarityMode: 'custom',
                          tierWeights: { ...rp.weights },
                        }))
                      }
                      className="px-2.5 py-1 rounded border border-black bg-white text-[11px] font-bold cursor-pointer"
                    >
                      {rp.label}
                    </button>
                  ))}
                </div>

                {/* 3 Tier Stepper Rows */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'silver', label: 'I阶·白银' },
                      { key: 'gold', label: 'II阶·黄金' },
                      { key: 'prismatic', label: 'III阶·棱彩' },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="p-2.5 rounded border-2 border-black bg-white flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <PixelHexSeal tier={item.key} className="w-6 h-6" />
                        <span className="text-xs font-bold whitespace-nowrap">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={normWeights[item.key] <= 0}
                          onClick={() => adjustTierWeight(item.key, -5)}
                          className="min-w-[34px] min-h-[34px] rounded border-2 border-black flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-mono-num text-xs font-bold min-w-[38px] text-center">
                          {normWeights[item.key]}%
                        </span>
                        <button
                          type="button"
                          disabled={normWeights[item.key] >= 100}
                          onClick={() => adjustTierWeight(item.key, 5)}
                          className="min-w-[34px] min-h-[34px] rounded border-2 border-black flex items-center justify-center cursor-pointer disabled:border-dashed disabled:text-[#666666]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t-2 border-black bg-white flex items-center justify-between gap-2 shrink-0 pb-safe">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollBody('up')}
              className="min-h-[40px] px-2.5 py-1 rounded border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
              <span>上翻</span>
            </button>
            <button
              type="button"
              onClick={() => scrollBody('down')}
              className="min-h-[40px] px-2.5 py-1 rounded border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>下翻</span>
            </button>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            className="min-h-[42px] px-5 py-1.5 rounded bg-black text-white border-2 border-black text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            保存并返回
          </button>
        </div>
      </div>
    </div>
  );
};
