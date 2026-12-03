// ============================================================================
// RENDERIZADOR 16-BIT .PNG (640x360, Y-Sorting, Cofres, Botín y Jefe Kiba-Oni)
// ============================================================================

const Renderer = (() => {
  const W = CONFIG.CANVAS_W;
  const H = CONFIG.CANVAS_H;

  function renderWorld(ctx, world) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    if (world.screenShake > 0) {
      ctx.translate(
        Math.round((Math.random() - 0.5) * world.screenShake),
        Math.round((Math.random() - 0.5) * world.screenShake)
      );
    }

    // 1. Escenarios .PNG
    drawStagePNG(ctx, world);

    // 2. Entidades, Vallas y Puertas de Transición ordenadas por eje Y (profundidad 2.5D)
    ctx.save();
    ctx.translate(-Math.round(world.cameraX), 0);

    const renderQueue = [];
    if (world.barriers) {
      world.barriers.forEach(br => {
        if (!br.invisible) {
          renderQueue.push({ y: br.y, fn: () => drawBarrier(ctx, br) });
        }
      });
    }
    if (world.portal) {
      renderQueue.push({ y: world.portal.y, fn: () => drawPortal(ctx, world.portal, world.tick) });
    }
    world.props.forEach(pr => renderQueue.push({ y: pr.y, fn: () => drawProp(ctx, pr, world.tick) }));
    world.pickups.forEach(pk => renderQueue.push({ y: pk.y, fn: () => drawPickup(ctx, pk, world.tick) }));
    world.enemies.forEach(en => renderQueue.push({ y: en.y, fn: () => drawEnemy(ctx, en, world.tick) }));
    if (world.pet) {
      renderQueue.push({ y: world.pet.y, fn: () => drawPetCompanion(ctx, world.pet, world.tick) });
    }
    renderQueue.push({ y: world.player.y, fn: () => drawHero(ctx, world.player, world.tick) });

    renderQueue.sort((a, b) => a.y - b.y);
    renderQueue.forEach(item => item.fn());

    // 3. Efectos elementales, proyectiles, chispas y textos
    drawCombatFX(ctx, world);

    ctx.restore();
    ctx.restore();

    // Efecto invernal para el Dojo Nevado de Navidad
    if (world.zone && world.zone.xmasSnow) {
      ctx.fillStyle = 'rgba(130, 200, 255, 0.10)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 48; i++) {
        const sx = ((i * 73 + world.tick * (0.6 + (i % 3) * 0.35) - world.cameraX * 0.25) % W + W) % W;
        const sy = ((i * 47 + world.tick * (1.1 + (i % 4) * 0.3)) % H);
        const sz = (i % 3 === 0) ? 3 : 2;
        ctx.fillRect(Math.floor(sx), Math.floor(sy), sz, sz);
      }
    }

    // 4. HUD Superior con Vida, Energía, Monedas de Oro y Barra de Jefe
    drawArcadeHUD(ctx, world);

    // 5. Fundido de transición al cruzar una puerta hacia la siguiente pantalla
    if (world.zoneTransition) {
      const tr = world.zoneTransition;
      const alpha = tr.phase === 'out'
        ? Math.min(1, tr.timer / tr.duration)
        : Math.max(0, 1 - tr.timer / tr.duration);
      ctx.fillStyle = `rgba(10, 5, 14, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      if (alpha > 0.55 && tr.bannerText) {
        ctx.font = 'bold 12px monospace';
        ctx.fillStyle = '#ffe135';
        const tw = ctx.measureText(tr.bannerText).width || 220;
        ctx.fillText(tr.bannerText, Math.round((W - tw) * 0.5), Math.round(H * 0.52));
      }
    }
  }

  function drawStagePNG(ctx, world) {
    const bgKey = (world.zone && world.zone.bgKey) ? world.zone.bgKey : 'bgStreet';
    const bgImg = Assets.getRaw(bgKey);
    const camX = Math.round(world.cameraX);
    const zoneLen = (world.zone && world.zone.length) ? world.zone.length : W;

    ctx.fillStyle = '#0c081c';
    ctx.fillRect(0, 0, W, H);

    // Dibuja únicamente el escenario de la zona activa (sin pegar Street y Boss ni pintar líneas rojas)
    if (bgImg) {
      const firstTile = Math.max(0, Math.floor(camX / W));
      const maxTile = Math.ceil(zoneLen / W);
      for (let t = firstTile; t <= Math.min(maxTile - 1, firstTile + 2); t++) {
        const dx = t * W - camX;
        ctx.drawImage(bgImg, dx, 0, W, H);
        if (bgKey === 'bgStreet' && t > 0) {
          ctx.fillStyle = '#120c24';
          ctx.fillRect(dx - 3, 0, 6, Math.round(H * 0.55));
        }
      }
    }

    if (world.lightningTimer > 4) {
      ctx.fillStyle = 'rgba(255, 200, 180, 0.34)';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawBarrier(ctx, br) {
    const gx = Math.round(br.x);
    const gy = Math.round(br.y);
    drawShadow(ctx, gx, gy + 2, br.halfW, 8, 0);
    const img = Assets.getRaw('propBarrierFence');
    if (img) {
      ctx.drawImage(img, gx - (img.naturalWidth >> 1), gy - img.naturalHeight + 10);
    }
  }

  function drawPortal(ctx, portal, tick) {
    const gx = Math.round(portal.x);
    const gy = Math.round(portal.y);
    drawShadow(ctx, gx, gy + 4, 46, 12, 0);

    const key = portal.unlocked ? 'propGateOpen' : 'propGateClosed';
    const img = Assets.getRaw(key);
    if (img) {
      const ix = gx - (img.naturalWidth >> 1);
      const iy = gy - img.naturalHeight + 14;
      ctx.drawImage(img, ix, iy);

      // Resplandor animado en el umbral de la puerta cuando está abierta!
      if (portal.unlocked) {
        const pulse = 0.22 + 0.14 * Math.sin(tick * 0.14);
        ctx.fillStyle = `rgba(255, 224, 115, ${pulse.toFixed(3)})`;
        ctx.fillRect(gx - 18, gy - 68, 28, 62);

        if (Math.floor(tick / 14) % 2 === 0) {
          const lbl = portal.labelOpen || '⛩️ ENTRA ➔';
          ctx.fillStyle = 'rgba(12, 7, 5, 0.88)';
          ctx.fillRect(gx - 78, iy - 22, 156, 18);
          ctx.strokeStyle = '#f5cd63';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(gx - 78, iy - 22, 156, 18);
          ctx.font = 'bold 10px monospace';
          ctx.fillStyle = '#ffe135';
          ctx.fillText(lbl, gx - 70, iy - 9);
        }
      }
    }
  }

  function drawShadow(ctx, x, y, rx, ry, z = 0) {
    const sc = Math.max(0.42, 1 - z / 140);
    ctx.fillStyle = 'rgba(5, 3, 14, 0.58)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), rx * sc, ry * sc, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHero(ctx, p, tick) {
    if (p.invuln > 0 && (tick % 4 < 2)) return;

    const gx = Math.round(p.x);
    const gy = Math.round(p.y);
    const gz = Math.round(p.z);

    drawShadow(ctx, gx, gy, 24, 7, gz);

    let spr = null;
    let bobY = 0;
    let anchorRatio = 0.36;
    const wpn = Combat.getEquippedWeapon(p);

    if (p.state === 'jump' && (p.heroId === 'dino' || p.heroId === 'kata')) {
      spr = Assets.getHeroFrame(p.heroId, 'runStrip', p.vz > 0 ? 3 : 1, false);
      anchorRatio = 0.50;
    } else if (p.state === 'kick' || p.state === 'jumpkick') {
      const kf = (p.state === 'jumpkick' && p.kickFrame === 3 && p.z > 10) ? 2 : (p.kickFrame || 0);
      const kSpr = Assets.getHeroFrame(p.heroId, 'kickStrip', kf, false);
      if (kSpr) {
        spr = kSpr;
        anchorRatio = 0.50;
      } else {
        spr = Assets.getHeroFrame(p.heroId, 'kick', 0, false);
        anchorRatio = p.heroId === 'dino' ? 0.44 : 0.46;
      }
    } else if (p.state === 'jump') {
      spr = Assets.getHeroFrame(p.heroId, 'kick', 0, false);
      anchorRatio = 0.46;
    } else if (p.state === 'punch' || p.state === 'throw') {
      if (wpn.id === 'katana' || wpn.isKatanaStyle) {
        const katFrame = p.state === 'throw'
          ? (p.stateTimer > 11 ? 1 : 2)
          : (p.stateTimer > 13 ? 0 : (p.stateTimer > 9 ? 1 : (p.stateTimer > 4 ? 2 : 3)));
        const ksSpr = Assets.getHeroFrame(p.heroId, 'katanaStrip', katFrame, false);
        if (ksSpr) {
          spr = ksSpr;
          anchorRatio = 0.50;
        } else if (p.punchFrame >= 1) {
          spr = Assets.getHeroFrame(p.heroId, 'katana', 0, false);
          anchorRatio = p.heroId === 'dino' ? 0.44 : 0.38;
        } else {
          spr = Assets.getHeroFrame(p.heroId, 'punchStrip', p.punchFrame, false);
          anchorRatio = 0.34;
        }
      } else {
        spr = Assets.getHeroFrame(p.heroId, 'punchStrip', p.punchFrame, false);
        anchorRatio = p.heroId === 'kata' ? 0.50 : (p.heroId === 'dino' ? 0.44 : 0.34);
      }
    } else if (p.state === 'walk' || p.state === 'run') {
      const runFrame = Math.floor(tick / (p.state === 'run' ? 4 : 7)) % 4;
      spr = Assets.getHeroFrame(p.heroId, 'runStrip', runFrame, false);
      if (spr) {
        anchorRatio = 0.50;
        bobY = (runFrame === 1 || runFrame === 3) ? -1 : 0;
      } else {
        spr = Assets.getHeroFrame(p.heroId, 'run', 0, false);
        anchorRatio = 0.48;
        bobY = -Math.abs(Math.round(Math.sin(tick * 0.35) * 3));
      }
    } else {
      const breathFrame = (Math.floor(tick / 26) % 2 === 0) ? 0 : 3;
      spr = Assets.getHeroFrame(p.heroId, 'punchStrip', breathFrame, p.state === 'hurt');
      anchorRatio = p.heroId === 'kata' ? 0.50 : (p.heroId === 'dino' ? 0.44 : 0.34);
      bobY = (breathFrame === 3) ? -1 : 0;
    }

    if (!spr) return;

    ctx.save();
    ctx.translate(gx, gy - gz + bobY);
    ctx.scale(p.dir, 1);
    if (p.state === 'hurt') ctx.rotate(-0.14);

    ctx.drawImage(spr, -Math.round(spr.width * anchorRatio), -spr.height + 4);
    ctx.restore();

    // Indicador visual de recarga del Coletazo encima de Ninja Dino
    if (p.heroId === 'dino' && p.tailCd > 0) {
      const ratio = 1 - (p.tailCd / (p.tailMaxCd || 210));
      const bw = 34;
      const bx = gx - Math.round(bw / 2);
      const by = gy - gz - spr.height - 4;
      ctx.fillStyle = 'rgba(10, 14, 10, 0.85)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = '#84f542';
      ctx.fillRect(bx, by, Math.max(2, Math.round(bw * ratio)), 3);
    }
  }

  function drawEnemy(ctx, en, tick) {
    const gx = Math.round(en.x);
    const gy = Math.round(en.y);
    const gz = Math.round(en.z);

    drawShadow(ctx, gx, gy, en.isBoss ? 34 : 22, en.isBoss ? 10 : 7, gz);

    const spr = Assets.getEnemyFrame(en.type, en.state, en.flash > 0, tick + Math.floor(en.x), en.timer);
    if (!spr) return;

    // Los enemigos con tira animada ya incluyen el avance del cuerpo en el propio fotograma
    const hasStrip = typeof spr.anchorX === 'number';
    const walkBob = en.state === 'walk' ? -Math.abs(Math.round(Math.sin(tick * 0.28 + en.x) * (hasStrip ? 2 : 3))) : 0;
    const lunge = (en.state === 'attack' && !en.isBoss) ? en.dir * (hasStrip ? 4 : 9) : 0;

    ctx.save();
    ctx.translate(gx + lunge, gy - gz + walkBob);

    if (en.state === 'bowled') {
      // Gira a toda velocidad mientras arrolla a otros enemigos!
      ctx.translate(0, -Math.round(spr.height * 0.45));
      ctx.rotate(tick * 0.55 * Math.sign(en.vx || 1));
      ctx.drawImage(spr, -Math.round(spr.width * 0.5), -Math.round(spr.height * 0.5));
      ctx.restore();
      return;
    }

    ctx.scale(en.dir === -1 ? 1 : -1, 1);
    if (en.state === 'hurt') ctx.rotate(0.16);

    // En el ataque de los jefes el arma sobresale hacia delante (izquierda nativa)
    let anchorX = (en.isBoss && en.state === 'attack')
      ? -Math.round(spr.width * 0.68)
      : -Math.round(spr.width * 0.5);
    if (hasStrip) anchorX = -spr.anchorX;
    ctx.drawImage(spr, anchorX, -spr.height + 4);
    ctx.restore();
  }

  function drawProp(ctx, pr, tick) {
    const gx = Math.round(pr.x);
    const gy = Math.round(pr.y);
    const gz = Math.round(pr.z || 0);
    drawShadow(ctx, gx, gy, pr.type === 'katana_altar' ? 30 : 21, pr.type === 'katana_altar' ? 9 : 6, gz);

    if (pr.type === 'katana_altar') {
      const aImg = Assets.getRaw(pr.claimed ? 'propKatanaAltarEmpty' : 'propKatanaAltar');
      if (!pr.claimed) {
        const beamAlpha = 0.16 + 0.1 * Math.sin(tick * 0.12);
        ctx.fillStyle = `rgba(255, 232, 120, ${beamAlpha.toFixed(3)})`;
        ctx.fillRect(gx - 24, gy - 96, 48, 92);
      }
      if (aImg) {
        ctx.drawImage(aImg, gx - (aImg.naturalWidth >> 1), gy - aImg.naturalHeight + 6);
      }
      if (!pr.claimed && Math.floor(tick / 14) % 2 === 0) {
        ctx.fillStyle = 'rgba(12, 7, 5, 0.9)';
        ctx.fillRect(gx - 78, gy - 88, 156, 17);
        ctx.strokeStyle = '#ffe135';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx - 78, gy - 88, 156, 17);
        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = '#ffe135';
        ctx.fillText('🗡️ ¡TOMA LAS KATANAS!', gx - 70, gy - 76);
      }
      return;
    }

    let key = 'propCrate';
    if (pr.type === 'chest') key = pr.opened ? 'propChestOpen' : 'propChestClosed';
    else if (pr.type === 'hydrant') key = 'propHydrant';
    else if (pr.type === 'barrel') key = 'propBarrel';

    const img = Assets.getRaw(key);
    if (!img) return;
    ctx.drawImage(img, gx - (img.naturalWidth >> 1), gy - gz - img.naturalHeight + 4);

    // Destello dorado sobre cofres cerrados para invitar a golpearlos
    if (pr.type === 'chest' && !pr.opened && gz === 0 && (Math.floor(tick / 15) % 2 === 0)) {
      ctx.fillStyle = '#ffe135';
      ctx.fillRect(gx - 2, gy - img.naturalHeight - 4, 4, 4);
    }
  }

  function drawPetCompanion(ctx, pet, tick) {
    const gx = Math.round(pet.x);
    const gy = Math.round(pet.y);
    const hop = Math.abs(Math.round(Math.sin(tick * 0.2) * 5));
    drawShadow(ctx, gx, gy + 2, 13, 4, hop);

    const frameIdx = Math.floor(tick / 12) % 2;
    const spr = pet.spriteKey ? Assets.getPetFrame(pet.spriteKey, frameIdx) : null;
    if (spr) {
      ctx.save();
      ctx.translate(gx, gy - hop);
      ctx.scale(pet.dir || 1, 1);
      if (pet.rollingTimer > 0) {
        ctx.translate(0, -18);
        ctx.rotate(tick * 0.55);
        ctx.drawImage(spr, -18, -18, 36, 36);
      } else {
        ctx.drawImage(spr, -19, -36, 38, 38);
      }
      ctx.restore();
      return;
    }

    ctx.font = '18px sans-serif';
    ctx.fillText(pet.icon || '🐶', gx - 10, gy - 14 - hop);
  }

  function drawPickup(ctx, pk, tick) {
    const gx = Math.round(pk.x);
    const gy = Math.round(pk.y);
    const gz = Math.round((pk.z || 0) - pk.bob);
    drawShadow(ctx, gx, gy, pk.type === 'coin' ? 8 : 14, pk.type === 'coin' ? 3 : 5, Math.max(0, gz));

    if (pk.type === 'coin') {
      // Moneda de oro giratoria 16-bit estilo Castle Crashers!
      const spinW = Math.max(3, Math.round(Math.abs(Math.cos(tick * 0.22 + pk.x)) * 10));
      const cy = gy - Math.max(0, gz) - 8;
      ctx.fillStyle = '#090612';
      ctx.fillRect(gx - (spinW >> 1) - 1, cy - 6, spinW + 2, 12);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(gx - (spinW >> 1), cy - 5, spinW, 10);
      if (spinW > 5) {
        ctx.fillStyle = '#fff9bf';
        ctx.fillRect(gx - 1, cy - 3, 2, 6);
      }
      return;
    }

    const key = pk.type === 'potion' ? 'propPotion' : 'propRamen';
    const img = Assets.getRaw(key);
    if (img) {
      ctx.drawImage(img, gx - (img.naturalWidth >> 1), gy - Math.max(0, gz) - img.naturalHeight + 4);
    }
  }

  function drawCombatFX(ctx, world) {
    world.slashArcs.forEach(sa => {
      const alpha = 1 - sa.frame / sa.maxFrame;
      ctx.save();
      ctx.translate(Math.round(sa.x), Math.round(sa.y));
      ctx.scale(sa.dir, 1);
      ctx.globalAlpha = alpha;
      const rad = sa.heavy ? 44 : 30;
      ctx.strokeStyle = sa.color;
      ctx.lineWidth = sa.heavy ? 7 : 5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, -1.0, 1.0);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });

    world.projectiles.forEach(pr => {
      ctx.save();
      ctx.translate(Math.round(pr.x), Math.round(pr.y - pr.z));
      if (pr.isWave) {
        // Onda cortante de jefe (carmesí en Kiba-Oni / relámpago cian en Shogun Raiden-Kuro)
        ctx.scale(Math.sign(pr.vx), 1);
        ctx.strokeStyle = pr.color || '#ff4d1a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, 22, -1.1, 1.1);
        ctx.stroke();
        ctx.strokeStyle = pr.color ? '#e0f2fe' : '#ffe135';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.rotate(pr.rot);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-8, -2, 16, 4);
        ctx.fillRect(-2, -8, 4, 16);
      }
      ctx.restore();
    });

    world.particles.forEach(pt => {
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    });

    world.sparks.forEach(sp => {
      const r = (sp.big ? 15 : 9) + sp.frame * 3;
      ctx.save();
      ctx.translate(Math.round(sp.x), Math.round(sp.y));
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + sp.frame * 0.08;
        ctx.fillStyle = sp.frame % 2 === 0 ? '#ffe135' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
        ctx.lineTo(Math.cos(a - 0.22) * r * 0.45, Math.sin(a - 0.22) * r * 0.45);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });

    world.popTexts.forEach(pt => {
      ctx.font = 'bold 11px "Press Start 2P", monospace';
      const tx = Math.round(pt.x - pt.text.length * 4.6);
      const ty = Math.round(pt.y);
      ctx.fillStyle = '#090612';
      ctx.fillText(pt.text, tx + 2, ty + 2);
      ctx.fillStyle = pt.color;
      ctx.fillText(pt.text, tx, ty);
    });
  }

  function drawArcadeHUD(ctx, world) {
    const p = world.player;
    const prof = p.profile;

    ctx.fillStyle = 'rgba(8, 5, 20, 0.86)';
    ctx.fillRect(0, 0, W, 44);
    ctx.fillStyle = '#533b8c';
    ctx.fillRect(0, 43, W, 2);

    ctx.fillStyle = '#1b1338';
    ctx.fillRect(10, 5, 34, 34);
    ctx.strokeStyle = prof.colorLight;
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 5, 34, 34);
    const headFrame = Assets.getHeroFrame(p.heroId, 'punchStrip', 0, false);
    if (headFrame) {
      const headX = Math.max(0, Math.min(headFrame.width - 42, Math.round(headFrame.width * (p.heroId === 'kata' ? 0.35 : (p.heroId === 'dino' ? 0.33 : 0.16)))));
      ctx.drawImage(headFrame, headX, 2, 42, 40, 12, 7, 30, 30);
    }

    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = prof.colorLight;
    ctx.fillText(prof.shortName, 52, 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(world.score).padStart(7, '0'), 112, 15);

    // Marcador visual de Monedas en el HUD del Canvas (pulsa e ilumina al ganar monedas!)
    const flash = world.coinFlashTimer > 0;
    const totalCoins = world.totalGold !== undefined ? world.totalGold : world.runGold;
    const boxX = 228;
    const boxY = 5;
    const boxW = 122;
    const boxH = 18;
    ctx.fillStyle = flash ? '#4a3008' : '#1f1408';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = flash ? '#fff59d' : '#f5cd63';
    ctx.lineWidth = flash ? 2 : 1.5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Icono de moneda pixel-art en el marcador
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(boxX + 11, boxY + 9, flash ? 6 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9bf';
    ctx.fillRect(boxX + 10, boxY + 6, 2, 6);

    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = flash ? '#ffffff' : '#ffe45e';
    const coinTxt = world.lastCoinStreak > 0 && flash
      ? `${totalCoins} (+${world.lastCoinStreak})`
      : `${totalCoins}`;
    ctx.fillText(coinTxt, boxX + 21, boxY + 13);

    for (let i = 0; i < p.maxHp; i++) {
      const bx = 52 + i * 8;
      ctx.fillStyle = i < p.hp ? '#ffe135' : '#3d1526';
      ctx.fillRect(bx, 21, 6, 9);
      if (i < p.hp) {
        ctx.fillStyle = '#ff8800';
        ctx.fillRect(bx, 27, 6, 3);
      }
    }

    ctx.fillStyle = '#1b2642';
    ctx.fillRect(52, 34, 158, 5);
    if (p.heroId === 'dino') {
      const tailRatio = p.tailCd > 0 ? (1 - p.tailCd / (p.tailMaxCd || 210)) : 1;
      ctx.fillStyle = p.tailCd > 0 ? '#4d9e2a' : ((world.tick % 16 < 8) ? '#b7ff5e' : '#7bf179');
      ctx.fillRect(52, 34, Math.round(tailRatio * 158), 5);
    } else {
      ctx.fillStyle = prof.fxColor;
      ctx.fillRect(52, 34, Math.round((p.energy / p.maxEnergy) * 158), 5);
    }

    if (world.comboCount >= 2) {
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = '#ffe135';
      ctx.fillText(`${world.comboCount} HIT!`, 232, 29);
    }

    const boss = world.enemies.find(e => e.isBoss);
    if (boss) {
      ctx.font = 'bold 11px monospace';
      const bossLabel = boss.type === 'kensei'
        ? '⚔️ MAESTRO RAIDEN-KURO'
        : '👹 GENERAL KIBA-ONI';
      ctx.fillStyle = boss.type === 'kensei' ? '#7dd3fc' : '#ff8c42';
      ctx.fillText(bossLabel, 392, 16);
      ctx.fillStyle = '#2e1020';
      ctx.fillRect(392, 22, 232, 12);
      const wf = Math.round((boss.hp / boss.maxHp) * 228);
      ctx.fillStyle = boss.type === 'kensei' ? '#38bdf8' : '#ff3b2f';
      ctx.fillRect(394, 24, wf, 8);
    } else if (world.activeTargetHUD) {
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#df7aff';
      ctx.fillText(world.activeTargetHUD.name, 415, 16);
      const segs = Math.min(20, world.activeTargetHUD.maxHp);
      const filled = Math.ceil((world.activeTargetHUD.hp / world.activeTargetHUD.maxHp) * segs);
      for (let i = 0; i < segs; i++) {
        ctx.fillStyle = i < filled ? '#ff2e88' : '#361529';
        ctx.fillRect(415 + i * 9, 22, 7, 9);
      }
    }

    if (world.goArrowTimer > 0 && Math.floor(world.tick / 12) % 2 === 0) {
      ctx.fillStyle = '#090612';
      ctx.fillRect(W - 122, 56, 106, 30);
      ctx.strokeStyle = '#ffe135';
      ctx.lineWidth = 2;
      ctx.strokeRect(W - 122, 56, 106, 30);
      ctx.font = 'bold 14px monospace';
      ctx.fillStyle = '#ffe135';
      ctx.fillText('AVANZA ➔', W - 110, 76);
    }
  }

  return { renderWorld };
})();
