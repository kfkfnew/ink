import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ACT_META } from '../game/data/ascension';
import { getReachableNodeIds } from '../game/mapGen';
import { MapNode, MapNodeType, SpireMap } from '../game/types';
import { PixelNodeIcon } from './PixelSprites';

interface SpireMapProps {
  act: 1 | 2 | 3;
  map: SpireMap;
  currentNodeId: string | null;
  currentFloor: number;
  scheduledAugmentFloors?: number[];
  onSelectNode: (node: MapNode) => void;
}

const NODE_SHORT: Record<MapNodeType, string> = {
  combat: '战斗',
  elite: '精英',
  campfire: '休整',
  shop: '商店',
  treasure: '宝箱',
  event: '事件',
  boss: 'BOSS',
};

const ROW_HEIGHT = 82;
const TOP_PAD = 56;
const BOTTOM_PAD = 76;
const CANVAS_W = 560;

function getNodePos(node: MapNode, totalFloors: number): { x: number; y: number } {
  const reversedRow = totalFloors - 1 - node.floor;
  const y = TOP_PAD + reversedRow * ROW_HEIGHT;
  if (node.type === 'boss') {
    return { x: CANVAS_W / 2, y };
  }
  const colSpacing = 122;
  const startX = (CANVAS_W - colSpacing * 3) / 2 + 16;
  return { x: startX + node.col * colSpacing, y };
}

export const SpireMapView: React.FC<SpireMapProps> = ({
  act,
  map,
  currentNodeId,
  currentFloor,
  scheduledAugmentFloors = [],
  onSelectNode,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const reachable = getReachableNodeIds(map, currentNodeId);
  const totalHeight = TOP_PAD + (map.totalFloors - 1) * ROW_HEIGHT + BOTTOM_PAD;
  const actMeta = ACT_META[act];
  const floorOffset = actMeta.floorOffset;
  const augmentFloorSet = new Set(scheduledAugmentFloors);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const targetFloor = Math.min(map.totalFloors - 1, currentFloor);
    const reversedRow = map.totalFloors - 1 - targetFloor;
    const targetY = TOP_PAD + reversedRow * ROW_HEIGHT - el.clientHeight * 0.56;
    el.scrollTo({ top: Math.max(0, targetY), behavior: 'auto' });
  }, [currentFloor, map.totalFloors]);

  const handlePageScroll = (direction: 'up' | 'down') => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientHeight * 0.65));
    el.scrollBy({ top: direction === 'up' ? -step : step, behavior: 'auto' });
  };

  const allNodes = map.floors.flat();
  const nodeLookup = new Map<string, MapNode>(allNodes.map((n) => [n.id, n]));

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-white text-black">
      {/* Minimal 1-Line Top Bar (No explanatory copy, discrete page-turn buttons) */}
      <div className="shrink-0 px-3 sm:px-5 py-2 flex items-center justify-between gap-2 border-b-2 border-black bg-white">
        <div className="font-mono-num text-xs sm:text-sm font-bold truncate">
          {actMeta.title} · {currentFloor}/{map.totalFloors}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handlePageScroll('up')}
            className="min-h-[38px] px-2.5 py-1 rounded border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>上翻</span>
          </button>
          <button
            type="button"
            onClick={() => handlePageScroll('down')}
            className="min-h-[38px] px-2.5 py-1 rounded border-2 border-black bg-white text-black text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            <span>下翻</span>
          </button>
        </div>
      </div>

      {/* Full-Width Centered Pixel Spire Map */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-2 sm:px-6 py-4 flex justify-center pb-safe">
        <div
          className="relative w-full max-w-[560px] shrink-0"
          style={{ height: `${totalHeight}px` }}
        >
          {/* Crisp SVG Paths */}
          <svg
            viewBox={`0 0 ${CANVAS_W} ${totalHeight}`}
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {Array.from({ length: map.totalFloors }).map((_, f) => {
              const y = TOP_PAD + (map.totalFloors - 1 - f) * ROW_HEIGHT;
              return (
                <line
                  key={f}
                  x1={38}
                  y1={y}
                  x2={CANVAS_W - 8}
                  y2={y}
                  stroke="#D4D4D4"
                  strokeDasharray="4 6"
                />
              );
            })}

            {allNodes.map((node) => {
              const from = getNodePos(node, map.totalFloors);
              return node.nextIds.map((nid) => {
                const target = nodeLookup.get(nid);
                if (!target) return null;
                const to = getNodePos(target, map.totalFloors);
                const isActiveEdge = node.id === currentNodeId && reachable.has(target.id);
                const isTraversed = node.visited && target.visited;
                return (
                  <path
                    key={`${node.id}-${target.id}`}
                    d={`M ${from.x} ${from.y} L ${to.x} ${to.y}`}
                    fill="none"
                    stroke={isActiveEdge || isTraversed ? '#000000' : '#666666'}
                    strokeWidth={isActiveEdge ? 3.2 : isTraversed ? 2.4 : 1.6}
                    strokeDasharray={isTraversed || isActiveEdge ? undefined : '5 5'}
                  />
                );
              });
            })}
          </svg>

          {/* Floor Number Labels + Custom Hextech ★ Indicator */}
          {Array.from({ length: map.totalFloors }).map((_, f) => {
            const y = TOP_PAD + (map.totalFloors - 1 - f) * ROW_HEIGHT;
            const globalFloor = floorOffset + f + 1;
            const hasHex = augmentFloorSet.has(globalFloor);
            return (
              <span
                key={`fl-${f}`}
                style={{ top: `${y}px` }}
                className="absolute left-0.5 -translate-y-1/2 font-mono-num text-[11px] font-bold text-black pointer-events-none select-none whitespace-nowrap"
              >
                F{globalFloor}
                {hasHex ? '★' : ''}
              </span>
            );
          })}

          {/* Pixel Map Nodes */}
          {allNodes.map((node) => {
            const pos = getNodePos(node, map.totalFloors);
            const leftPct = (pos.x / CANVAS_W) * 100;
            const isReachable = reachable.has(node.id);
            const isCurrent = node.id === currentNodeId;
            const isBoss = node.type === 'boss';

            return (
              <div
                key={node.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${leftPct}%`, top: `${pos.y}px` }}
              >
                <button
                  type="button"
                  disabled={!isReachable}
                  onClick={() => isReachable && onSelectNode(node)}
                  className={[
                    'min-h-[44px] px-2.5 py-1.5 rounded border-2 text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1.5',
                    isBoss ? 'min-w-[88px]' : 'min-w-[68px]',
                    isReachable
                      ? 'bg-black text-white border-black shadow-[2px_2px_0_#666666] cursor-pointer'
                      : isCurrent
                      ? 'bg-[#D4D4D4] text-black border-black ring-2 ring-black cursor-default'
                      : node.visited
                      ? 'bg-white text-[#666666] border-[#666666] line-through cursor-default'
                      : 'bg-white text-black border-dashed border-[#666666] cursor-not-allowed',
                  ].join(' ')}
                >
                  <PixelNodeIcon
                    type={node.type}
                    className={isBoss ? 'w-5 h-5' : 'w-4 h-4'}
                    invert={isReachable}
                  />
                  <span>{NODE_SHORT[node.type]}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
