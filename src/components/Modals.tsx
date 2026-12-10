import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { ACT_META, ASCENSION_LEVELS, TOTAL_RUN_FLOORS } from '../game/data/ascension';
import { AUGMENT_DEFS, AUGMENT_TIER_META } from '../game/data/augments';
import { CARD_DEFS, HEROES } from '../game/data/cards';
import { RELIC_DEFS } from '../game/data/relics';
import { CardInstance, RunState } from '../game/types';
import { CardView } from './CardView';
import { AnimeHeroPortrait } from './AnimeCharacterArt';
import { PixelHexSeal, PixelRelicIcon } from './PixelSprites';

// ===================== 1. DECK / PILE / PICKER MODAL =====================
interface DeckModalProps {
  title: string;
  cards: CardInstance[];
  mode: 'view' | 'upgrade' | 'remove' | 'duplicate';
  onSelectCard?: (card: CardInstance) => void;
  onClose: () => void;
}

export const DeckModal: React.FC<DeckModalProps> = ({
  title,
  cards,
  mode,
  onSelectCard,
  onClose,
}) => {
  const [confirmUpgradeCard, setConfirmUpgradeCard] = useState<CardInstance | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const displayCards =
    mode === 'upgrade'
      ? cards.filter((c) => !c.upgraded && CARD_DEFS[c.defId].type !== 'status')
      : cards;

  const pageScroll = (dir: 'up' | 'down') => {
    const el = bodyRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientHeight * 0.72));
    el.scrollBy({ top: dir === 'up' ? -step : step, behavior: 'auto' });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-white/95 flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88dvh] flex flex-col overflow-hidden bg-white border-2 border-black shadow-[3px_3px_0_#000] text-black"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b-2 border-black bg-[#D4D4D4] flex items-center justify-between gap-3 shrink-0">
          <h3 className="text-base sm:text-lg font-bold text-black truncate">{title}</h3>
          <div className="flex items-center gap-1.5 shrink-0">
            {!confirmUpgradeCard && displayCards.length > 4 && (
              <>
                <button
                  type="button"
                  onClick={() => pageScroll('up')}
                  aria-label="上一页"
                  className="min-w-[38px] min-h-[38px] border-2 border-black bg-white text-black flex items-center justify-center cursor-pointer"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => pageScroll('down')}
                  aria-label="下一页"
                  className="min-w-[38px] min-h-[38px] border-2 border-black bg-white text-black flex items-center justify-center cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="min-w-[38px] min-h-[38px] border-2 border-black bg-white text-black flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {confirmUpgradeCard ? (
          <div className="p-4 sm:p-6 flex flex-col items-center justify-center flex-1 overflow-y-auto bg-white">
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <CardView card={confirmUpgradeCard} playable={false} />
              <span className="text-2xl sm:text-3xl font-bold text-black">→</span>
              <CardView card={{ ...confirmUpgradeCard, upgraded: true }} playable />
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmUpgradeCard(null)}
                className="min-h-[44px] border-2 border-black bg-white text-black px-5 py-2 text-sm font-bold cursor-pointer"
              >
                返回
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectCard?.(confirmUpgradeCard);
                  setConfirmUpgradeCard(null);
                }}
                className="min-h-[44px] border-2 border-black bg-black text-white px-6 py-2 text-sm font-bold cursor-pointer"
              >
                确认升级
              </button>
            </div>
          </div>
        ) : (
          <div ref={bodyRef} className="p-4 sm:p-6 overflow-y-auto flex-1 bg-white">
            {displayCards.length === 0 ? (
              <div className="py-12 text-center text-sm font-bold text-[#666666]">空</div>
            ) : (
              <div className="flex flex-wrap justify-center gap-2.5 sm:gap-4">
                {displayCards.map((c) => (
                  <CardView
                    key={c.uid}
                    card={c}
                    compact
                    playable={mode !== 'view'}
                    onClick={
                      mode === 'upgrade'
                        ? () => setConfirmUpgradeCard(c)
                        : mode !== 'view' && onSelectCard
                        ? () => onSelectCard(c)
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ===================== 2. PAUSE MODAL =====================
interface PauseModalProps {
  muted: boolean;
  onToggleMute: () => void;
  onEinkRefresh: () => void;
  onResume: () => void;
  onRestartSameHero: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  muted,
  onToggleMute,
  onEinkRefresh,
  onResume,
  onRestartSameHero,
  onReturnTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-white/95 flex items-center justify-center p-4"
      onClick={onResume}
    >
      <div
        className="max-w-xs w-full bg-white border-2 border-black shadow-[3px_3px_0_#000] overflow-hidden text-black"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-2.5 border-b-2 border-black bg-[#D4D4D4] flex items-center justify-between">
          <h3 className="text-base font-bold text-black">菜单</h3>
          <button
            type="button"
            onClick={onResume}
            aria-label="关闭"
            className="w-8 h-8 border-2 border-black bg-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[44px] border-2 border-black bg-black text-white py-2 text-sm font-bold cursor-pointer"
          >
            继续
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[44px] border-2 border-black bg-white text-black py-2 text-xs font-bold cursor-pointer"
            >
              音效：{muted ? '关' : '开'}
            </button>
            <button
              type="button"
              onClick={() => {
                onResume();
                onEinkRefresh();
              }}
              className="min-h-[44px] border-2 border-black bg-white text-black py-2 text-xs font-bold cursor-pointer"
            >
              清残影
            </button>
          </div>
          <button
            type="button"
            onClick={onRestartSameHero}
            className="w-full min-h-[42px] border-2 border-black bg-[#D4D4D4] text-black py-2 text-xs font-bold cursor-pointer"
          >
            重开本局
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full min-h-[42px] border-2 border-black bg-white text-black py-2 text-xs font-bold cursor-pointer"
          >
            返回标题
          </button>
        </div>
      </div>
    </div>
  );
};

// ===================== 3. VICTORY / GAME OVER MODAL =====================
interface EndRunModalProps {
  run: RunState;
  victory: boolean;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export const EndRunModal: React.FC<EndRunModalProps> = ({
  run,
  victory,
  onPlayAgain,
  onReturnTitle,
}) => {
  const hero = HEROES[run.heroId];
  const unlockedAsc = run.newlyUnlockedAscension ?? null;
  const unlockedDef = unlockedAsc ? ASCENSION_LEVELS[unlockedAsc - 1] : null;

  return (
    <div className="w-full h-full flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-white">
      <div className="max-w-xl w-full border-2 border-black bg-white shadow-[4px_4px_0_#000] overflow-hidden text-black">
        {/* Top Banner */}
        <div
          className={`px-5 py-4 border-b-2 border-black flex items-center gap-4 ${
            victory ? 'bg-black text-white' : 'bg-[#D4D4D4] text-black'
          }`}
        >
          <AnimeHeroPortrait
            heroId={run.heroId}
            className={`w-16 h-16 shrink-0 border-2 ${victory ? 'border-white' : 'border-black'}`}
          />
          <div className="min-w-0 flex-1 text-left">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
              <span className="font-bold">{ACT_META[run.act ?? 1].shortTitle}</span>
              <span>·</span>
              <span className="font-bold">{hero.name}</span>
              {(run.ascension ?? 0) > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[11px] font-bold border ${
                    victory ? 'border-white bg-white text-black' : 'border-black bg-black text-white'
                  }`}
                >
                  A{run.ascension}
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold mt-1">
              {victory ? '三幕登顶' : '冒险止步'}
            </h2>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {victory && unlockedAsc && unlockedDef && (
            <div className="p-3 border-2 border-black bg-[#D4D4D4] text-xs text-left">
              <div className="font-bold text-black">
                ★ 解锁进阶 {unlockedAsc} · {unlockedDef.title}
              </div>
              <div className="mt-0.5 text-black">{unlockedDef.desc}</div>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-2.5 border-2 border-black bg-[#D4D4D4]">
              <div className="text-[11px] font-bold text-black">层数</div>
              <div className="font-mono-num text-xl font-bold text-black mt-0.5">
                {Math.max(1, run.floor)}/{TOTAL_RUN_FLOORS}
              </div>
            </div>
            <div className="p-2.5 border-2 border-black bg-white">
              <div className="text-[11px] font-bold text-[#666666]">击杀</div>
              <div className="font-mono-num text-xl font-bold text-black mt-0.5">
                {run.stats.enemiesDefeated}
              </div>
            </div>
            <div className="p-2.5 border-2 border-black bg-white">
              <div className="text-[11px] font-bold text-[#666666]">出牌</div>
              <div className="font-mono-num text-xl font-bold text-black mt-0.5">
                {run.stats.cardsPlayed}
              </div>
            </div>
            <div className="p-2.5 border-2 border-black bg-white">
              <div className="text-[11px] font-bold text-[#666666]">伤害</div>
              <div className="font-mono-num text-xl font-bold text-black mt-0.5">
                {run.stats.damageDealt}
              </div>
            </div>
          </div>

          {/* Augments */}
          {run.augments.length > 0 && (
            <div className="pt-3 border-t-2 border-black text-left">
              <div className="text-xs font-bold text-black mb-2">
                海克斯（{run.augments.length}）
              </div>
              <div className="flex flex-wrap gap-1.5">
                {run.augments.map((aid) => {
                  const aug = AUGMENT_DEFS[aid];
                  if (!aug) return null;
                  return (
                    <div
                      key={aid}
                      title={`[+] ${aug.benefit}  [-] ${aug.drawback}`}
                      className="flex items-center gap-1.5 text-xs text-black bg-[#D4D4D4] px-2 py-1 border border-black"
                    >
                      <PixelHexSeal tier={aug.tier} className="w-4 h-4 shrink-0" />
                      <span className="font-bold">{aug.name}</span>
                      <span className="text-[10px] font-mono-num">
                        {AUGMENT_TIER_META[aug.tier].badge}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Relics */}
          <div className="pt-3 border-t-2 border-black text-left">
            <div className="text-xs font-bold text-black mb-2">
              遗物（{run.relics.length}） · 牌组（{run.deck.length}）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {run.relics.map((rid) => {
                const r = RELIC_DEFS[rid];
                if (!r) return null;
                return (
                  <div
                    key={rid}
                    title={r.description}
                    className="flex items-center gap-1.5 text-xs text-black bg-white px-2 py-1 border border-black"
                  >
                    <PixelRelicIcon className="w-4 h-4 shrink-0" />
                    <span className="font-bold">{r.name}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="min-h-[44px] border-2 border-black bg-black text-white px-6 py-2 text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              再来一局
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="min-h-[44px] border-2 border-black bg-white text-black px-5 py-2 text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              返回标题
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
