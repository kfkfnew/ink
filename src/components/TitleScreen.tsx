import React, { useEffect } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import { ASCENSION_LEVELS, MAX_ASCENSION, TOTAL_RUN_FLOORS } from '../game/data/ascension';
import { AUGMENT_COUNT, isDefaultHextechConfig } from '../game/data/augments';
import { HEROES } from '../game/data/cards';
import { RELIC_DEFS } from '../game/data/relics';
import { HeroClassId, HextechCustomConfig, SavedRecords } from '../game/types';
import { AnimeHeroPortrait } from './AnimeCharacterArt';
import { PixelRelicIcon } from './PixelSprites';

interface TitleScreenProps {
  selectedHero: HeroClassId;
  selectedAscension: number;
  hextechConfig: HextechCustomConfig;
  onSelectHero: (id: HeroClassId) => void;
  onSelectAscension: (level: number) => void;
  onStartRun: (id: HeroClassId, ascension: number) => void;
  hasSavedRun: boolean;
  onResumeRun: () => void;
  onOpenHextechConfig: () => void;
  onOpenCodex: () => void;
  records: SavedRecords;
}

const HERO_ORDER: HeroClassId[] = ['swordsman', 'eraser', 'ranger'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedHero,
  selectedAscension,
  hextechConfig,
  onSelectHero,
  onSelectAscension,
  onStartRun,
  hasSavedRun,
  onResumeRun,
  onOpenHextechConfig,
  onOpenCodex,
  records,
}) => {
  const hero = HEROES[selectedHero];
  const starterRelic = RELIC_DEFS[hero.starterRelicId];
  const maxUnlockedAsc = Math.min(
    MAX_ASCENSION,
    records.unlockedAscensionByHero?.[selectedHero] ?? 0
  );
  const clampedAsc = Math.max(0, Math.min(maxUnlockedAsc, selectedAscension));
  const currentAscDef = clampedAsc > 0 ? ASCENSION_LEVELS[clampedAsc - 1] : null;
  const highestCleared = records.highestAscensionClearedByHero?.[selectedHero] ?? -1;
  const isCustomHex = !isDefaultHextechConfig(hextechConfig);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartRun(selectedHero, clampedAsc);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        const idx = HERO_ORDER.indexOf(selectedHero);
        onSelectHero(HERO_ORDER[(idx + HERO_ORDER.length - 1) % HERO_ORDER.length]);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        const idx = HERO_ORDER.indexOf(selectedHero);
        onSelectHero(HERO_ORDER[(idx + 1) % HERO_ORDER.length]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedHero, clampedAsc, onSelectHero, onStartRun]);

  return (
    <div className="w-full h-full bg-white text-black flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 pt-safe py-5 pb-safe flex flex-col justify-center">
        <div className="max-w-2xl w-full mx-auto space-y-4">
          {/* Clean Brand Title */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b-2 border-black">
            <h1 className="text-2xl sm:text-3xl font-bold text-black tracking-tight">墨迹尖塔</h1>
            <span className="font-mono-num text-xs font-bold text-[#666666]">INKSPIRE</span>
          </div>

          {/* Anime Hero Cards */}
          <div className="grid grid-cols-3 gap-2.5">
            {HERO_ORDER.map((hid) => {
              const h = HEROES[hid];
              const active = selectedHero === hid;
              return (
                <button
                  key={hid}
                  type="button"
                  onClick={() => onSelectHero(hid)}
                  className={[
                    'min-h-[112px] p-2.5 rounded border-2 border-black text-left cursor-pointer flex flex-col items-center justify-between gap-2',
                    active ? 'bg-black text-white' : 'bg-white text-black',
                  ].join(' ')}
                >
                  <AnimeHeroPortrait
                    heroId={hid}
                    className={`w-16 h-16 sm:w-20 sm:h-20 shrink-0 border-2 ${
                      active ? 'border-white' : 'border-black'
                    }`}
                  />
                  <div className="w-full flex items-baseline justify-between gap-1">
                    <span className="text-xs sm:text-sm font-bold truncate">{h.name}</span>
                    <span className="font-mono-num text-[11px] font-bold shrink-0">HP {h.maxHp}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Hero Compact Dossier (Anime Portrait + Archetypes + Starter Relic) */}
          <div className="sketch-box p-3.5 flex items-center gap-3.5">
            <AnimeHeroPortrait
              heroId={selectedHero}
              className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 border-2 border-black"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
                <span className="text-sm">{hero.name}</span>
                <span className="font-mono-num text-[#666666]">
                  HP {hero.maxHp} · {hero.starterDeck.length} 牌
                </span>
              </div>
              <div className="text-xs font-bold text-[#666666]">{hero.archetypes}</div>
              <div className="pt-1.5 border-t border-[#D4D4D4] flex items-start gap-1.5 text-xs leading-snug">
                <PixelRelicIcon className="w-4 h-4 mt-0.5" />
                <div>
                  <span className="font-bold">{starterRelic.name}：</span>
                  <span>{starterRelic.description}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Compact Ascension Selector */}
          <div className="sketch-box-sm px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold font-mono-num">
                进阶 A{clampedAsc} / {maxUnlockedAsc}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={clampedAsc <= 0}
                  onClick={() => onSelectAscension(clampedAsc - 1)}
                  className="min-w-[38px] min-h-[38px] rounded border-2 border-black bg-white text-black flex items-center justify-center disabled:border-dashed disabled:text-[#666666] cursor-pointer"
                  aria-label="降低进阶等级"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono-num text-xs font-bold min-w-[60px] text-center">
                  {clampedAsc === 0 ? '标准' : `A${clampedAsc}`}
                </span>
                <button
                  type="button"
                  disabled={clampedAsc >= maxUnlockedAsc}
                  onClick={() => onSelectAscension(clampedAsc + 1)}
                  className="min-w-[38px] min-h-[38px] rounded border-2 border-black bg-white text-black flex items-center justify-center disabled:border-dashed disabled:text-[#666666] cursor-pointer"
                  aria-label="提高进阶等级"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            {currentAscDef && (
              <div className="mt-1.5 pt-1.5 border-t border-[#D4D4D4] text-xs leading-snug">
                <span className="font-bold">A{currentAscDef.level} {currentAscDef.title}：</span>
                <span>{currentAscDef.desc}</span>
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onStartRun(selectedHero, clampedAsc)}
              className="sketch-btn min-h-[48px] px-5 py-2.5 bg-black text-white text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              ▶ 开始新局（{hero.name}
              {clampedAsc > 0 ? ` · A${clampedAsc}` : ''}）
            </button>

            {hasSavedRun ? (
              <button
                type="button"
                onClick={onResumeRun}
                className="sketch-btn min-h-[48px] px-4 py-2.5 bg-white text-black text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                继续进度
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenHextechConfig}
                className="sketch-btn min-h-[48px] px-4 py-2.5 bg-white text-black text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>海克斯自定义{isCustomHex ? ' · 已改' : ''}</span>
              </button>
            )}
          </div>

          {/* Secondary Utility Row */}
          <div className={`grid gap-2.5 ${hasSavedRun ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {hasSavedRun && (
              <button
                type="button"
                onClick={onOpenHextechConfig}
                className="min-h-[44px] px-3 py-2 rounded border-2 border-black bg-white text-black text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>海克斯自定义{isCustomHex ? ' · 已改' : ''}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCodex}
              className="min-h-[44px] px-3 py-2 rounded border-2 border-black bg-white text-black text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              <span>海克斯图鉴 ({AUGMENT_COUNT})</span>
            </button>
          </div>

          {/* Compact Records Line (Only when runs exist) */}
          {records.totalRuns > 0 && (
            <div className="pt-2.5 border-t border-black text-xs font-mono-num text-[#666666]">
              {records.totalRuns} 局 · 通关 {records.victories} · {hero.name} F
              {records.bestFloorByHero[selectedHero] || 0}/{TOTAL_RUN_FLOORS}
              {highestCleared >= 0 ? ` · A${highestCleared}` : ''}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
