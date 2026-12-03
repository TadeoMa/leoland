// ============================================================================
// COMBATE CON SELLO PROPIO: AFINIDAD ELEMENTAL, AIR JUGGLE, BOLOS Y COFRES
// ============================================================================

const Combat = (() => {
  function getEquippedWeapon(player) {
    return CONFIG.WEAPONS[player.weaponIdx] || CONFIG.WEAPONS[0];
  }

  function spawnElementalBurst(world, x, y, profile, count = 12) {
    for (let i = 0; i < count; i++) {
      world.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 6.8,
        vy: -1.5 - Math.random() * 4.5,
        size: i % 2 === 0 ? 5 : 3,
        color: i % 3 === 0 ? '#ffffff' : profile.fxColor,
        life: 22 + Math.floor(Math.random() * 10)
      });
    }
  }

  function spawnBouncingLoot(world, x, y, dropType, coinCount = 5) {
    // Si llevas equipado al Gato Shinobi, cofres y rivales sueltan monedas extra!
    const catBonus = (world.pet && world.pet.id === 'pet_cat') ? 2 : 0;
    const totalCoins = coinCount + catBonus;
    for (let i = 0; i < totalCoins; i++) {
      world.pickups.push({
        x,
        y: y + (Math.random() - 0.5) * 16,
        z: 10,
        vx: (Math.random() - 0.5) * 4.6,
        vz: 4.8 + Math.random() * 3.2,
        type: 'coin',
        bob: 0
      });
    }

    if (dropType === 'potion' || dropType === 'ramen') {
      world.pickups.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + 4,
        z: 14,
        vx: (Math.random() - 0.5) * 2.4,
        vz: 6.2,
        type: dropType,
        bob: 0
      });
    }
  }

  function triggerPunch(world) {
    const p = world.player;
    if (['hurt', 'throw'].includes(p.state)) return;

    if (p.z > 5) {
      triggerKick(world);
      return;
    }

    const wpn = getEquippedWeapon(p);

    if (wpn.id === 'shuriken' && p.energy >= wpn.energyCost) {
      p.energy -= wpn.energyCost;
      p.state = 'punch';
      p.stateTimer = 12;
      GameAudio.sfx.whiff();
      world.projectiles.push({
        fromPlayer: true,
        x: p.x + p.dir * 26,
        y: p.y,
        z: p.z + 32,
        vx: p.dir * 8.8,
        dmg: Math.round(4 * p.profile.power),
        color: p.profile.fxColor,
        rot: 0,
        life: 65
      });
      return;
    }

    // Ataque devastador de NINJA GATO: Garras Ninja letales (hacen muchísimo daño!)
    if (p.heroId === 'kata' && wpn.id === 'fists') {
      if (p.sprinting) {
        p.sprinting = false;
        p.comboStep = 2;
        p.comboWindow = 0;
        p.state = 'punch';
        p.stateTimer = 18;
        p.vx = p.dir * 5.8;
        GameAudio.sfx.whiff();
        world.slashArcs.push({
          x: p.x + p.dir * 34,
          y: p.y - 34,
          dir: p.dir,
          heavy: true,
          color: '#f8fafc',
          frame: 0,
          maxFrame: 11
        });
        world.addPopText(p.x, p.y - 72, '🐾 ¡ZARPAZO VELOZ!', '#ffffff');
        strikeMelee(world, 80, 30, 16, true, true);
        return;
      }

      if (p.comboWindow > 0) p.comboStep = (p.comboStep + 1) % 3;
      else p.comboStep = 0;
      p.comboWindow = 32;

      const isTwinRend = p.comboStep === 2;
      p.sprinting = false;
      p.state = 'punch';
      p.stateTimer = isTwinRend ? 19 : 15;
      p.vx = p.dir * (isTwinRend ? 3.6 : 1.8);
      GameAudio.sfx.whiff();

      world.slashArcs.push({
        x: p.x + p.dir * 30,
        y: p.y - 34,
        dir: p.dir,
        heavy: true,
        color: '#f8fafc',
        frame: 0,
        maxFrame: isTwinRend ? 11 : 8
      });
      if (isTwinRend) {
        world.addPopText(p.x, p.y - 72, '🐾 ¡GARRAS LETALES!', '#ffffff');
      }
      // Daño altísimo de garras (12 en cortes rápidos, 14 en segundo tajo y 22 en el zarpazo doble!)
      const clawDmg = isTwinRend ? 22 : (p.comboStep === 1 ? 14 : 12);
      strikeMelee(world, 72, 28, clawDmg, isTwinRend, isTwinRend);
      return;
    }

    // Ataque característico de NINJA DINO: Coletazo brutal con tiempo de recarga + combo jurásico mientras recarga!
    if (p.heroId === 'dino' && wpn.id === 'fists') {
      if (p.tailCd <= 0) {
        p.sprinting = false;
        p.tailCd = p.tailMaxCd || 210;
        p.isTailWhip = true;
        p.comboStep = 0;
        p.comboWindow = 0;
        p.state = 'punch';
        p.stateTimer = 22;
        p.vx = p.dir * 3.8;
        GameAudio.sfx.kickHeavy();
        world.screenShake = 9;
        spawnElementalBurst(world, p.x + p.dir * 36, p.y - 28, p.profile, 18);
        world.addPopText(p.x, p.y - 72, '🦖 ¡COLETAZO!', '#84f542');
        strikeMelee(world, 96, 34, 24, true, true);
        return;
      } else {
        // Mientras se recarga el coletazo: embestida en carrera o combo jurásico de 3 golpes
        p.isTailWhip = false;
        if (p.sprinting) {
          p.sprinting = false;
          p.comboStep = 2;
          p.comboWindow = 0;
          p.state = 'punch';
          p.stateTimer = 18;
          p.vx = p.dir * 5.6;
          GameAudio.sfx.whiff();
          world.addPopText(p.x, p.y - 72, '🦖 ¡EMBESTIDA DINO!', '#84f542');
          strikeMelee(world, 76, 30, 10, true, true);
          return;
        }
        if (p.comboWindow > 0) p.comboStep = (p.comboStep + 1) % 3;
        else p.comboStep = 0;
        p.comboWindow = 30;
        const isDinoFinisher = p.comboStep === 2;
        p.state = 'punch';
        p.stateTimer = isDinoFinisher ? 18 : 14;
        p.vx = p.dir * (isDinoFinisher ? 3.2 : 1.5);
        GameAudio.sfx.whiff();
        if (isDinoFinisher) {
          world.slashArcs.push({
            x: p.x + p.dir * 30,
            y: p.y - 34,
            dir: p.dir,
            heavy: true,
            color: '#84f542',
            frame: 0,
            maxFrame: 9
          });
        }
        const dinoComboDmg = isDinoFinisher ? 9 : (p.comboStep === 1 ? 5 : 4);
        strikeMelee(world, wpn.reach + 6, 28, dinoComboDmg, isDinoFinisher, isDinoFinisher);
        return;
      }
    }

    // Ataque mágico de NINJA ELFO (Calendario de Adviento): Ráfaga Polar Navideña
    if (p.heroId === 'elfo' && wpn.id === 'fists') {
      if (p.comboWindow > 0) p.comboStep = (p.comboStep + 1) % 3;
      else p.comboStep = 0;
      p.comboWindow = 32;
      const isFinisher = p.comboStep === 2;
      p.sprinting = false;
      p.state = 'punch';
      p.stateTimer = isFinisher ? 18 : 13;
      p.vx = p.dir * (isFinisher ? 3.2 : 1.8);
      GameAudio.sfx.whiff();
      world.slashArcs.push({
        x: p.x + p.dir * 34,
        y: p.y - 34,
        dir: p.dir,
        heavy: isFinisher,
        color: isFinisher ? '#ff3b5c' : '#6aff9c',
        frame: 0,
        maxFrame: isFinisher ? 11 : 8
      });
      spawnElementalBurst(world, p.x + p.dir * 42, p.y - 32, p.profile, isFinisher ? 14 : 6);
      if (isFinisher) {
        world.addPopText(p.x, p.y - 72, '🎄 ¡RÁFAGA ÉLFICA!', '#6aff9c');
      }
      strikeMelee(world, 84, 30, isFinisher ? 16 : 9, isFinisher, isFinisher);
      return;
    }

    GameAudio.sfx.whiff();

    if (p.sprinting) {
      p.sprinting = false;
      p.state = 'punch';
      p.stateTimer = 18;
      p.vx = p.dir * 5.6;
      strikeMelee(world, wpn.reach + 14, 28, Math.round(6 * p.profile.power * wpn.dmgMult), true, true);
      return;
    }

    if (p.comboWindow > 0) {
      p.comboStep = (p.comboStep + 1) % 3;
    } else {
      p.comboStep = 0;
    }
    p.comboWindow = 30;

    const isFinisher = p.comboStep === 2;
    p.state = 'punch';
    p.stateTimer = isFinisher ? 18 : 15;
    p.vx = p.dir * (isFinisher ? 3.2 : 1.4);

    if (wpn.id !== 'fists' || isFinisher) {
      world.slashArcs.push({
        x: p.x + p.dir * 28,
        y: p.y - 34,
        dir: p.dir,
        heavy: isFinisher,
        color: p.profile.fxColor,
        frame: 0,
        maxFrame: isFinisher ? 10 : 7
      });
    }

    const baseDmg = isFinisher ? 6 : 3;
    strikeMelee(world, wpn.reach, 26, Math.round(baseDmg * p.profile.power * wpn.dmgMult), isFinisher, isFinisher);
  }

  function triggerKick(world) {
    const p = world.player;
    if (['hurt', 'throw'].includes(p.state)) return;

    GameAudio.sfx.whiff();

    // Ninja Gato: las patadas hacen poquito daño (su fuerza está en sus garras); Ninja Dino da patada frontal potente
    const kickBase = p.heroId === 'kata' ? 1.5 : (p.heroId === 'dino' ? 6 : 5);
    const kickKnockup = p.heroId !== 'kata';

    if (p.z > 4) {
      p.state = 'jumpkick';
      p.stateTimer = 20;
      p.vx = p.dir * 4.4;
      strikeMelee(world, 64, 28, Math.max(1, Math.round(kickBase * p.profile.power)), kickKnockup, false);
    } else {
      p.state = 'kick';
      p.stateTimer = 17;
      p.vx = p.dir * 2.8;
      strikeMelee(world, 66, 28, Math.max(1, Math.round(kickBase * p.profile.power)), kickKnockup, false);
    }
  }

  function triggerJump(world) {
    const p = world.player;
    if (p.z === 0 && !['hurt', 'throw'].includes(p.state)) {
      p.vz = p.profile.jumpForce;
      p.state = 'jump';
      GameAudio.sfx.jump();
    }
  }

  // ¡Agarre y Proyección Marcial de Bolos! (Lanza al enemigo arrollando a toda la fila)
  function triggerBowlingThrow(world) {
    const p = world.player;
    if (p.state === 'hurt') return;

    let target = null;
    let bestDist = 74;
    for (const en of world.enemies) {
      if (en.isBoss || en.state === 'bowled') continue;
      const dx = Math.abs(en.x - p.x);
      const dy = Math.abs(en.y - p.y);
      if (dx < 64 && dy < 30 && dx + dy < bestDist) {
        bestDist = dx + dy;
        target = en;
      }
    }

    if (!target) {
      triggerKick(world);
      return;
    }

    p.state = 'throw';
    p.stateTimer = 18;
    p.invuln = 22;
    GameAudio.sfx.throwScreen();

    target.state = 'bowled';
    target.vx = p.dir * 10.2;
    target.z = 12;
    target.vz = 1.2;
    target.timer = 36;
    target.bowledHitIds = new Set();

    spawnElementalBurst(world, target.x, target.y - 28, p.profile, 14);
    world.addPopText(p.x, p.y - 68, '¡LANZAMIENTO ARROLLADOR!', p.profile.fxColor);
  }

  function strikeMelee(world, rangeX, rangeY, dmg, knockup, elementalFinisher) {
    const p = world.player;
    let connected = false;

    // 1. Altar de Katanas, Cofres de Tesoro y Objetos Rompibles
    for (let i = world.props.length - 1; i >= 0; i--) {
      const pr = world.props[i];
      if (pr.type === 'chest' && pr.opened) continue;
      if (pr.type === 'katana_altar' && pr.claimed) continue;
      const dx = pr.x - p.x;
      const dy = Math.abs(pr.y - p.y);
      const okDir = dx * p.dir >= -14 && Math.abs(dx) <= rangeX + 18;
      if (okDir && dy <= rangeY + 14) {
        interactProp(world, pr, i);
        connected = true;
      }
    }

    // 2. Enemigos (con soporte para Air Juggling estilo Castle Crashers!)
    for (let i = world.enemies.length - 1; i >= 0; i--) {
      const en = world.enemies[i];
      if (en.state === 'bowled') continue;
      const dx = en.x - p.x;
      const dy = Math.abs(en.y - p.y);
      const okDir = dx * p.dir >= -14 && Math.abs(dx) <= rangeX;
      if (okDir && dy <= rangeY && Math.abs(en.z - p.z) < 52) {
        if (elementalFinisher) {
          spawnElementalBurst(world, en.x, en.y - 34 - en.z, p.profile, 14);
          world.addPopText(en.x, en.y - 72 - en.z, p.profile.elementTag, p.profile.fxColor);
        }
        damageEnemy(world, en, dmg, dx >= 0 ? 1 : -1, knockup);
        connected = true;
      }
    }

    if (connected) {
      world.hitStop = knockup ? 4 : 2;
      world.screenShake = knockup ? 7 : 3.5;
      if (knockup) GameAudio.sfx.kickHeavy();
      else GameAudio.sfx.punchHit();
    }
  }

  function interactProp(world, pr, idx) {
    world.addSpark(pr.x, pr.y - 22, true);

    if (pr.type === 'katana_altar') {
      if (pr.claimed) return;
      pr.claimed = true;
      world.screenShake = 10;
      world.lightningTimer = 12;
      spawnElementalBurst(world, pr.x, pr.y - 28, { fxColor: '#ffe135' }, 22);
      spawnBouncingLoot(world, pr.x, pr.y + 8, 'potion', 8);
      if (world.onKatanaAltarClaimed) {
        world.onKatanaAltarClaimed(pr);
      }
      return;
    }

    if (pr.type === 'chest') {
      pr.opened = true; // El cofre queda abierto mostrando el tesoro brillante!
      GameAudio.sfx.pickup();
      world.score += 250;
      world.addPopText(pr.x, pr.y - 48, '¡COFRE DE BOTÍN!', '#ffe135');
      spawnBouncingLoot(world, pr.x, pr.y, pr.drop || 'potion', 7);
      return;
    }

    world.props.splice(idx, 1);

    if (pr.type === 'crate') {
      GameAudio.sfx.kickHeavy();
      world.score += 100;
      for (let k = 0; k < 8; k++) {
        world.particles.push({
          x: pr.x, y: pr.y - 16,
          vx: (Math.random() - 0.5) * 5.5,
          vy: -2 - Math.random() * 3.5,
          size: 4, color: '#d98a3c', life: 24
        });
      }
      spawnBouncingLoot(world, pr.x, pr.y, pr.drop, 3);
    } else if (pr.type === 'hydrant') {
      GameAudio.sfx.explosion();
      world.addPopText(pr.x, pr.y - 46, '¡CHORRO A PRESIÓN!', '#5ce1ff');
      world.waterJets.push({ x: pr.x, y: pr.y, dir: 1, life: 55 });
      world.waterJets.push({ x: pr.x, y: pr.y, dir: -1, life: 55 });
    } else if (pr.type === 'barrel') {
      GameAudio.sfx.explosion();
      world.screenShake = 11;
      world.addPopText(pr.x, pr.y - 52, '¡EXPLOSIÓN!', '#ff922b');
      for (let k = 0; k < 18; k++) {
        world.particles.push({
          x: pr.x, y: pr.y - 18,
          vx: (Math.random() - 0.5) * 7.5,
          vy: -1 - Math.random() * 5.5,
          size: 5,
          color: k % 2 === 0 ? '#ff5938' : '#ffe135',
          life: 28
        });
      }
      for (let j = world.enemies.length - 1; j >= 0; j--) {
        const en = world.enemies[j];
        if (Math.hypot(en.x - pr.x, en.y - pr.y) < 115) {
          damageEnemy(world, en, 12, en.x >= pr.x ? 1 : -1, true);
        }
      }
    }
  }

  function damageEnemy(world, en, dmg, pushDir, knockup) {
    const wasAirborne = en.z > 8;
    en.hp = Math.max(0, en.hp - dmg);
    en.flash = 6;
    en.state = 'hurt';
    en.timer = knockup ? 24 : 15;
    en.vx = pushDir * (en.isBoss ? 2.0 : (knockup ? 4.8 : 2.2));

    // Air Juggle (Malabarismo Aéreo al golpear enemigos en el aire!)
    if (!en.isBoss) {
      if (wasAirborne && en.juggleCount < 4) {
        en.vz = 5.2;
        en.juggleCount++;
        world.score += 50;
        if (en.juggleCount >= 2) {
          world.addPopText(en.x, en.y - 58 - en.z, `¡COMBO AÉREO x${en.juggleCount}!`, '#74f7ff');
        }
      } else if (knockup) {
        en.vz = 6.2;
        en.juggleCount = 1;
      }
    }

    world.comboCount++;
    world.comboTimer = 115;
    world.player.energy = Math.min(world.player.maxEnergy, world.player.energy + 6);
    world.activeTargetHUD = { name: en.name, hp: en.hp, maxHp: en.maxHp, timer: 140 };

    world.addSpark(en.x, en.y - 34 - en.z, knockup);
    if (typeof Input !== 'undefined' && Input.rumble) {
      Input.rumble(knockup ? 110 : 55, knockup ? 0.45 : 0.2, knockup ? 0.7 : 0.25);
    }

    if (en.hp <= 0) {
      world.score += en.score;
      // Al derrotar enemigos sueltan monedas de oro saltarinas!
      spawnBouncingLoot(world, en.x, en.y, null, en.gold || 2);

      for (let k = 0; k < 14; k++) {
        world.particles.push({
          x: en.x, y: en.y - 28,
          vx: (Math.random() - 0.5) * 6.2,
          vy: -1 - Math.random() * 4.5,
          size: 5,
          color: en.isBoss ? '#ff4d29' : '#df7aff',
          life: 26
        });
      }

      const idx = world.enemies.indexOf(en);
      if (idx !== -1) world.enemies.splice(idx, 1);

      if (en.isBoss && world.onBossDefeated) {
        world.onBossDefeated();
      }
    }
  }

  function hurtPlayer(world, dmg, pushDir) {
    const p = world.player;
    if (p.invuln > 0) return;
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = 44;
    p.state = 'hurt';
    p.stateTimer = 16;
    p.vx = pushDir * 3.4;
    world.comboCount = 0;
    world.screenShake = 7;
    GameAudio.sfx.hurt();
    world.addSpark(p.x, p.y - 34, false);
    if (typeof Input !== 'undefined' && Input.rumble) {
      Input.rumble(140, 0.5, 0.85);
    }

    if (p.hp <= 0 && world.onPlayerDefeated) {
      world.onPlayerDefeated();
    }
  }

  // Habilidades Especiales (desactivadas mientras aún no se hayan creado habilidades)
  function triggerSpecialSkill(world, skillId) {
    if (!CONFIG.SPECIAL_SKILLS || CONFIG.SPECIAL_SKILLS.length === 0 || !skillId) return;
    const p = world.player;
    if (['hurt', 'throw'].includes(p.state)) return;

    const skill = CONFIG.SPECIAL_SKILLS.find(s => s.id === skillId);
    if (!skill) return;
    if (p.energy < skill.energyCost) {
      world.addPopText(p.x, p.y - 68, '¡ENERGÍA INSUFICIENTE!', '#94a3b8');
      return;
    }

    p.energy -= skill.energyCost;
    GameAudio.sfx.special();
    if (typeof Input !== 'undefined' && Input.rumble) {
      Input.rumble(120, 0.4, 0.75);
    }

    if (skill.id === 'shadow_step') {
      p.invuln = Math.max(p.invuln, 28);
      p.state = 'punch';
      p.stateTimer = 16;
      p.vx = p.dir * 11.5;
      spawnElementalBurst(world, p.x, p.y - 28, { fxColor: '#c084fc' }, 14);
      world.addPopText(p.x, p.y - 72, '💨 ¡PASO SOMBRA!', '#e9d5ff');
      strikeMelee(world, 118, 34, Math.round(9 * p.profile.power), true, true);
    } else if (skill.id === 'iaijutsu_wave') {
      p.state = 'punch';
      p.punchFrame = 2;
      p.stateTimer = 18;
      world.slashArcs.push({
        x: p.x + p.dir * 34, y: p.y - 34, dir: p.dir,
        heavy: true, color: '#7dd3fc', frame: 0, maxFrame: 12
      });
      world.projectiles.push({
        fromPlayer: true,
        isWave: true,
        x: p.x + p.dir * 36,
        y: p.y,
        z: 28,
        vx: p.dir * 9.2,
        dmg: Math.round(10 * p.profile.power),
        color: '#7dd3fc',
        rot: 0,
        life: 75
      });
      world.addPopText(p.x, p.y - 72, '🌙 ¡CORTE IAIJUTSU!', '#7dd3fc');
      strikeMelee(world, 86, 30, Math.round(8 * p.profile.power), true, false);
    } else if (skill.id === 'explosive_seal') {
      p.state = 'punch';
      p.stateTimer = 16;
      const sx = p.x + p.dir * 62;
      const sy = p.y;
      world.screenShake = 11;
      GameAudio.sfx.explosion();
      spawnElementalBurst(world, sx, sy - 24, { fxColor: '#ff5938' }, 20);
      world.addPopText(sx, sy - 68, '🧧 ¡SELLO EXPLOSIVO!', '#ff922b');
      for (let i = world.enemies.length - 1; i >= 0; i--) {
        const en = world.enemies[i];
        if (Math.hypot(en.x - sx, en.y - sy) < 105) {
          damageEnemy(world, en, Math.round(13 * p.profile.power), en.x >= p.x ? 1 : -1, true);
        }
      }
    } else {
      // Palma Sísmica frontal por defecto
      p.state = 'punch';
      p.stateTimer = 18;
      world.screenShake = 9;
      spawnElementalBurst(world, p.x + p.dir * 44, p.y - 16, p.profile, 16);
      world.addPopText(p.x, p.y - 72, '💥 ¡PALMA SÍSMICA!', p.profile.fxColor);
      strikeMelee(world, 102, 36, Math.round(10 * p.profile.power), true, true);
    }
  }

  return {
    getEquippedWeapon,
    spawnElementalBurst,
    spawnBouncingLoot,
    triggerPunch,
    triggerKick,
    triggerJump,
    triggerBowlingThrow,
    triggerSpecialSkill,
    interactProp,
    strikeMelee,
    damageEnemy,
    hurtPlayer
  };
})();
