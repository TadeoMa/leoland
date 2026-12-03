// ============================================================================
// CARGADOR DE ACTIVOS .PNG Y CACHÉ DE FOTOGRAMAS / FLASH DE DAÑO
// ============================================================================

const Assets = (() => {
  const MANIFEST = {
    bgTitle: 'img/stages/bg_title.png',
    bgStreet: 'img/stages/bg_street.png',
    bgBoss: 'img/stages/bg_boss.png',
    bgBamboo: 'img/stages/bg_bamboo.png',
    bgForge: 'img/stages/bg_forge.png',

    // 1. Ninja Kenji (Chico fuerte · Relámpago Azul)
    azulPunchStrip: 'img/heroes/azul_punch_strip.png',
    azulRunStrip: 'img/heroes/azul_run_strip.png',
    azulRun: 'img/heroes/azul_run.png',
    azulKick: 'img/heroes/azul_kick.png',
    azulKatana: 'img/heroes/azul_katana.png',

    // 2. Ninja Kaiten (Chico ágil · Cinta Roja · Llama Carmesí)
    negroPunchStrip: 'img/heroes/negro_punch_strip.png',
    negroRunStrip: 'img/heroes/negro_run_strip.png',
    negroRun: 'img/heroes/negro_run.png',
    negroKick: 'img/heroes/negro_kick.png',
    negroKatana: 'img/heroes/negro_katana.png',

    // 3. Ninja Sakura (Chica esbelta · Coleta Rubia · Vendaval Sakura)
    rosaPunchStrip: 'img/heroes/rosa_punch_strip.png',
    rosaRunStrip: 'img/heroes/rosa_run_strip.png',
    rosaRun: 'img/heroes/rosa_run.png',
    rosaKick: 'img/heroes/rosa_kick.png',
    rosaKatana: 'img/heroes/rosa_katana.png',

    // 4. Ninja Morada (Chica atlética · Pelo Negro · Cristal Sombra)
    moradoPunchStrip: 'img/heroes/morado_punch_strip.png',
    moradoRunStrip: 'img/heroes/morado_run_strip.png',
    moradoRun: 'img/heroes/morado_run.png',
    moradoKick: 'img/heroes/morado_kick.png',
    moradoKatana: 'img/heroes/morado_katana.png',

    // 5. Ninja Gato (Gato blanco · Traje negro · Garras ninja letales)
    kataPunchStrip: 'img/heroes/kata_punch_strip.png',
    kataRunStrip: 'img/heroes/kata_run_strip.png',
    kataKickStrip: 'img/heroes/kata_kick_strip.png',
    kataKatanaStrip: 'img/heroes/kata_katana_strip.png',
    kataRun: 'img/heroes/kata_run.png',
    kataKick: 'img/heroes/kata_kick.png',
    kataKatana: 'img/heroes/kata_katana.png',

    // 6. Ninja Dino (Dinosaurio ninja · Máscara negra · Patada frontal y Coletazo)
    dinoPunchStrip: 'img/heroes/dino_punch_strip.png',
    dinoRunStrip: 'img/heroes/dino_run_strip.png',
    dinoKickStrip: 'img/heroes/dino_kick_strip.png',
    dinoKatanaStrip: 'img/heroes/dino_katana_strip.png',
    dinoRun: 'img/heroes/dino_run.png',
    dinoKick: 'img/heroes/dino_kick.png',
    dinoKatana: 'img/heroes/dino_katana.png',

    // Enemigos y Jefe General Kiba-Oni (2 poses reales PNG)
    enemyFoot: 'img/enemies/foot.png',
    enemyKunoichi: 'img/enemies/kunoichi.png',
    enemyBrute: 'img/enemies/brute.png',
    enemyBossIdle: 'img/enemies/boss_idle.png',
    enemyBossAttack: 'img/enemies/boss_attack.png',
    enemyKenseiIdle: 'img/enemies/kensei_idle.png',
    enemyKenseiAttack: 'img/enemies/kensei_attack.png',

    // Tiras animadas de enemigos (andar, preparar golpe y atacar)
    enemyFootStrip: 'img/enemies/foot_strip.png',
    enemyKunoichiStrip: 'img/enemies/kunoichi_strip.png',
    enemyBruteStrip: 'img/enemies/brute_strip.png',
    enemyBossWalkStrip: 'img/enemies/boss_walk_strip.png',
    enemyKenseiWalkStrip: 'img/enemies/kensei_walk_strip.png',

    // Objetos, Cofres de Botín y Curación (Estilo Lost Castle / Castle Crashers)
    propCrate: 'img/props/crate.png',
    propHydrant: 'img/props/hydrant.png',
    propBarrel: 'img/props/barrel.png',
    propChestClosed: 'img/props/chest_closed.png',
    propChestOpen: 'img/props/chest_open.png',
    propPotion: 'img/props/potion.png',
    propRamen: 'img/props/ramen.png',

    // Puertas de transición entre pantallas, Vallas y Altar de las Katanas (Nivel 2)
    propGateClosed: 'img/props/gate_closed.png',
    propGateOpen: 'img/props/gate_open.png',
    propBarrierFence: 'img/props/barrier_fence.png',
    propKatanaAltar: 'img/props/katana_altar.png',
    propKatanaAltarEmpty: 'img/props/katana_altar_empty.png',

    // Las 5 Mascotas Oficiales (tiras animadas PNG de 2 fotogramas 48x48)
    petDog: 'img/pets/dog_strip.png',
    petCat: 'img/pets/cat_strip.png',
    petSushi: 'img/pets/sushi_strip.png',
    petKoala: 'img/pets/koala_strip.png',
    petMaki: 'img/pets/maki_strip.png'
  };

  const images = {};
  const processedCache = new Map();
  let loaded = 0;
  const total = Object.keys(MANIFEST).length;

  function init(onReady) {
    Object.entries(MANIFEST).forEach(([key, src]) => {
      const img = new Image();
      const done = () => {
        loaded++;
        if (loaded === total && onReady) onReady();
      };
      img.onload = done;
      img.onerror = done;
      img.src = src;
      images[key] = img;
    });
  }

  function getRaw(key) {
    const img = images[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }

  function getHeroFrame(heroId, action, frameIdx = 0, flashWhite = false) {
    const cacheKey = `hero_${heroId}_${action}_${frameIdx}_${flashWhite ? 1 : 0}`;
    if (processedCache.has(cacheKey)) return processedCache.get(cacheKey);

    const prefix = ['azul', 'negro', 'rosa', 'morado', 'dino', 'kata'].includes(heroId) ? heroId : 'azul';

    let srcImg = null;
    let sx = 0, sy = 0, sw = 0, sh = 0;
    let targetH = prefix === 'rosa' ? 84 : (prefix === 'negro' ? 86 : 88);

    if (action === 'punchStrip') {
      srcImg = getRaw(`${prefix}PunchStrip`);
      if (!srcImg) return null;
      sw = Math.floor(srcImg.naturalWidth / 4);
      sh = srcImg.naturalHeight;
      sx = (frameIdx % 4) * sw;
      sy = 0;
      targetH = prefix === 'dino' ? 98 : (prefix === 'rosa' ? 92 : (prefix === 'negro' ? 94 : 96));
    } else if (action === 'runStrip') {
      srcImg = getRaw(`${prefix}RunStrip`);
      if (!srcImg) return null;
      sw = Math.floor(srcImg.naturalWidth / 4);
      sh = srcImg.naturalHeight;
      sx = (frameIdx % 4) * sw;
      sy = 0;
      targetH = prefix === 'dino' ? 98 : (prefix === 'rosa' ? 92 : (prefix === 'negro' ? 94 : 96));
    } else if (action === 'run') {
      srcImg = getRaw(`${prefix}Run`);
      if (!srcImg) {
        const rs = getRaw(`${prefix}RunStrip`);
        if (!rs) return null;
        srcImg = rs;
        sw = Math.floor(rs.naturalWidth / 4);
        sh = rs.naturalHeight;
        targetH = prefix === 'dino' ? 98 : 94;
      } else {
        sw = srcImg.naturalWidth;
        sh = srcImg.naturalHeight;
      }
    } else if (action === 'kickStrip') {
      srcImg = getRaw(`${prefix}KickStrip`);
      if (!srcImg) return null;
      sw = Math.floor(srcImg.naturalWidth / 4);
      sh = srcImg.naturalHeight;
      sx = (frameIdx % 4) * sw;
      sy = 0;
      targetH = prefix === 'dino' ? 98 : 96;
    } else if (action === 'katanaStrip') {
      srcImg = getRaw(`${prefix}KatanaStrip`);
      if (!srcImg) return null;
      sw = Math.floor(srcImg.naturalWidth / 4);
      sh = srcImg.naturalHeight;
      sx = (frameIdx % 4) * sw;
      sy = 0;
      targetH = prefix === 'dino' ? 98 : 96;
    } else if (action === 'kick') {
      srcImg = getRaw(`${prefix}Kick`);
      if (!srcImg) return null;
      sw = srcImg.naturalWidth;
      sh = srcImg.naturalHeight;
      targetH = prefix === 'dino' ? 86 : (prefix === 'rosa' ? 76 : 78);
    } else if (action === 'katana') {
      srcImg = getRaw(`${prefix}Katana`);
      if (!srcImg) return null;
      sw = srcImg.naturalWidth;
      sh = srcImg.naturalHeight;
      targetH = prefix === 'dino' ? 90 : (prefix === 'rosa' ? 86 : 88);
    }

    const scale = targetH / sh;
    const dw = Math.max(16, Math.round(sw * scale));
    const dh = targetH;

    const c = document.createElement('canvas');
    c.width = dw;
    c.height = dh;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;

    g.drawImage(srcImg, sx, sy, sw, sh, 0, 0, dw, dh);

    if (heroId === 'elfo') {
      // Recolorea el traje azul a verde élfico esmeralda manteniendo nitidez pixel-art
      const tmp = document.createElement('canvas');
      tmp.width = dw;
      tmp.height = dh;
      const tg = tmp.getContext('2d');
      tg.imageSmoothingEnabled = false;
      tg.filter = 'hue-rotate(255deg) saturate(1.45) brightness(1.06)';
      tg.drawImage(c, 0, 0);
      g.clearRect(0, 0, dw, dh);
      g.drawImage(tmp, 0, 0);

      // Gorro de Elfo Navideño pixel-art sobre la cabeza
      const hx = Math.round(dw * 0.44);
      const hy = action === 'kick' ? 10 : 8;
      g.fillStyle = '#e62e4d';
      g.fillRect(hx - 10, hy - 5, 18, 5);
      g.fillRect(hx - 13, hy - 9, 15, 4);
      g.fillRect(hx - 16, hy - 12, 10, 3);
      // Borde blanco navideño y cascabel dorado
      g.fillStyle = '#ffffff';
      g.fillRect(hx - 11, hy, 20, 3);
      g.fillStyle = '#ffd65a';
      g.fillRect(hx - 18, hy - 13, 4, 4);
    }

    if (flashWhite) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255, 255, 255, 0.85)';
      g.fillRect(0, 0, dw, dh);
    }

    processedCache.set(cacheKey, c);
    return c;
  }

  // Tiras animadas de enemigos: frames 0-1 = andar, 2 = preparar golpe, 3 = golpe/tajo.
  // padLeft = margen izquierdo añadido a la tira; srcW = ancho de la pose original (para centrar al personaje).
  const ENEMY_STRIPS = {
    foot:     { key: 'enemyFootStrip',       frames: 4, padLeft: 18, srcW: 70 },
    footRed:  { key: 'enemyFootStrip',       frames: 4, padLeft: 18, srcW: 70 },
    kunoichi: { key: 'enemyKunoichiStrip',   frames: 4, padLeft: 18, srcW: 80 },
    brute:    { key: 'enemyBruteStrip',      frames: 4, padLeft: 18, srcW: 91 },
    boss:     { key: 'enemyBossWalkStrip',   frames: 2, padLeft: 6,  srcW: 88 },
    kensei:   { key: 'enemyKenseiWalkStrip', frames: 2, padLeft: 6,  srcW: 111 }
  };

  function pickEnemyAnimFrame(type, state, tick, timer) {
    const anim = ENEMY_STRIPS[type];
    if (!anim) return { anim: null, frame: 0 };
    if (state === 'walk') {
      return { anim, frame: Math.floor((tick || 0) / 8) % 2 };
    }
    if (state === 'attack' && anim.frames === 4) {
      // Preparación breve y después el golpe con estela
      return { anim, frame: (timer || 0) > 13 ? 2 : 3 };
    }
    // Jefes: fuera de andar usan sus poses originales (reposo / ataque)
    if (anim.frames === 2) return { anim: null, frame: 0 };
    return { anim, frame: 0 };
  }

  function getEnemyFrame(type, state = 'walk', flashWhite = false, tick = 0, timer = 0) {
    const pick = pickEnemyAnimFrame(type, state, tick, timer);
    const isBossAtk = (type === 'boss' || type === 'kensei') && state === 'attack';

    if (pick.anim) {
      const stripImg = getRaw(pick.anim.key);
      if (stripImg) {
        const cacheKey = `enS_${type}_${pick.frame}_${flashWhite ? 1 : 0}`;
        if (processedCache.has(cacheKey)) return processedCache.get(cacheKey);

        const fw = Math.floor(stripImg.naturalWidth / pick.anim.frames);
        const fh = stripImg.naturalHeight;
        const c = document.createElement('canvas');
        c.width = fw;
        c.height = fh;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        if (type === 'footRed' && !flashWhite) {
          g.filter = 'hue-rotate(85deg) saturate(1.35)';
        }
        g.drawImage(stripImg, pick.frame * fw, 0, fw, fh, 0, 0, fw, fh);
        g.filter = 'none';
        if (flashWhite) {
          g.globalCompositeOperation = 'source-atop';
          g.fillStyle = 'rgba(255, 255, 255, 0.85)';
          g.fillRect(0, 0, fw, fh);
        }
        c.anchorX = pick.anim.padLeft + Math.round(pick.anim.srcW / 2);
        processedCache.set(cacheKey, c);
        return c;
      }
    }

    const cacheKey = `en_${type}_${isBossAtk ? 'atk' : 'std'}_${flashWhite ? 1 : 0}`;
    if (processedCache.has(cacheKey)) return processedCache.get(cacheKey);

    const rawKey = type === 'boss' ? (isBossAtk ? 'enemyBossAttack' : 'enemyBossIdle')
      : type === 'kensei' ? (isBossAtk ? 'enemyKenseiAttack' : 'enemyKenseiIdle')
      : type === 'brute' ? 'enemyBrute'
      : type === 'kunoichi' ? 'enemyKunoichi'
      : 'enemyFoot';

    const srcImg = getRaw(rawKey);
    if (!srcImg) return null;

    const w = srcImg.naturalWidth;
    const h = srcImg.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;

    if (type === 'footRed' && !flashWhite) {
      g.filter = 'hue-rotate(85deg) saturate(1.35)';
    }
    g.drawImage(srcImg, 0, 0);
    g.filter = 'none';

    if (flashWhite) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255, 255, 255, 0.85)';
      g.fillRect(0, 0, w, h);
    }

    processedCache.set(cacheKey, c);
    return c;
  }

  function getPetFrame(petKey, frameIndex = 0) {
    const f = frameIndex % 2;
    const cacheKey = `pet_${petKey}_${f}`;
    if (processedCache.has(cacheKey)) return processedCache.get(cacheKey);

    const srcImg = getRaw(petKey);
    if (!srcImg) return null;

    const fw = Math.floor(srcImg.naturalWidth / 2);
    const fh = srcImg.naturalHeight;
    const c = document.createElement('canvas');
    c.width = fw;
    c.height = fh;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(srcImg, f * fw, 0, fw, fh, 0, 0, fw, fh);

    processedCache.set(cacheKey, c);
    return c;
  }

  return { init, getRaw, getHeroFrame, getEnemyFrame, getPetFrame };
})();
