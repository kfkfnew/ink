import React, { useState } from 'react';
import animeAegisImg from '../assets/images/anime_girl_aegis_1796893977706.jpg';
import animeAlchemyImg from '../assets/images/anime_girl_alchemy_1796893982799.jpg';
import animeAwakeningImg from '../assets/images/anime_girl_awakening_1796893985295.jpg';
import animeBladeImg from '../assets/images/anime_girl_blade_1796893978810.jpg';
import enemyValkyrieImg from '../assets/images/enemy_dark_valkyrie_1796895210524.jpg';
import enemyEmpressImg from '../assets/images/enemy_ink_empress_1796895220167.jpg';
import enemyImpImg from '../assets/images/enemy_phantom_imp_1796895366033.jpg';
import heroEraserImg from '../assets/images/hero_eraser_witch_1796895276410.jpg';
import heroRangerImg from '../assets/images/hero_ranger_rogue_1796895244532.jpg';
import { HeroClassId } from '../game/types';
import { PixelEnemySprite, PixelHeroSprite } from './PixelSprites';

interface PortraitSpec {
  src: string;
  alt: string;
  pos: string;
  scale: number;
  mirror?: boolean;
}

const HERO_PORTRAITS: Record<HeroClassId, PortraitSpec> = {
  swordsman: {
    src: animeBladeImg,
    alt: '绯刃剑姬立绘',
    pos: '44% 22%',
    scale: 1.38,
  },
  eraser: {
    src: heroEraserImg,
    alt: '白羽咏者立绘',
    pos: '50% 42%',
    scale: 1.15,
  },
  ranger: {
    src: heroRangerImg,
    alt: '影墨夜姬立绘',
    pos: '48% 36%',
    scale: 1.06,
  },
};

const ENEMY_PORTRAITS: Record<string, PortraitSpec> = {
  // Phantom / Trickster / Agile Imps
  origami_bat: { src: enemyImpImg, alt: '折翼影鸦立绘', pos: '50% 42%', scale: 1.05 },
  eraser_slime: { src: enemyImpImg, alt: '白雾妖精立绘', pos: '50% 38%', scale: 1.16, mirror: true },
  compass_assassin: { src: enemyImpImg, alt: '星轨影刺客立绘', pos: '50% 44%', scale: 1.12, mirror: true },

  // Valkyrie / Martial Enforcers
  red_pen: { src: enemyValkyrieImg, alt: '绯笔剑侍立绘', pos: '48% 34%', scale: 1.08 },
  pencil_grunt: { src: enemyValkyrieImg, alt: '灰铅见习生立绘', pos: '46% 36%', scale: 1.14, mirror: true },
  red_pen_elite: { src: enemyValkyrieImg, alt: '狂墨风纪官立绘', pos: '50% 32%', scale: 1.12 },
  ruler_knight: { src: enemyValkyrieImg, alt: '铁尺女武神立绘', pos: '48% 30%', scale: 1.04 },
  fountain_shogun: { src: enemyValkyrieImg, alt: '金笔剑圣姬立绘', pos: '50% 36%', scale: 1.16, mirror: true },
  guillotine_cutter: { src: enemyValkyrieImg, alt: '断纸处刑姬立绘', pos: '52% 32%', scale: 1.18 },
  shredder_golem: { src: enemyValkyrieImg, alt: '裁纸机关偶立绘', pos: '46% 38%', scale: 1.12, mirror: true },

  // Armored Shield Guardians
  paperclip_beetle: { src: animeAegisImg, alt: '银针甲卫立绘', pos: '49% 22%', scale: 1.32, mirror: true },
  stapler_guard: { src: animeAegisImg, alt: '铁钳近卫姬立绘', pos: '52% 24%', scale: 1.24 },

  // Gothic Alchemists / Spirits / Cultists
  ink_cultist: { src: animeAlchemyImg, alt: '黑墨信徒姬立绘', pos: '50% 28%', scale: 1.32 },
  blue_pen: { src: animeAlchemyImg, alt: '苍墨双子立绘', pos: '50% 24%', scale: 1.36, mirror: true },
  whiteout_ghost: { src: animeAlchemyImg, alt: '苍白涂抹灵立绘', pos: '48% 28%', scale: 1.3 },
  tape_mummy: { src: animeAlchemyImg, alt: '绷带封灵姬立绘', pos: '52% 26%', scale: 1.34, mirror: true },
  ink_alchemist: { src: animeAlchemyImg, alt: '秘墨炼金姬立绘', pos: '54% 26%', scale: 1.26 },

  // Mystic Clerics / Scanners / Arcane Bosses
  quill_cleric: { src: animeAwakeningImg, alt: '羽笔圣咏师立绘', pos: '50% 32%', scale: 1.3 },
  laser_scanner: { src: animeAwakeningImg, alt: '光束观测姬立绘', pos: '50% 28%', scale: 1.34, mirror: true },
  printer_automaton: { src: animeAwakeningImg, alt: '铜版机皇立绘', pos: '50% 34%', scale: 1.22 },
  chronicle_weaver: { src: animeAwakeningImg, alt: '终末编年史姬立绘', pos: '50% 30%', scale: 1.18, mirror: true },

  // Dark Empress / High Elites & Bosses
  chalk_lord: { src: enemyEmpressImg, alt: '粉尘魔女立绘', pos: '50% 42%', scale: 1.14, mirror: true },
  ink_vortex: { src: enemyEmpressImg, alt: '墨渊魔女立绘', pos: '50% 44%', scale: 1.06 },
  sketch_colossus: { src: enemyEmpressImg, alt: '原稿圣像姬立绘', pos: '50% 40%', scale: 1.12, mirror: true },
  crimson_stamp: { src: enemyEmpressImg, alt: '朱印裁决女皇立绘', pos: '50% 46%', scale: 1.16 },
  calligraphy_hydra: { src: enemyEmpressImg, alt: '狂草三首龙姬立绘', pos: '50% 38%', scale: 1.1, mirror: true },
  origami_wyvern: { src: enemyEmpressImg, alt: '折翼龙姬立绘', pos: '50% 44%', scale: 1.18, mirror: true },
  eternal_spine: { src: enemyEmpressImg, alt: '永恒书庭女王立绘', pos: '50% 44%', scale: 1.04 },
};

export const AnimeHeroPortrait: React.FC<{
  heroId: HeroClassId;
  className?: string;
}> = ({ heroId, className = 'w-14 h-14' }) => {
  const [failed, setFailed] = useState(false);
  const spec = HERO_PORTRAITS[heroId];

  if (failed || !spec) {
    return (
      <div className={`${className} flex items-center justify-center bg-[#D4D4D4]`}>
        <PixelHeroSprite heroId={heroId} className="w-11/12 h-11/12" />
      </div>
    );
  }

  return (
    <div className={`${className} overflow-hidden bg-white select-none`}>
      <img
        src={spec.src}
        alt={spec.alt}
        referrerPolicy="no-referrer"
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover grayscale contrast-[1.08]"
        style={{
          objectPosition: spec.pos,
          transform: `${spec.mirror ? 'scaleX(-1) ' : ''}scale(${spec.scale})`,
        }}
      />
    </div>
  );
};

export const AnimeEnemyPortrait: React.FC<{
  sprite: string;
  className?: string;
  dead?: boolean;
}> = ({ sprite, className = 'w-14 h-14', dead = false }) => {
  const [failed, setFailed] = useState(false);
  const spec = ENEMY_PORTRAITS[sprite] ?? {
    src: enemyValkyrieImg,
    alt: '敌方立绘',
    pos: '50% 34%',
    scale: 1.08,
  };

  if (failed) {
    return (
      <div className={`${className} flex items-center justify-center bg-[#D4D4D4]`}>
        <PixelEnemySprite sprite={sprite} className="w-11/12 h-11/12" />
      </div>
    );
  }

  return (
    <div className={`${className} overflow-hidden bg-white select-none`}>
      <img
        src={spec.src}
        alt={spec.alt}
        referrerPolicy="no-referrer"
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover grayscale contrast-[1.1] ${dead ? 'opacity-35' : 'opacity-100'}`}
        style={{
          objectPosition: spec.pos,
          transform: `${spec.mirror ? 'scaleX(-1) ' : ''}scale(${spec.scale})`,
        }}
      />
    </div>
  );
};
