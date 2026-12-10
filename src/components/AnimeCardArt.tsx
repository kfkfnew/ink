import React, { useState } from 'react';
import animeAegisImg from '../assets/images/anime_girl_aegis_1796893977706.jpg';
import animeAlchemyImg from '../assets/images/anime_girl_alchemy_1796893982799.jpg';
import animeAwakeningImg from '../assets/images/anime_girl_awakening_1796893985295.jpg';
import animeBladeImg from '../assets/images/anime_girl_blade_1796893978810.jpg';
import animeEraserImg from '../assets/images/anime_girl_eraser_1796893979508.jpg';
import animeRangerImg from '../assets/images/anime_girl_ranger_1796893978964.jpg';
import { CardType } from '../game/types';
import { PixelCardArt } from './PixelSprites';

type AnimeThemeKey = 'blade' | 'aegis' | 'eraser' | 'ranger' | 'alchemy' | 'awakening';

interface ArtFraming {
  theme: AnimeThemeKey;
  pos: string;
  scale: number;
  mirror?: boolean;
}

const THEME_SRC: Record<AnimeThemeKey, { src: string; alt: string }> = {
  blade: { src: animeBladeImg, alt: '剑士少女插画' },
  aegis: { src: animeAegisImg, alt: '护卫少女插画' },
  eraser: { src: animeEraserImg, alt: '术士少女插画' },
  ranger: { src: animeRangerImg, alt: '游侠少女插画' },
  alchemy: { src: animeAlchemyImg, alt: '炼金少女插画' },
  awakening: { src: animeAwakeningImg, alt: '觉醒少女插画' },
};

const ART_MAP: Record<string, ArtFraming> = {
  // Swordsman & Blade attacks
  slash: { theme: 'blade', pos: '50% 20%', scale: 1.04 },
  twin_slash: { theme: 'blade', pos: '46% 18%', scale: 1.12, mirror: true },
  heavy_blade: { theme: 'blade', pos: '45% 22%', scale: 1.18 },
  cleave: { theme: 'blade', pos: '52% 24%', scale: 1.04, mirror: true },
  pommel: { theme: 'blade', pos: '44% 16%', scale: 1.2 },
  blood_slash: { theme: 'blade', pos: '48% 18%', scale: 1.16, mirror: true },
  bludgeon: { theme: 'blade', pos: '46% 24%', scale: 1.22 },
  red_mark: { theme: 'blade', pos: '44% 16%', scale: 1.15 },
  shield_break: { theme: 'blade', pos: '52% 22%', scale: 1.12 },
  blade_echo: { theme: 'blade', pos: '45% 16%', scale: 1.24, mirror: true },
  hand_weight: { theme: 'blade', pos: '50% 26%', scale: 1.08 },
  execution: { theme: 'blade', pos: '44% 18%', scale: 1.26 },
  blade_tempest: { theme: 'awakening', pos: '50% 28%', scale: 1.06, mirror: true },

  // Guard / Shield / Armor
  ruler_shield: { theme: 'aegis', pos: '50% 20%', scale: 1.05 },
  wall: { theme: 'aegis', pos: '56% 22%', scale: 1.14 },
  iron_wave: { theme: 'aegis', pos: '48% 18%', scale: 1.12, mirror: true },
  body_slam: { theme: 'aegis', pos: '54% 24%', scale: 1.18, mirror: true },
  armor: { theme: 'aegis', pos: '50% 22%', scale: 1.16 },
  fortress: { theme: 'aegis', pos: '58% 20%', scale: 1.2 },
  tape_shield: { theme: 'aegis', pos: '48% 20%', scale: 1.08, mirror: true },
  rub_shield: { theme: 'aegis', pos: '52% 18%', scale: 1.14 },
  paper_dodge: { theme: 'aegis', pos: '46% 18%', scale: 1.1, mirror: true },
  crumb_guard: { theme: 'aegis', pos: '55% 22%', scale: 1.16 },
  page_fold: { theme: 'aegis', pos: '48% 20%', scale: 1.18, mirror: true },
  iron_vow: { theme: 'aegis', pos: '50% 16%', scale: 1.22 },
  counter_stance: { theme: 'aegis', pos: '54% 22%', scale: 1.12, mirror: true },
  null_field: { theme: 'eraser', pos: '56% 26%', scale: 1.14, mirror: true },
  indomitable: { theme: 'awakening', pos: '50% 30%', scale: 1.12 },

  // Eraser Mage & Arcane
  eraser_hit: { theme: 'eraser', pos: '50% 24%', scale: 1.06 },
  erase_beam: { theme: 'eraser', pos: '56% 26%', scale: 1.14 },
  whiteout: { theme: 'eraser', pos: '48% 22%', scale: 1.12, mirror: true },
  crumbs: { theme: 'eraser', pos: '52% 24%', scale: 1.16 },
  recycle: { theme: 'eraser', pos: '50% 26%', scale: 1.08, mirror: true },
  double_rub: { theme: 'eraser', pos: '54% 24%', scale: 1.18 },
  blank_page: { theme: 'eraser', pos: '48% 22%', scale: 1.06 },
  strip: { theme: 'eraser', pos: '56% 24%', scale: 1.2, mirror: true },
  rewind: { theme: 'eraser', pos: '52% 26%', scale: 1.15 },
  volley: { theme: 'eraser', pos: '50% 22%', scale: 1.12, mirror: true },
  clear_all: { theme: 'awakening', pos: '50% 28%', scale: 1.1 },
  time_tape: { theme: 'eraser', pos: '54% 24%', scale: 1.22 },
  zero_out: { theme: 'awakening', pos: '50% 24%', scale: 1.18, mirror: true },
  crumb_token: { theme: 'eraser', pos: '50% 20%', scale: 1.24 },
  clean_sweep: { theme: 'eraser', pos: '52% 24%', scale: 1.1, mirror: true },
  sketch_pulse: { theme: 'eraser', pos: '56% 26%', scale: 1.16 },
  erase_surge: { theme: 'eraser', pos: '48% 22%', scale: 1.2, mirror: true },
  white_lance: { theme: 'eraser', pos: '56% 24%', scale: 1.24 },
  tabula_rasa: { theme: 'awakening', pos: '50% 26%', scale: 1.16 },
  archive_nova: { theme: 'awakening', pos: '50% 30%', scale: 1.2, mirror: true },

  // Ink Ranger & Swift Daggers
  dagger: { theme: 'ranger', pos: '42% 24%', scale: 1.06 },
  shiv_fan: { theme: 'ranger', pos: '46% 26%', scale: 1.08, mirror: true },
  flip_page: { theme: 'ranger', pos: '38% 22%', scale: 1.14 },
  backflip: { theme: 'ranger', pos: '44% 24%', scale: 1.12, mirror: true },
  spray: { theme: 'ranger', pos: '48% 26%', scale: 1.06 },
  sneak: { theme: 'ranger', pos: '36% 22%', scale: 1.2 },
  cloak: { theme: 'ranger', pos: '40% 24%', scale: 1.14, mirror: true },
  footwork: { theme: 'ranger', pos: '42% 26%', scale: 1.1 },
  finisher: { theme: 'ranger', pos: '36% 20%', scale: 1.22, mirror: true },
  accuracy: { theme: 'ranger', pos: '38% 22%', scale: 1.18 },
  adrenaline: { theme: 'awakening', pos: '50% 26%', scale: 1.14 },
  ink_drop: { theme: 'ranger', pos: '36% 22%', scale: 1.24 },
  shadow_flick: { theme: 'ranger', pos: '40% 22%', scale: 1.16, mirror: true },
  flick_step: { theme: 'ranger', pos: '44% 24%', scale: 1.12 },
  swift_hand: { theme: 'ranger', pos: '46% 24%', scale: 1.15, mirror: true },
  eclipse_daggers: { theme: 'ranger', pos: '38% 22%', scale: 1.2, mirror: true },
  phantom_dance: { theme: 'awakening', pos: '50% 28%', scale: 1.12 },

  // Poison / Alchemy / Debuff / Status
  ink_poison: { theme: 'alchemy', pos: '52% 24%', scale: 1.14 },
  poison_flask: { theme: 'alchemy', pos: '54% 26%', scale: 1.18 },
  bounce_poison: { theme: 'alchemy', pos: '50% 24%', scale: 1.14, mirror: true },
  catalyst: { theme: 'alchemy', pos: '54% 24%', scale: 1.24 },
  deluge: { theme: 'alchemy', pos: '52% 26%', scale: 1.16, mirror: true },
  shout: { theme: 'alchemy', pos: '48% 22%', scale: 1.2 },
  blot: { theme: 'alchemy', pos: '58% 28%', scale: 1.24, mirror: true },
  jam: { theme: 'alchemy', pos: '48% 26%', scale: 1.18 },
  ink_petal: { theme: 'alchemy', pos: '52% 22%', scale: 1.16, mirror: true },
  venom_needle: { theme: 'alchemy', pos: '50% 24%', scale: 1.2 },
  venom_bloom: { theme: 'alchemy', pos: '54% 24%', scale: 1.22, mirror: true },
  ink_contagion: { theme: 'alchemy', pos: '52% 26%', scale: 1.15 },
  fan_of_petals: { theme: 'alchemy', pos: '50% 22%', scale: 1.14, mirror: true },

  // Awakening / Powers
  strength: { theme: 'awakening', pos: '50% 28%', scale: 1.08 },
  limit_break: { theme: 'awakening', pos: '50% 26%', scale: 1.16 },
  crumb_aura: { theme: 'awakening', pos: '50% 28%', scale: 1.12, mirror: true },
  idea: { theme: 'awakening', pos: '50% 24%', scale: 1.14 },
};

function resolveFraming(art: string, type: CardType): ArtFraming {
  if (ART_MAP[art]) return ART_MAP[art];
  if (type === 'power') return { theme: 'awakening', pos: '50% 28%', scale: 1.1 };
  if (type === 'skill') return { theme: 'aegis', pos: '50% 20%', scale: 1.08 };
  if (type === 'status') return { theme: 'alchemy', pos: '52% 24%', scale: 1.16 };
  return { theme: 'blade', pos: '50% 20%', scale: 1.06 };
}

export const AnimeCardArt: React.FC<{
  art: string;
  type: CardType;
  selected?: boolean;
  disabled?: boolean;
}> = ({ art, type, selected = false, disabled = false }) => {
  const [failed, setFailed] = useState(false);
  const framing = resolveFraming(art, type);
  const meta = THEME_SRC[framing.theme];

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#D4D4D4]/55">
        <PixelCardArt art={art} type={type} className="w-12 h-9" invert={selected} />
      </div>
    );
  }

  return (
    <img
      src={meta.src}
      alt={meta.alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={[
        'w-full h-full object-cover select-none grayscale contrast-[1.08]',
        disabled ? 'opacity-55' : 'opacity-100',
      ].join(' ')}
      style={{
        objectPosition: framing.pos,
        transform: `${framing.mirror ? 'scaleX(-1) ' : ''}scale(${framing.scale})`,
      }}
    />
  );
};
