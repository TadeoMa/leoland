// ============================================================================
// ENTIDADES DEL MUNDO: SHINOBI, ENEMIGOS Y JEFE ONI (ESTILO LOST CASTLE / CRASHERS)
// ============================================================================

const Entities = (() => {
  const ENEMY_STATS = {
    foot:     { name: 'SAQUEADOR SOMBRA',     hp: 12, speed: 1.35, dmg: 2, score: 200,  gold: 3 },
    footRed:  { name: 'GUARDIA ESCARLATA',    hp: 16, speed: 1.60, dmg: 2, score: 300,  gold: 4 },
    kunoichi: { name: 'ASESINA NOCTURNA',     hp: 15, speed: 2.05, dmg: 2, score: 450,  gold: 5 },
    brute:    { name: 'ACORAZADO YOKAI',      hp: 32, speed: 1.05, dmg: 4, score: 800,  gold: 9 },
    boss:     { name: 'GENERAL KIBA-ONI',     hp: 72,  speed: 1.75, dmg: 4, score: 4000,  gold: 40 },
    kensei:   { name: 'SHOGUN RAIDEN-KURO',   hp: 264, speed: 2.25, dmg: 7, score: 12000, gold: 120 }
  };

  function createPlayer(heroId, equippedWeaponIdx = 0) {
    const profile = CONFIG.HEROES[heroId] || CONFIG.HEROES.azul;
    return {
      heroId: profile.id,
      profile,
      x: 110,
      y: 282,
      z: 0,
      vx: 0,
      vz: 0,
      dir: 1,
      sprinting: false,
      state: 'idle', // idle, walk, run, punch, kick, jump, jumpkick, throw, hurt
      stateTimer: 0,
      punchFrame: 0,
      kickFrame: 0,
      comboStep: 0,
      comboWindow: 0,
      weaponIdx: equippedWeaponIdx,
      hp: 20,
      maxHp: 20,
      energy: 100,
      maxEnergy: 100,
      invuln: 0,
      stompCooldown: 0,
      tailCd: 0,
      tailMaxCd: 210,
      isTailWhip: false,
      animTick: 0
    };
  }

  function createEnemy(type, x, y, smokeEntrance = false, targetX = 110) {
    const st = ENEMY_STATS[type] || ENEMY_STATS.foot;
    return {
      type,
      name: st.name,
      x,
      y,
      z: smokeEntrance ? 90 : 0,
      vx: 0,
      vz: 0,
      dir: x >= targetX ? -1 : 1,
      hp: st.hp,
      maxHp: st.hp,
      speed: st.speed,
      dmg: st.dmg,
      score: st.score,
      gold: st.gold,
      state: smokeEntrance ? 'jump' : 'walk', // walk, attack, hurt, bowled, jump
      timer: smokeEntrance ? 24 : 0,
      atkCooldown: 32 + Math.floor(Math.random() * 34),
      flash: 0,
      juggleCount: 0,
      isBoss: type === 'boss' || type === 'kensei',
      specialCd: 115
    };
  }

  // Colisión física 2.5D contra vallas, muros y puertas cerradas
  function resolveObstacles(actor, obstacles, actorHalfW = 16, actorHalfY = 9) {
    if (!obstacles || !obstacles.length) return false;
    let collided = false;
    for (let i = 0; i < obstacles.length; i++) {
      const ob = obstacles[i];
      const dx = actor.x - ob.x;
      const dy = actor.y - ob.y;
      const ox = (ob.halfW + actorHalfW) - Math.abs(dx);
      const oy = (ob.halfY + actorHalfY) - Math.abs(dy);
      if (ox > 0 && oy > 0) {
        collided = true;
        if (ox <= oy) {
          actor.x += (dx >= 0 ? ox : -ox);
        } else {
          actor.y += (dy >= 0 ? oy : -oy);
        }
      }
    }
    return collided;
  }

  function updatePlayer(p, inputHeld, consumeSprint, bounds, tick, callbacks) {
    if (p.invuln > 0) p.invuln--;
    if (p.stompCooldown > 0) p.stompCooldown--;
    if (p.tailCd > 0) {
      p.tailCd--;
      if (p.tailCd === 0 && callbacks && callbacks.onTailReady) {
        callbacks.onTailReady(p);
      }
    }
    if (p.comboWindow > 0) p.comboWindow--;
    if (tick % 8 === 0 && p.energy < p.maxEnergy) {
      p.energy = Math.min(p.maxEnergy, p.energy + 1);
    }

    if (consumeSprint()) {
      p.sprinting = true;
    }

    let mx = 0, my = 0;
    if (inputHeld.left) mx -= 1;
    if (inputHeld.right) mx += 1;
    if (inputHeld.up) my -= 1;
    if (inputHeld.down) my += 1;

    const lockedStates = ['punch', 'kick', 'throw', 'hurt'];
    const isLocked = lockedStates.includes(p.state);

    if (!isLocked) {
      if (mx === 0 && my === 0) p.sprinting = false;
      const spd = p.sprinting ? p.profile.speed * 1.48 : p.profile.speed;
      p.x += mx * spd;
      p.y += my * (spd * 0.68);
      if (mx !== 0) p.dir = mx;

      if (p.z === 0) {
        p.state = (mx !== 0 || my !== 0) ? (p.sprinting ? 'run' : 'walk') : 'idle';
      }
      if (p.sprinting && p.z === 0 && tick % 5 === 0 && callbacks.onDust) {
        callbacks.onDust(p.x - p.dir * 14, p.y);
      }
    } else {
      p.x += p.vx;
      p.vx *= 0.80;
    }

    if (p.state === 'punch') {
      if (p.heroId === 'dino' && !p.isTailWhip) {
        if (p.comboStep === 1) {
          p.punchFrame = p.stateTimer > 8 ? 1 : 3;
        } else if (p.comboStep === 2) {
          p.punchFrame = p.stateTimer > 11 ? 3 : 1;
        } else {
          p.punchFrame = p.stateTimer > 5 ? 1 : 0;
        }
      } else if (p.heroId === 'kata') {
        if (p.comboStep === 0) {
          p.punchFrame = p.stateTimer > 4 ? 1 : 0;
        } else if (p.comboStep === 1) {
          p.punchFrame = p.stateTimer > 4 ? 3 : 0;
        } else {
          p.punchFrame = p.stateTimer > 13 ? 1 : (p.stateTimer > 4 ? 2 : 3);
        }
      } else {
        if (p.stateTimer > 11) p.punchFrame = 1;
        else if (p.stateTimer > 5) p.punchFrame = 2;
        else p.punchFrame = 3;
      }
    } else if (p.state === 'throw') {
      p.punchFrame = p.stateTimer > 11 ? 1 : 2;
    } else {
      p.punchFrame = 0;
      p.isTailWhip = false;
    }

    if (p.state === 'kick' || p.state === 'jumpkick') {
      if (p.stateTimer > 14) p.kickFrame = 0;
      else if (p.stateTimer > 10) p.kickFrame = 1;
      else if (p.stateTimer > 4) p.kickFrame = 2;
      else p.kickFrame = 3;
    } else {
      p.kickFrame = 0;
    }

    if (p.z > 0 || p.vz !== 0) {
      p.z += p.vz;
      p.vz -= CONFIG.GRAVITY;
      if (p.z <= 0) {
        p.z = 0;
        p.vz = 0;
        if (p.state === 'jump' || p.state === 'jumpkick') {
          p.state = 'idle';
        }
      }
    }

    if (p.stateTimer > 0) {
      p.stateTimer--;
      if (p.stateTimer === 0 && p.z === 0) {
        p.state = 'idle';
      }
    }

    p.x = Math.max(bounds.minX, Math.min(bounds.maxX, p.x));
    p.y = Math.max(CONFIG.WALK_TOP, Math.min(CONFIG.WALK_BOTTOM, p.y));
    if (bounds.obstacles) {
      resolveObstacles(p, bounds.obstacles, 16, 9);
      p.x = Math.max(bounds.minX, Math.min(bounds.maxX, p.x));
      p.y = Math.max(CONFIG.WALK_TOP, Math.min(CONFIG.WALK_BOTTOM, p.y));
    }
    p.animTick++;
  }

  function updateEnemies(enemies, player, cameraX, callbacks) {
    const obstacles = (callbacks && callbacks.obstacles) || null;
    const zoneMaxX = (callbacks && callbacks.zoneMaxX) || (cameraX + CONFIG.CANVAS_W - 16);
    for (let idx = enemies.length - 1; idx >= 0; idx--) {
      const en = enemies[idx];
      if (en.flash > 0) en.flash--;

      if (en.z > 0 || en.vz !== 0) {
        en.z += en.vz;
        en.vz -= CONFIG.GRAVITY * 0.9;
        if (en.z <= 0) {
          en.z = 0;
          en.vz = 0;
          en.juggleCount = 0;
          if (en.state === 'jump') en.state = 'walk';
        }
      }

      // Estado especial: Enemigo lanzado horizontalmente como proyectil de bolos!
      if (en.state === 'bowled') {
        en.x += en.vx;
        en.timer--;
        callbacks.onBowledStep && callbacks.onBowledStep(en);
        const hitBarrier = obstacles ? resolveObstacles(en, obstacles, 16, 9) : false;
        if (hitBarrier || en.timer <= 0 || en.x < cameraX + 16 || en.x > Math.min(zoneMaxX, cameraX + CONFIG.CANVAS_W - 16)) {
          en.state = 'hurt';
          en.vx = -Math.sign(en.vx || 1) * 2.5;
          en.vz = 4.2;
          en.timer = 18;
          callbacks.onBowledWallHit && callbacks.onBowledWallHit(en);
        }
        continue;
      }

      if (en.timer > 0) {
        en.x += en.vx;
        en.vx *= 0.84;
        if (obstacles) resolveObstacles(en, obstacles, 16, 9);
        en.x = Math.max(24, Math.min(zoneMaxX, en.x));
        en.timer--;
        if (en.timer === 0 && en.z === 0) en.state = 'walk';
        continue;
      }

      const dx = player.x - en.x;
      const dy = player.y - en.y;
      en.dir = dx >= 0 ? 1 : -1;

      // Patrones originales de los Jefes (General Kiba-Oni y Maestro Raiden-Kuro)
      if (en.isBoss) {
        en.specialCd--;
        if (en.specialCd <= 0) {
          en.specialCd = en.type === 'kensei' ? 95 : 125;
          if (Math.abs(dx) > 155) {
            en.state = 'attack';
            en.vx = en.dir * (en.type === 'kensei' ? 9.8 : 8.2);
            en.timer = 22;
            callbacks.onBossCharge && callbacks.onBossCharge(en);
            continue;
          } else {
            en.state = 'attack';
            en.timer = 24;
            callbacks.onBossSmash && callbacks.onBossSmash(en);
            continue;
          }
        }
      }

      const flankOffset = (idx % 2 === 0 ? -44 : 44);
      const goalX = player.x + (dx > 0 ? -44 : 44) + (idx > 1 ? flankOffset * 0.25 : 0);
      const gdx = goalX - en.x;

      if (Math.abs(dx) > 50 || Math.abs(dy) > 18) {
        en.state = 'walk';
        if (Math.abs(gdx) > 6) en.x += Math.sign(gdx) * en.speed;
        if (Math.abs(dy) > 5) en.y += Math.sign(dy) * (en.speed * 0.68);
        en.y = Math.max(CONFIG.WALK_TOP, Math.min(CONFIG.WALK_BOTTOM, en.y));
        if (obstacles) resolveObstacles(en, obstacles, 16, 9);
        en.x = Math.max(24, Math.min(zoneMaxX, en.x));
      } else {
        en.atkCooldown--;
        if (en.atkCooldown <= 0) {
          en.state = 'attack';
          en.timer = 20;
          en.atkCooldown = en.type === 'kunoichi' ? 38 : 54;
          callbacks.onEnemyAttack && callbacks.onEnemyAttack(en);
        }
      }
    }
  }

  return { createPlayer, createEnemy, updatePlayer, updateEnemies };
})();
