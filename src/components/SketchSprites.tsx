import React from 'react';
import { HeroClassId, MapNodeType, StatusType } from '../game/types';

export const TitleLogoSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 420 120" className={className} fill="none" aria-label="墨迹尖塔 Inkspire">
    {/* Decorative fountain pen nib emblem */}
    <g transform="translate(8, 12)">
      <path
        d="M28 6 L46 38 L34 62 L22 62 L10 38 Z"
        stroke="#1B2432"
        strokeWidth="2.8"
        strokeLinejoin="round"
        fill="#FCFBF7"
      />
      <line x1="28" y1="6" x2="28" y2="36" stroke="#1B2432" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="28" cy="39" r="3.8" fill="#C93333" stroke="#1B2432" strokeWidth="1.8" />
      <path d="M20 62 H36 L34 72 H22 Z" fill="#1F57A4" stroke="#1B2432" strokeWidth="2.2" />
      {/* Ink droplets */}
      <circle cx="14" cy="14" r="2.2" fill="#1B2432" />
      <circle cx="46" cy="18" r="1.8" fill="#C93333" />
    </g>
    {/* Hand-lettered title */}
    <text
      x="68"
      y="68"
      fill="#1B2432"
      fontSize="54"
      fontWeight="700"
      className="font-sketch"
      letterSpacing="4"
    >
      墨迹尖塔
    </text>
    {/* Hand-drawn red underline swoosh */}
    <path
      d="M68 80 Q 175 73, 285 81 T 378 76"
      stroke="#C93333"
      strokeWidth="3.2"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M72 86 Q 190 83, 310 88"
      stroke="#1F57A4"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeDasharray="6 5"
      fill="none"
    />
    <text
      x="72"
      y="108"
      fill="#5A6475"
      fontSize="14"
      fontWeight="700"
      className="font-mono-num"
      letterSpacing="5"
    >
      INKSPIRE · NOTEBOOK DECKBUILDER
    </text>
  </svg>
);

export const HeroSprite: React.FC<{
  heroId: HeroClassId;
  anim?: 'idle' | 'attack' | 'hit' | 'block';
  className?: string;
}> = ({ heroId, anim = 'idle', className = 'w-40 h-44' }) => {
  const animClass =
    anim === 'attack'
      ? 'animate-lunge-right'
      : anim === 'hit'
      ? 'animate-hit-recoil'
      : 'animate-breathe';

  return (
    <svg viewBox="0 0 160 175" className={`${className} ${animClass} select-none`} fill="none">
      {/* Ground doodle shadow */}
      <ellipse cx="74" cy="158" rx="38" ry="7" fill="#1B2432" fillOpacity="0.12" />
      <path d="M40 158 Q74 162 110 157" stroke="#1B2432" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.4" />

      {heroId === 'swordsman' && (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Flowing red bandana */}
          <path d="M62 42 Q40 38 30 50 Q42 52 58 48" fill="#C93333" stroke="#1B2432" strokeWidth="2.2" />
          {/* Head */}
          <circle cx="72" cy="44" r="15" fill="#FCFBF7" />
          {/* Confident eyes */}
          <path d="M74 41 L80 43" strokeWidth="2.4" />
          <circle cx="78" cy="45" r="1.4" fill="#1B2432" />
          <path d="M72 51 Q77 53 81 50" strokeWidth="2" />
          {/* Stick body & legs */}
          <path d="M72 59 L70 108" />
          <path d="M70 108 L54 152" />
          <path d="M70 108 L88 152" />
          {/* Back arm holding ruler shield */}
          <path d="M71 74 L46 92" />
          <g transform="translate(26, 70) rotate(-10)">
            <rect x="0" y="0" width="22" height="54" rx="3" fill="#E9EEF7" stroke="#1F57A4" strokeWidth="2.6" />
            <line x1="0" y1="10" x2="8" y2="10" stroke="#1F57A4" strokeWidth="1.8" />
            <line x1="0" y1="20" x2="11" y2="20" stroke="#1F57A4" strokeWidth="1.8" />
            <line x1="0" y1="30" x2="8" y2="30" stroke="#1F57A4" strokeWidth="1.8" />
            <line x1="0" y1="40" x2="11" y2="40" stroke="#1F57A4" strokeWidth="1.8" />
          </g>
          {/* Front arm holding giant Fountain Pen Sword */}
          <path d="M72 74 L100 84" />
          <g transform="translate(96, 86) rotate(-35)">
            {/* Pen handle */}
            <rect x="-10" y="-5" width="38" height="10" rx="3" fill="#1F57A4" stroke="#1B2432" strokeWidth="2.4" />
            {/* Guard */}
            <line x1="28" y1="-12" x2="28" y2="12" stroke="#B9770E" strokeWidth="3.5" />
            {/* Giant fountain pen nib blade */}
            <path d="M28 -7 L66 0 L28 7 Z" fill="#FCFBF7" stroke="#1B2432" strokeWidth="2.6" />
            <line x1="42" y1="0" x2="64" y2="0" stroke="#C93333" strokeWidth="2" />
            <circle cx="40" cy="0" r="2.2" fill="#C93333" stroke="none" />
          </g>
        </g>
      )}

      {heroId === 'eraser' && (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Wizard paper hat */}
          <path d="M52 38 L74 8 L92 38 Z" fill="#E9EEF7" stroke="#1F57A4" strokeWidth="2.6" />
          <path d="M46 39 Q72 34 98 39" stroke="#1F57A4" strokeWidth="3" />
          <circle cx="74" cy="24" r="3" fill="#C93333" stroke="none" />
          {/* Head */}
          <circle cx="72" cy="52" r="14" fill="#FCFBF7" />
          {/* Glasses */}
          <circle cx="70" cy="51" r="4" strokeWidth="2" fill="#FCFBF7" />
          <circle cx="80" cy="51" r="4" strokeWidth="2" fill="#FCFBF7" />
          <line x1="74" y1="51" x2="76" y2="51" strokeWidth="2" />
          {/* Cloak / robe body */}
          <path d="M72 66 L52 126 Q72 132 92 126 Z" fill="#FBE4E6" stroke="#1B2432" strokeWidth="2.8" />
          {/* Legs */}
          <path d="M64 128 L58 153" />
          <path d="M80 128 L86 153" />
          {/* Left arm holding floating pink eraser block */}
          <path d="M64 82 L40 94" />
          <g transform="translate(18, 72) rotate(-14)">
            <rect x="0" y="0" width="30" height="20" rx="4" fill="#F29CB0" stroke="#1B2432" strokeWidth="2.4" />
            <rect x="0" y="0" width="12" height="20" rx="2" fill="#1F57A4" stroke="#1B2432" strokeWidth="2.2" />
          </g>
          {/* Right arm casting eraser wand */}
          <path d="M80 82 L108 74" />
          <line x1="106" y1="90" x2="128" y2="48" stroke="#1B2432" strokeWidth="3" />
          <rect x="122" y="38" width="12" height="12" rx="2" transform="rotate(24 128 44)" fill="#F29CB0" stroke="#1B2432" strokeWidth="2.2" />
          {/* Floating sparkles / crumbs */}
          <circle cx="136" cy="30" r="2.5" fill="#1F57A4" stroke="none" />
          <circle cx="116" cy="30" r="2" fill="#C93333" stroke="none" />
          <circle cx="142" cy="46" r="2" fill="#F29CB0" stroke="none" />
        </g>
      )}

      {heroId === 'ranger' && (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Flowing emerald scarf */}
          <path d="M62 56 Q34 58 24 74 Q42 74 64 64" fill="#1E7D58" stroke="#1B2432" strokeWidth="2.2" />
          {/* Hood / Head */}
          <path d="M56 54 Q56 26 76 28 Q92 30 90 54 Z" fill="#E3F2EC" stroke="#1E7D58" strokeWidth="2.6" />
          <circle cx="74" cy="45" r="12" fill="#FCFBF7" />
          {/* Sharp focused eye */}
          <path d="M75 43 L83 44 L78 46" strokeWidth="2.2" />
          {/* Agile crouching stick body */}
          <path d="M72 58 L66 104" />
          <path d="M66 104 L46 150" />
          <path d="M66 104 L92 148" />
          {/* Back arm with ink flask */}
          <path d="M70 72 L46 90" />
          <path d="M36 92 L48 92 L50 108 Q42 112 34 108 Z" fill="#1E7D58" stroke="#1B2432" strokeWidth="2.2" />
          {/* Front arm with twin pen-nib daggers */}
          <path d="M71 72 L102 74" />
          <path d="M100 74 L132 62 L108 82 Z" fill="#1B2432" stroke="#1B2432" strokeWidth="2" />
          <path d="M96 86 L126 96 L98 94 Z" fill="#1E7D58" stroke="#1B2432" strokeWidth="2" />
          {/* Flying ink droplets */}
          <circle cx="136" cy="56" r="2.6" fill="#1E7D58" stroke="none" />
          <circle cx="144" cy="70" r="2" fill="#1B2432" stroke="none" />
        </g>
      )}
    </svg>
  );
};

export const EnemySprite: React.FC<{
  sprite: string;
  anim?: 'idle' | 'attack' | 'hit';
  isBoss?: boolean;
  className?: string;
}> = ({ sprite, anim = 'idle', isBoss = false, className }) => {
  const animClass =
    anim === 'attack'
      ? 'animate-lunge-left'
      : anim === 'hit'
      ? 'animate-hit-recoil'
      : 'animate-breathe';

  const sizeClass = className ?? (isBoss ? 'w-52 h-52' : 'w-36 h-36');

  return (
    <svg viewBox="0 0 160 160" className={`${sizeClass} ${animClass} select-none`} fill="none">
      <ellipse cx="80" cy="146" rx={isBoss ? 52 : 34} ry="7" fill="#1B2432" fillOpacity="0.12" />

      {sprite === 'red_pen' || sprite === 'red_pen_elite' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {/* Angry Red Pen monster */}
          <g transform="rotate(-12 80 80)">
            <rect x="64" y="34" width="32" height="74" rx="6" fill="#C93333" />
            <path d="M64 108 L80 134 L96 108 Z" fill="#FCFBF7" />
            <path d="M74 124 L80 134 L86 124 Z" fill="#C93333" />
            {/* Angry eyebrows & eyes */}
            <line x1="69" y1="54" x2="77" y2="59" stroke="#FCFBF7" strokeWidth="2.8" />
            <line x1="91" y1="54" x2="83" y2="59" stroke="#FCFBF7" strokeWidth="2.8" />
            <circle cx="73" cy="63" r="2.2" fill="#FCFBF7" stroke="none" />
            <circle cx="87" cy="63" r="2.2" fill="#FCFBF7" stroke="none" />
            <path d="M71 76 Q80 70 89 76" stroke="#FCFBF7" strokeWidth="2.4" />
          </g>
          {/* Stick limbs */}
          <path d="M62 76 L38 66" />
          <path d="M98 84 L120 74" />
          <path d="M72 114 L64 142" />
          <path d="M88 114 L98 142" />
          {sprite === 'red_pen_elite' && (
            <path d="M60 28 L72 16 L80 28 L88 16 L98 28" stroke="#B9770E" strokeWidth="3" />
          )}
        </g>
      ) : sprite === 'blue_pen' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <g transform="rotate(8 80 80)">
            <rect x="64" y="32" width="32" height="74" rx="6" fill="#1F57A4" />
            <path d="M64 106 L80 132 L96 106 Z" fill="#FCFBF7" />
            <circle cx="74" cy="58" r="5" fill="#FCFBF7" strokeWidth="2" />
            <circle cx="86" cy="58" r="5" fill="#FCFBF7" strokeWidth="2" />
            <circle cx="74" cy="58" r="1.5" fill="#1B2432" stroke="none" />
            <circle cx="86" cy="58" r="1.5" fill="#1B2432" stroke="none" />
            <line x1="74" y1="74" x2="86" y2="74" stroke="#FCFBF7" strokeWidth="2.2" />
          </g>
          <path d="M60 76 L36 86" />
          <path d="M98 76 L122 86" />
          <path d="M72 112 L64 142" />
          <path d="M88 112 L98 142" />
        </g>
      ) : sprite === 'eraser_slime' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M36 124 Q30 76 58 66 Q78 54 104 68 Q130 82 122 124 Q80 134 36 124 Z"
            fill="#F4D8DC"
          />
          <circle cx="62" cy="96" r="4.5" fill="#1B2432" stroke="none" />
          <circle cx="94" cy="94" r="4.5" fill="#1B2432" stroke="none" />
          <path d="M68 110 Q78 102 88 110" strokeWidth="2.6" />
          {/* Little floating crumbs */}
          <circle cx="42" cy="64" r="4" fill="#FCFBF7" />
          <circle cx="118" cy="62" r="5" fill="#F4D8DC" />
          <circle cx="82" cy="48" r="3" fill="#FCFBF7" />
        </g>
      ) : sprite === 'origami_bat' ? (
        <g stroke="#1B2432" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          {/* Paper folded wings */}
          <path d="M80 78 L24 44 L44 94 L80 86 Z" fill="#FCFBF7" />
          <path d="M80 78 L136 44 L116 94 L80 86 Z" fill="#E9EEF7" />
          <path d="M66 68 L80 54 L94 68 L80 96 Z" fill="#FCFBF7" />
          {/* Fold lines */}
          <line x1="24" y1="44" x2="62" y2="76" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="136" y1="44" x2="98" y2="76" strokeWidth="1.5" strokeDasharray="3 3" />
          {/* Eyes */}
          <circle cx="74" cy="70" r="2.5" fill="#C93333" stroke="none" />
          <circle cx="86" cy="70" r="2.5" fill="#C93333" stroke="none" />
        </g>
      ) : sprite === 'pencil_grunt' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="80" cy="46" r="14" fill="#FCFBF7" />
          <path d="M72 43 L77 45 M88 43 L83 45" strokeWidth="2.4" />
          <path d="M80 60 L80 108" />
          <path d="M80 108 L64 142 M80 108 L96 142" />
          <path d="M80 74 L50 86" />
          <path d="M80 74 L106 88" />
          {/* Giant yellow pencil spear */}
          <g transform="translate(26, 78) rotate(-15)">
            <rect x="0" y="-6" width="66" height="12" fill="#F2C94C" stroke="#1B2432" strokeWidth="2.4" />
            <path d="M0 -6 L-16 0 L0 6 Z" fill="#FCFBF7" />
            <path d="M-10 -2.5 L-16 0 L-10 2.5 Z" fill="#1B2432" />
            <rect x="66" y="-6" width="10" height="12" fill="#F29CB0" />
          </g>
        </g>
      ) : sprite === 'stapler_guard' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {/* Heavy metallic stapler jaws */}
          <path d="M34 114 L126 114 L122 128 L38 128 Z" fill="#5A6475" />
          <path d="M36 96 L124 64 L130 82 L44 112 Z" fill="#2D3A4F" />
          {/* Teeth staples */}
          <path d="M46 108 L46 116 M58 104 L58 114 M70 100 L70 112" stroke="#FCFBF7" strokeWidth="2.8" />
          {/* Glowing angry eye */}
          <circle cx="102" cy="82" r="5" fill="#C93333" stroke="#FCFBF7" strokeWidth="2" />
          {/* Legs */}
          <path d="M56 128 L52 144 M104 128 L108 144" />
        </g>
      ) : sprite === 'compass_assassin' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {/* Geometry compass legs */}
          <circle cx="80" cy="36" r="12" fill="#E9EEF7" />
          <rect x="75" y="18" width="10" height="10" rx="2" fill="#1B2432" />
          <circle cx="76" cy="36" r="2.2" fill="#C93333" stroke="none" />
          <circle cx="84" cy="36" r="2.2" fill="#C93333" stroke="none" />
          {/* Sharp needle legs */}
          <path d="M74 48 L44 142" strokeWidth="3.6" />
          <path d="M86 48 L116 142" strokeWidth="3.6" />
          {/* Crossbar */}
          <path d="M58 96 Q80 104 102 96" stroke="#1F57A4" strokeWidth="2.6" />
          {/* Mini pencil blade */}
          <path d="M106 114 L124 104 L118 134" stroke="#C93333" strokeWidth="2.6" />
        </g>
      ) : sprite === 'whiteout_ghost' ? (
        <g stroke="#1B2432" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M44 128 Q42 54 80 42 Q118 54 116 128 L102 118 L88 130 L74 118 L60 130 Z"
            fill="#FFFFFF"
          />
          <ellipse cx="68" cy="78" rx="5" ry="7" fill="#1B2432" />
          <ellipse cx="92" cy="78" rx="5" ry="7" fill="#1B2432" />
          <circle cx="80" cy="98" r="5" fill="#1F57A4" fillOpacity="0.25" />
          <path d="M36 74 Q24 64 34 52" stroke="#1F57A4" strokeDasharray="3 3" />
          <path d="M124 74 Q136 64 126 52" stroke="#1F57A4" strokeDasharray="3 3" />
        </g>
      ) : sprite === 'shredder_golem' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="40" y="42" width="80" height="82" rx="8" fill="#D9DFE8" />
          <rect x="52" y="56" width="56" height="16" fill="#1B2432" />
          <circle cx="66" cy="64" r="3" fill="#C93333" stroke="none" />
          <circle cx="94" cy="64" r="3" fill="#C93333" stroke="none" />
          {/* Shredded paper strips hanging out */}
          <path d="M52 96 L52 138 M64 96 L64 142 M76 96 L76 136 M88 96 L88 142 M100 96 L100 138" stroke="#FCFBF7" strokeWidth="4" />
          <path d="M52 96 L52 138 M64 96 L64 142 M76 96 L76 136 M88 96 L88 142 M100 96 L100 138" stroke="#1B2432" strokeWidth="1.5" />
          <path d="M40 76 L22 92 M120 76 L138 92" strokeWidth="3.8" />
        </g>
      ) : sprite === 'chalk_lord' ? (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Giant Chalkboard Eraser Elite */}
          <rect x="34" y="46" width="92" height="58" rx="8" fill="#D4A373" />
          <rect x="34" y="92" width="92" height="22" rx="4" fill="#3D405B" />
          {/* Crown */}
          <path d="M54 46 L62 24 L80 38 L98 24 L106 46 Z" fill="#F2C94C" />
          {/* Fierce face */}
          <path d="M52 66 L68 72 M108 66 L92 72" strokeWidth="3.2" />
          <circle cx="62" cy="76" r="3.5" fill="#C93333" stroke="none" />
          <circle cx="98" cy="76" r="3.5" fill="#C93333" stroke="none" />
          {/* Dust clouds */}
          <circle cx="24" cy="116" r="7" fill="#FCFBF7" strokeDasharray="3 2" />
          <circle cx="136" cy="112" r="8" fill="#FCFBF7" strokeDasharray="3 2" />
          <path d="M56 114 L50 144 M104 114 L110 144" />
        </g>
      ) : sprite === 'ruler_knight' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          {/* Helmeted stick knight with giant steel ruler */}
          <rect x="62" y="28" width="36" height="30" rx="6" fill="#CBD5E1" />
          <line x1="66" y1="42" x2="94" y2="42" strokeWidth="4" />
          <path d="M80 28 L80 14 L96 20" stroke="#C93333" strokeWidth="3.2" />
          <rect x="60" y="58" width="40" height="52" rx="4" fill="#E2E8F0" />
          <path d="M68 110 L62 144 M92 110 L98 144" />
          {/* Steel Ruler Greatsword */}
          <rect x="24" y="34" width="18" height="92" rx="2" fill="#94A3B8" />
          <path d="M24 46 H32 M24 58 H35 M24 70 H32 M24 82 H35 M24 94 H32 M24 106 H35" stroke="#1B2432" strokeWidth="1.8" />
          <path d="M60 72 L42 78" />
          <path d="M100 72 L124 86" />
        </g>
      ) : sprite === 'ink_vortex' ? (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Boss 1: Swirling Ink Vortex */}
          <path
            d="M80 138 Q48 118 54 92 Q28 74 44 46 Q68 20 106 32 Q136 52 118 86 Q128 114 80 138 Z"
            fill="#1B2432"
          />
          <path d="M48 64 Q80 42 112 64" stroke="#FCFBF7" strokeWidth="2.5" fill="none" />
          <path d="M54 96 Q80 112 108 92" stroke="#1F57A4" strokeWidth="2.8" fill="none" />
          {/* Glowing boss eyes */}
          <path d="M56 72 L72 78 L58 84 Z" fill="#C93333" stroke="#FCFBF7" strokeWidth="1.5" />
          <path d="M104 72 L88 78 L102 84 Z" fill="#C93333" stroke="#FCFBF7" strokeWidth="1.5" />
          {/* Orbiting ink spears */}
          <path d="M18 42 L34 52" stroke="#1B2432" strokeWidth="3.5" />
          <path d="M142 38 L126 50" stroke="#C93333" strokeWidth="3.5" />
          <circle cx="24" cy="96" r="5" fill="#1B2432" />
          <circle cx="136" cy="102" r="6" fill="#1F57A4" />
        </g>
      ) : sprite === 'ink_cultist' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M80 26 L114 134 H46 Z" fill="#2D3A4F" />
          <path d="M62 60 Q80 34 98 60 Z" fill="#1B2432" />
          <circle cx="74" cy="54" r="2.6" fill="#F2C94C" stroke="none" />
          <circle cx="86" cy="54" r="2.6" fill="#F2C94C" stroke="none" />
          <path d="M56 88 L30 62 M104 88 L130 62" strokeWidth="3.2" />
          <circle cx="30" cy="56" r="5" fill="#C93333" />
          <circle cx="130" cy="56" r="5" fill="#1F57A4" />
        </g>
      ) : sprite === 'paperclip_beetle' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="80" cy="96" rx="42" ry="30" fill="#CBD5E1" />
          <path d="M46 96 Q80 62 114 96" stroke="#1F57A4" strokeWidth="3.2" />
          <path d="M58 84 H102 M56 104 H104" stroke="#5A6475" strokeWidth="2.2" />
          <circle cx="54" cy="92" r="3" fill="#C93333" stroke="none" />
          <path d="M44 122 L34 140 M66 126 L62 142 M94 126 L98 142 M116 122 L126 140" />
        </g>
      ) : sprite === 'crimson_stamp' ? (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M66 30 Q80 14 94 30 L88 76 H72 Z" fill="#B9770E" />
          <rect x="34" y="76" width="92" height="32" rx="5" fill="#C93333" />
          <rect x="42" y="108" width="76" height="12" rx="2" fill="#1B2432" />
          <circle cx="62" cy="92" r="4" fill="#FCFBF7" stroke="none" />
          <circle cx="98" cy="92" r="4" fill="#FCFBF7" stroke="none" />
          <path d="M54 84 L68 88 M106 84 L92 88" stroke="#FCFBF7" strokeWidth="2.6" />
        </g>
      ) : sprite === 'tape_mummy' ? (
        <g stroke="#1B2432" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="52" y="34" width="56" height="92" rx="14" fill="#FCFBF7" />
          <path d="M52 54 L108 48 M52 72 L108 78 M52 94 L108 88 M52 112 L108 116" stroke="#5A6475" strokeWidth="2.4" />
          <circle cx="68" cy="58" r="3.5" fill="#1E7D58" stroke="none" />
          <circle cx="92" cy="58" r="3.5" fill="#1E7D58" stroke="none" />
          <path d="M52 76 L26 88 M108 76 L134 88" strokeWidth="3.5" />
          <path d="M66 126 L60 144 M94 126 L100 144" />
        </g>
      ) : sprite === 'quill_cleric' ? (
        <g stroke="#1B2432" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M80 20 Q116 42 104 94 L80 132 L56 94 Q44 42 80 20 Z" fill="#E9F5F0" />
          <line x1="80" y1="22" x2="80" y2="132" stroke="#1E7D58" strokeWidth="2.6" />
          <circle cx="69" cy="68" r="3.2" fill="#1B2432" stroke="none" />
          <circle cx="91" cy="68" r="3.2" fill="#1B2432" stroke="none" />
          <path d="M72 82 H88 M80 74 V90" stroke="#1E7D58" strokeWidth="3" />
        </g>
      ) : sprite === 'fountain_shogun' ? (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M48 44 L80 22 L112 44 L100 58 H60 Z" fill="#1F57A4" />
          <path d="M40 34 L62 46 M120 34 L98 46" stroke="#F2C94C" strokeWidth="3.4" />
          <rect x="54" y="58" width="52" height="58" rx="6" fill="#2D3A4F" />
          <circle cx="70" cy="74" r="3.5" fill="#C93333" stroke="none" />
          <circle cx="90" cy="74" r="3.5" fill="#C93333" stroke="none" />
          <path d="M30 56 L54 84 M130 56 L106 84" strokeWidth="3.6" />
          <path d="M26 24 L34 60 M134 24 L126 60" stroke="#C93333" strokeWidth="3.4" />
          <path d="M66 116 L60 144 M94 116 L100 144" />
        </g>
      ) : sprite === 'guillotine_cutter' ? (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="30" y="96" width="100" height="32" rx="4" fill="#CBD5E1" />
          <path d="M36 96 L124 30 L132 42 L48 96 Z" fill="#FCFBF7" />
          <path d="M36 96 L124 30" stroke="#C93333" strokeWidth="3.5" />
          <circle cx="56" cy="112" r="4" fill="#C93333" stroke="none" />
          <circle cx="104" cy="112" r="4" fill="#C93333" stroke="none" />
        </g>
      ) : sprite === 'printer_automaton' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="34" y="46" width="92" height="72" rx="8" fill="#E2E8F0" />
          <rect x="52" y="24" width="56" height="24" rx="3" fill="#FCFBF7" />
          <rect x="48" y="64" width="64" height="18" rx="3" fill="#1B2432" />
          <circle cx="64" cy="73" r="3.5" fill="#1E7D58" stroke="none" />
          <circle cx="96" cy="73" r="3.5" fill="#C93333" stroke="none" />
          <rect x="54" y="102" width="52" height="28" fill="#FCFBF7" />
          <path d="M62 112 H98 M62 120 H90" stroke="#1F57A4" strokeWidth="2" />
        </g>
      ) : sprite === 'calligraphy_hydra' ? (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 132 Q80 96 120 132 Z" fill="#1B2432" />
          <path d="M60 110 Q42 74 44 46" strokeWidth="5" />
          <path d="M80 106 Q80 68 80 34" strokeWidth="5" />
          <path d="M100 110 Q118 74 116 46" strokeWidth="5" />
          <circle cx="44" cy="44" r="11" fill="#FCFBF7" />
          <circle cx="80" cy="34" r="12" fill="#FCFBF7" />
          <circle cx="116" cy="44" r="11" fill="#FCFBF7" />
          <circle cx="44" cy="44" r="3" fill="#C93333" stroke="none" />
          <circle cx="80" cy="34" r="3.5" fill="#1F57A4" stroke="none" />
          <circle cx="116" cy="44" r="3" fill="#1E7D58" stroke="none" />
        </g>
      ) : sprite === 'laser_scanner' ? (
        <g stroke="#1B2432" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="30" y="50" width="100" height="58" rx="10" fill="#2D3A4F" />
          <line x1="36" y1="79" x2="124" y2="79" stroke="#C93333" strokeWidth="5" />
          <circle cx="80" cy="79" r="10" fill="#C93333" stroke="#FCFBF7" strokeWidth="2.5" />
          <path d="M52 108 L44 138 M108 108 L116 138" strokeWidth="3.5" />
        </g>
      ) : sprite === 'chronicle_weaver' ? (
        <g stroke="#1B2432" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="80" cy="74" r="42" fill="#EBF2FA" />
          <circle cx="80" cy="74" r="30" stroke="#1F57A4" strokeWidth="2.2" strokeDasharray="5 4" />
          <path d="M80 48 V74 L100 84" stroke="#C93333" strokeWidth="3.5" />
          <circle cx="68" cy="64" r="3.2" fill="#1B2432" stroke="none" />
          <circle cx="92" cy="64" r="3.2" fill="#1B2432" stroke="none" />
          <path d="M40 116 L24 138 M120 116 L136 138" strokeWidth="3.2" />
        </g>
      ) : sprite === 'eternal_spine' ? (
        <g stroke="#1B2432" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="34" y="22" width="92" height="114" rx="8" fill="#1B2432" />
          <rect x="44" y="32" width="72" height="94" rx="4" fill="#FCFBF7" />
          <path d="M54 52 H106 M54 70 H106 M54 106 H106" stroke="#B9770E" strokeWidth="3" />
          <path d="M62 84 L80 62 L98 84 L80 98 Z" fill="#C93333" />
          <circle cx="80" cy="80" r="5" fill="#FCFBF7" stroke="none" />
          <path d="M22 48 H34 M22 78 H34 M22 108 H34" stroke="#F2C94C" strokeWidth="4" />
        </g>
      ) : (
        /* Boss 2: Sketch Colossus */
        <g stroke="#1B2432" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="44" y="20" width="72" height="44" rx="8" fill="#FCFBF7" />
          <path d="M54 34 L70 40 M106 34 L90 40" stroke="#C93333" strokeWidth="3.4" />
          <circle cx="64" cy="46" r="4" fill="#C93333" stroke="none" />
          <circle cx="96" cy="46" r="4" fill="#C93333" stroke="none" />
          <path d="M62 56 H98" strokeDasharray="6 4" />
          {/* Massive crosshatched notebook torso */}
          <rect x="36" y="64" width="88" height="60" rx="6" fill="#E9EEF7" />
          <path d="M44 74 L116 114 M116 74 L44 114" stroke="#1F57A4" strokeWidth="1.6" opacity="0.5" />
          {/* Giant arms */}
          <path d="M36 74 L14 106 L28 118" strokeWidth="4.5" />
          <path d="M124 74 L146 106 L132 118" strokeWidth="4.5" />
          {/* Legs */}
          <path d="M58 124 L52 146 M102 124 L108 146" strokeWidth="4.5" />
        </g>
      )}
    </svg>
  );
};

export const CardArt: React.FC<{ art: string; type: string }> = ({ art, type }) => {
  const accent =
    type === 'attack' ? '#C93333' : type === 'skill' ? '#1F57A4' : type === 'power' ? '#1E7D58' : '#5A6475';

  return (
    <svg viewBox="0 0 120 68" className="w-full h-full" fill="none">
      {/* Subtle notebook grid inside illustration frame */}
      <path d="M0 22 H120 M0 44 H120 M40 0 V68 M80 0 V68" stroke="#1B2432" strokeOpacity="0.06" strokeWidth="1" />

      {art.includes('slash') || art === 'cleave' || art === 'bludgeon' || art === 'heavy_blade' || art === 'pommel' ? (
        <g stroke="#1B2432" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 52 Q58 14 102 18" stroke={accent} strokeWidth="4" />
          <path d="M28 56 Q62 24 96 28" stroke="#1B2432" strokeWidth="2" strokeDasharray="4 3" />
          <path d="M84 10 L106 18 L92 34" stroke={accent} strokeWidth="3" />
          {art === 'twin_slash' && <path d="M18 34 Q54 6 92 48" stroke="#1B2432" strokeWidth="3" />}
        </g>
      ) : art.includes('shield') || art === 'wall' || art === 'armor' || art === 'fortress' || art === 'body_slam' || art === 'iron_wave' ? (
        <g stroke="#1B2432" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 10 L90 20 V38 C90 50 76 58 60 62 C44 58 30 50 30 38 V20 Z" fill="#E9EEF7" stroke={accent} />
          <line x1="60" y1="16" x2="60" y2="54" stroke="#1B2432" strokeWidth="2" />
          <line x1="40" y1="34" x2="80" y2="34" stroke="#1B2432" strokeWidth="2" />
        </g>
      ) : art.includes('eraser') || art.includes('rub') || art.includes('erase') || art.includes('crumb') || art === 'clear_all' || art === 'zero_out' ? (
        <g stroke="#1B2432" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <g transform="translate(36, 18) rotate(-14)">
            <rect x="0" y="0" width="46" height="28" rx="4" fill="#F29CB0" />
            <rect x="0" y="0" width="18" height="28" rx="3" fill="#1F57A4" />
          </g>
          <circle cx="88" cy="48" r="3" fill="#F29CB0" />
          <circle cx="96" cy="40" r="2.2" fill="#1B2432" />
          <circle cx="28" cy="46" r="2.5" fill="#1F57A4" />
        </g>
      ) : art.includes('poison') || art === 'catalyst' || art === 'deluge' ? (
        <g stroke="#1B2432" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 12 C74 30 78 44 60 56 C42 44 46 30 60 12 Z" fill="#1E7D58" fillOpacity="0.25" stroke="#1E7D58" strokeWidth="2.8" />
          <circle cx="42" cy="24" r="4" fill="#1E7D58" stroke="none" />
          <circle cx="82" cy="36" r="5" fill="#1E7D58" fillOpacity="0.6" stroke="none" />
          <circle cx="78" cy="18" r="2.5" fill="#1B2432" stroke="none" />
        </g>
      ) : art.includes('dagger') || art.includes('ink_drop') || art.includes('shiv') || art === 'spray' || art === 'finisher' || art === 'sneak' || art === 'accuracy' ? (
        <g stroke="#1B2432" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 46 L94 18 L72 44 Z" fill="#1B2432" />
          <path d="M36 56 L98 38 L78 56 Z" fill={accent} fillOpacity="0.85" />
          <circle cx="102" cy="16" r="3" fill={accent} stroke="none" />
        </g>
      ) : art === 'strength' || art === 'limit_break' || art === 'adrenaline' ? (
        <g stroke="#1B2432" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 10 L72 34 H96 L76 48 L84 62 L60 50 L36 62 L44 48 L24 34 H48 Z" fill="#F2C94C" fillOpacity="0.45" stroke={accent} />
        </g>
      ) : art === 'blot' || art === 'jam' ? (
        <g>
          <path d="M44 26 Q56 12 72 22 Q90 26 82 44 Q70 58 50 50 Q32 46 44 26 Z" fill="#1B2432" fillOpacity="0.78" />
          <circle cx="34" cy="24" r="4" fill="#1B2432" fillOpacity="0.6" />
          <circle cx="92" cy="48" r="3.5" fill="#1B2432" fillOpacity="0.6" />
        </g>
      ) : (
        <g stroke="#1B2432" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="34" y="14" width="52" height="40" rx="4" fill="#FCFBF7" stroke={accent} />
          <line x1="44" y1="26" x2="76" y2="26" stroke="#1B2432" />
          <line x1="44" y1="36" x2="68" y2="36" stroke={accent} />
          <circle cx="76" cy="44" r="4" fill={accent} stroke="none" />
        </g>
      )}
    </svg>
  );
};

export const NodeIcon: React.FC<{ type: MapNodeType; className?: string }> = ({ type, className = 'w-5 h-5' }) => {
  switch (type) {
    case 'combat':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5 19 L19 5 M13 5 H19 V11 M5 5 L11 11 M14 14 L19 19" />
        </svg>
      );
    case 'elite':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9 L7 4 L12 8 L17 4 L20 9 L18 19 H6 Z" />
          <circle cx="9.5" cy="13.5" r="1.2" fill="currentColor" />
          <circle cx="14.5" cy="13.5" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'campfire':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3 C15 7 17 10 15 14 C14 16 10 16 9 14 C7 10 9 7 12 3 Z" />
          <path d="M5 20 L19 16 M5 16 L19 20" />
        </svg>
      );
    case 'shop':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9 H20 L18 20 H6 Z" />
          <path d="M8 9 V6 A4 4 0 0 1 16 6 V9" />
          <circle cx="12" cy="14.5" r="2" />
        </svg>
      );
    case 'treasure':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="8" width="18" height="12" rx="2" />
          <path d="M3 12 H21 M10 12 V15 H14 V12" />
          <path d="M6 8 L8 4 H16 L18 8" />
        </svg>
      );
    case 'event':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 9 A3 3 0 1 1 14 11.5 C12.5 12.5 12 13.5 12 15" />
          <circle cx="12" cy="19" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'boss':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="11" r="7" />
          <path d="M9 18 V21 M12 18 V21 M15 18 V21" />
          <circle cx="9.5" cy="10.5" r="1.5" fill="currentColor" />
          <circle cx="14.5" cy="10.5" r="1.5" fill="currentColor" />
        </svg>
      );
  }
};

export const STATUS_META: Record<StatusType, { label: string; color: string; desc: string }> = {
  strength: { label: '力量', color: '#C93333', desc: '攻击牌与攻击意图伤害增加' },
  dexterity: { label: '敏捷', color: '#1F57A4', desc: '卡牌获得的格挡增加' },
  vulnerable: { label: '易伤', color: '#C93333', desc: '受到的攻击伤害 +50%' },
  weak: { label: '虚弱', color: '#B9770E', desc: '造成的攻击伤害 -25%' },
  poison: { label: '晕染', color: '#1E7D58', desc: '每回合失去等同层数的生命并减 1 层' },
  metallicize: { label: '护墨', color: '#1F57A4', desc: '回合结束时自动获得格挡' },
  thorns: { label: '荆棘', color: '#B9770E', desc: '受到攻击时反弹伤害' },
  erase_block: { label: '碎盾', color: '#1F57A4', desc: '每擦除 1 张牌获得格挡' },
  erase_draw: { label: '灵光', color: '#1E7D58', desc: '每擦除 1 张牌抽 1 张牌' },
  retain_block: { label: '固壁', color: '#1F57A4', desc: '回合开始时格挡不清零' },
  zero_bonus: { label: '锋滴', color: '#C93333', desc: '所有 0 费攻击伤害额外提高' },
  ritual: { label: '蓄势', color: '#C93333', desc: '每回合自动获得力量' },
  plated_armor: { label: '叠甲', color: '#1F57A4', desc: '回合末获得格挡；受到生命伤害时层数 -1' },
  artifact: { label: '净墨', color: '#5A6475', desc: '抵挡下一次施加的负面状态' },
  enrage: { label: '狂怒', color: '#C93333', desc: '你每打出 1 张技能牌，敌人获得力量' },
  curled: { label: '蜷缩', color: '#1F57A4', desc: '首次受到生命伤害时立刻获得等量格挡' },
  blood_rage: { label: '血怒', color: '#C93333', desc: '每当你失去生命时获得力量' },
  after_image: { label: '余像', color: '#1F57A4', desc: '每打出一张牌自动获得格挡' },
  noxious_fumes: { label: '毒雾', color: '#1E7D58', desc: '每回合开始时对所有敌人施加晕染' },
  envenom: { label: '淬毒', color: '#1E7D58', desc: '攻击造成生命伤害时附加晕染' },
  thousand_cuts: { label: '千笔', color: '#C93333', desc: '每打出一张牌对所有敌人造成伤害' },
  crumb_gen: { label: '工坊', color: '#5A6475', desc: '每回合开始时向手牌加入橡皮屑' },
  temp_strength: { label: '瞬力', color: '#B9770E', desc: '回合结束时移除等量力量' },
};

export const PotionIcon: React.FC<{ color: string; className?: string }> = ({ color, className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none">
    <path d="M9 3 H15 V6 L18 11 V19 A2 2 0 0 1 16 21 H8 A2 2 0 0 1 6 19 V11 L9 6 Z" fill={color} fillOpacity="0.25" stroke="#1B2432" strokeWidth="2" strokeLinejoin="round" />
    <path d="M7.5 14 H16.5 V19 H7.5 Z" fill={color} fillOpacity="0.85" />
    <line x1="8" y1="3" x2="16" y2="3" stroke="#1B2432" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const RelicIcon: React.FC<{ art: string; className?: string }> = ({ art, className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="#1B2432" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {art === 'eraser' ? (
      <>
        <rect x="4" y="8" width="16" height="10" rx="2" fill="#F29CB0" />
        <rect x="4" y="8" width="6" height="10" rx="1" fill="#1F57A4" />
      </>
    ) : art === 'nib' || art === 'gold_pen' ? (
      <>
        <path d="M12 3 L18 13 L15 20 H9 L6 13 Z" fill={art === 'gold_pen' ? '#F2C94C' : '#FCFBF7'} />
        <line x1="12" y1="3" x2="12" y2="12" />
        <circle cx="12" cy="13.5" r="1.4" fill="#C93333" stroke="none" />
      </>
    ) : art === 'cartridge' || art === 'dropper' ? (
      <>
        <path d="M12 3 C16 9 18 13 18 16 A6 6 0 0 1 6 16 C6 13 8 9 12 3 Z" fill="#1E7D58" fillOpacity="0.3" />
      </>
    ) : art === 'paperclip' ? (
      <path d="M8 15 V8 A4 4 0 0 1 16 8 V16 A2.5 2.5 0 0 1 11 16 V9" />
    ) : art === 'ruler' ? (
      <>
        <rect x="6" y="3" width="12" height="18" rx="1.5" fill="#E9EEF7" />
        <path d="M6 7 H10 M6 11 H12 M6 15 H10" />
      </>
    ) : (
      <>
        <circle cx="12" cy="12" r="7.5" fill="#F2C94C" fillOpacity="0.35" />
        <path d="M12 8 V12 L15 14" />
      </>
    )}
  </svg>
);
