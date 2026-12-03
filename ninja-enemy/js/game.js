// ============================================================================
// BUCLE PRINCIPAL DE JUEGO, COFRES DE BOTÍN, ORO ACUMULADO Y PANTALLAS
// ============================================================================

(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  let saveData = SaveManager.load();

  const screenMenu = document.getElementById('screen-menu');
  const screenGame = document.getElementById('screen-game');
  const crtOverlay = document.getElementById('crtOverlay');
  const hudStageTitle = document.getElementById('hudStageTitle');
  const weaponBar = document.getElementById('weaponBar');

  const modalInstructions = document.getElementById('modal-instructions');
  const modalSettings = document.getElementById('modal-settings');
  const modalPause = document.getElementById('modal-pause');
  const modalComplete = document.getElementById('modal-complete');
  const modalGameOver = document.getElementById('modal-gameover');

  let running = false;
  let paused = false;
  let world = null;

  GameAudio.setVolume(saveData.volume);
  GameAudio.setMuted(saveData.muted);

  const previewCanvases = Array.from(document.querySelectorAll('.hero-preview-cv'));
  const titleSceneCanvas = document.getElementById('titleSceneCanvas');
  const titleCtx = titleSceneCanvas ? titleSceneCanvas.getContext('2d') : null;

  // Pétalos de cerezo (sakura), hojas de arce (momiji) y luciérnagas para la escena japonesa de inicio
  const titlePetals = Array.from({ length: 28 }, (_, i) => ({
    x: 208 + (i * 37) % 318,
    y: 74 + (i * 29) % 215,
    vx: 0.22 + (i % 4) * 0.08,
    vy: 0.26 + (i % 3) * 0.09,
    phase: i * 0.7,
    isMaple: i % 5 === 0,
    size: i % 3 === 0 ? 3 : 2
  }));

  const titleFireflies = Array.from({ length: 7 }, (_, i) => ({
    baseX: 248 + i * 38,
    baseY: 215 + (i % 3) * 20,
    phase: i * 1.15
  }));

  function renderTitleBackdrop(now) {
    if (!titleCtx) return;
    const w = titleSceneCanvas.width;
    const h = titleSceneCanvas.height;
    titleCtx.imageSmoothingEnabled = false;

    const bg = Assets.getRaw('bgTitle');
    if (bg) {
      titleCtx.drawImage(bg, 0, 0, w, h);
    } else {
      titleCtx.fillStyle = '#140b06';
      titleCtx.fillRect(0, 0, w, h);
    }

    const t = now * 0.001;

    // 1. Animación exterior a través de la puerta/ventana abierta (jardín japonés, bosque y montaña)
    titleCtx.save();
    titleCtx.beginPath();
    titleCtx.rect(208, 72, 320, 222);
    titleCtx.clip();

    // Niebla suave deslizándose sobre el bosque al pie de la montaña
    for (let m = 0; m < 3; m++) {
      const mx = 200 + ((t * (7 + m * 3) + m * 120) % 380) - 60;
      const my = 186 + m * 14 + Math.sin(t * 0.8 + m) * 2;
      const mistGrad = titleCtx.createLinearGradient(mx, my, mx + 135, my);
      mistGrad.addColorStop(0, 'rgba(210, 228, 245, 0)');
      mistGrad.addColorStop(0.5, 'rgba(210, 228, 245, 0.13)');
      mistGrad.addColorStop(1, 'rgba(210, 228, 245, 0)');
      titleCtx.fillStyle = mistGrad;
      titleCtx.fillRect(mx, my, 135, 10);
    }

    // Luz cálida dentro de la linterna de piedra (tōrō) del jardín
    const toroPulse = 0.22 + Math.sin(t * 3.4) * 0.06;
    const toroGrad = titleCtx.createRadialGradient(268, 223, 1, 268, 223, 18);
    toroGrad.addColorStop(0, `rgba(255, 214, 120, ${toroPulse + 0.2})`);
    toroGrad.addColorStop(1, 'rgba(255, 180, 70, 0)');
    titleCtx.fillStyle = toroGrad;
    titleCtx.fillRect(250, 205, 36, 36);

    // Chorro de agua brillante en la fuente de bambú (shishi-odoshi) y ondas en el estanque koi
    for (let d = 0; d < 4; d++) {
      const prog = (t * 2.4 + d * 0.25) % 1;
      const wx = Math.round(472 - prog * 7);
      const wy = Math.round(263 + prog * 16);
      titleCtx.fillStyle = prog > 0.75 ? '#ffffff' : '#9beeff';
      titleCtx.fillRect(wx, wy, 2, 2);
    }
    const rippleR = 2 + ((t * 9) % 11);
    const rippleAlpha = Math.max(0, 0.55 - rippleR / 20);
    titleCtx.strokeStyle = `rgba(195, 244, 255, ${rippleAlpha})`;
    titleCtx.lineWidth = 1;
    titleCtx.beginPath();
    titleCtx.ellipse(465, 280, rippleR, Math.max(1, rippleR * 0.35), 0, 0, Math.PI * 2);
    titleCtx.stroke();

    // Luciérnagas suaves entre el musgo y el bambú
    titleFireflies.forEach(ff => {
      const fx = Math.round(ff.baseX + Math.sin(t * 1.1 + ff.phase) * 9);
      const fy = Math.round(ff.baseY + Math.cos(t * 1.4 + ff.phase) * 6);
      const fa = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.8 + ff.phase));
      titleCtx.fillStyle = `rgba(245, 255, 160, ${fa})`;
      titleCtx.fillRect(fx, fy, 2, 2);
    });

    // Pétalos de cerezo (sakura) y hojas rojas de arce (momiji) mecidos por la brisa
    titlePetals.forEach(pt => {
      pt.x += pt.vx + Math.sin(t * 1.6 + pt.phase) * 0.14;
      pt.y += pt.vy;
      if (pt.x > 528 || pt.y > 292) {
        pt.x = 208 + ((pt.x * 17 + 43) % 270);
        pt.y = 73;
      }
      titleCtx.fillStyle = pt.isMaple ? '#e03c28' : '#ffb3d1';
      titleCtx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, Math.max(1, pt.size - 1));
    });

    titleCtx.restore();

    // 2. Lámpara de papel (andon) de la izquierda: el resplandor se dibuja POR ENCIMA del PNG y
    //    sube/baja lentamente (ciclo de ~6 s) como una llama respirando.
    const breathe = 0.5 + 0.5 * Math.sin(t * 1.05);          // 0..1, muy lento
    const lanternPulse = 0.10 + breathe * 0.26;              // 0.10 (tenue) .. 0.36 (intensa)
    titleCtx.save();
    titleCtx.globalCompositeOperation = 'lighter';           // suma luz sobre la ilustración
    const andonGrad = titleCtx.createRadialGradient(120, 284, 4, 120, 292, 96);
    andonGrad.addColorStop(0, `rgba(255, 214, 130, ${(lanternPulse + 0.10).toFixed(3)})`);
    andonGrad.addColorStop(0.45, `rgba(255, 168, 70, ${(lanternPulse * 0.55).toFixed(3)})`);
    andonGrad.addColorStop(1, 'rgba(255, 140, 40, 0)');
    titleCtx.fillStyle = andonGrad;
    titleCtx.fillRect(14, 190, 216, 194);

    // Núcleo del papel de la lámpara: se aviva y se atenúa con el mismo ritmo
    const coreGrad = titleCtx.createRadialGradient(120, 284, 2, 120, 284, 26);
    coreGrad.addColorStop(0, `rgba(255, 236, 170, ${(0.10 + breathe * 0.30).toFixed(3)})`);
    coreGrad.addColorStop(1, 'rgba(255, 200, 100, 0)');
    titleCtx.fillStyle = coreGrad;
    titleCtx.fillRect(90, 254, 60, 60);
    titleCtx.restore();
  }

  function renderMenuPreviews() {
    const now = Date.now();
    if (screenMenu.classList.contains('active')) {
      renderTitleBackdrop(now);

      const seq = [0, 0, 0, 1, 2, 2, 3, 0];
      const baseStep = Math.floor(now / 130);
      previewCanvases.forEach((cv, i) => {
        const pctx = cv.getContext('2d');
        pctx.imageSmoothingEnabled = false;
        pctx.clearRect(0, 0, cv.width, cv.height);

        const heroId = cv.dataset.hero;
        const fIdx = seq[(baseStep + i * 2) % seq.length];
        const spr = Assets.getHeroFrame(heroId, 'punchStrip', fIdx, false);

        pctx.fillStyle = 'rgba(15, 9, 4, 0.48)';
        pctx.beginPath();
        pctx.ellipse(58, 108, 26, 7, 0, 0, Math.PI * 2);
        pctx.fill();

        if (spr) {
          const anchor = heroId === 'kata' ? 0.50 : (heroId === 'dino' ? 0.45 : 0.36);
          pctx.drawImage(spr, Math.round(58 - spr.width * anchor), 108 - spr.height);
        }
      });

      // Animar las vistas previas .PNG de personajes desbloqueables en la Tienda!
      document.querySelectorAll('.shop-hero-cv').forEach(hcv => {
        const g = hcv.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.clearRect(0, 0, hcv.width, hcv.height);
        const hId = hcv.dataset.heroPreview;
        const hSpr = Assets.getHeroFrame(hId, 'punchStrip', seq[baseStep % seq.length], false);
        if (hSpr) {
          const sc = Math.min(46 / hSpr.width, 46 / hSpr.height);
          const dw = Math.round(hSpr.width * sc);
          const dh = Math.round(hSpr.height * sc);
          g.drawImage(hSpr, Math.round((48 - dw) / 2), 48 - dh, dw, dh);
        }
      });

      // Animar las vistas previas .PNG de las 5 mascotas en Tienda y Sala de Equipo!
      const petFrame = Math.floor(now / 260) % 2;
      document.querySelectorAll('.pet-preview-cv').forEach(pcv => {
        const g = pcv.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.clearRect(0, 0, pcv.width, pcv.height);
        const pSpr = Assets.getPetFrame(pcv.dataset.petSprite, petFrame);
        if (pSpr) {
          g.drawImage(pSpr, 0, 0, pcv.width, pcv.height);
        }
      });
    }
    requestAnimationFrame(renderMenuPreviews);
  }

  function loadZone(targetWorld, zoneIdx, isInitial = false) {
    const zones = targetWorld.level.zones;
    const zDef = zones[zoneIdx] || zones[0];

    targetWorld.zoneIdx = zoneIdx;
    targetWorld.zone = zDef;
    targetWorld.enemies = [];
    targetWorld.props = (zDef.props || []).map(p => ({ ...p, z: 0, vz: 0 }));
    targetWorld.barriers = (zDef.barriers || []).map(b => ({ ...b }));
    targetWorld.portal = zDef.exitPortal
      ? { ...zDef.exitPortal, unlocked: false }
      : null;
    targetWorld.pickups = [];
    targetWorld.projectiles = [];
    targetWorld.waterJets = [];
    targetWorld.slashArcs = [];
    targetWorld.sparks = [];
    targetWorld.particles = [];
    targetWorld.popTexts = [];
    targetWorld.waves = (zDef.waves || []).map(w => ({ ...w, started: false, cleared: false }));
    targetWorld.waveIdx = 0;
    targetWorld.cameraX = 0;
    targetWorld.lockCameraX = null;
    targetWorld.goArrowTimer = 0;
    targetWorld.activeTargetHUD = null;

    targetWorld.player.x = zDef.spawnX || 96;
    targetWorld.player.y = zDef.spawnY || 276;
    targetWorld.player.z = 0;
    targetWorld.player.vx = 0;
    targetWorld.player.vz = 0;
    targetWorld.player.dir = 1;
    targetWorld.player.state = 'idle';

    (zDef.initialEnemies || []).forEach(e => {
      targetWorld.enemies.push(Entities.createEnemy(e.type, e.x, e.y, e.smoke, targetWorld.player.x));
    });

    // Si una zona no tiene ni oleadas ni enemigos iniciales, su puerta empieza abierta
    if (targetWorld.portal && targetWorld.waves.length === 0 && targetWorld.enemies.length === 0) {
      targetWorld.portal.unlocked = true;
    }

    hudStageTitle.textContent = zDef.title || `NIVEL ${targetWorld.level.code} · ${targetWorld.level.name.toUpperCase()}`;

    const isBossZone = (zDef.waves || []).some(w => w.isBoss);
    targetWorld.inBossMusic = isBossZone;
    if (!isInitial) {
      GameAudio.setBossMode(isBossZone);
      if (!saveData.muted) GameAudio.startMusic(isBossZone);
    }
  }

  function buildSolidObstacles(w) {
    const list = (w.barriers || []).slice();
    if (w.portal && !w.portal.unlocked) {
      list.push({
        x: w.portal.x,
        y: w.portal.y,
        halfW: w.portal.halfW,
        halfY: w.portal.halfY
      });
    }
    return list;
  }

  let coinBumpTimeout = null;
  function syncCoinBoards(bump = false) {
    const total = saveData.gold || 0;
    const menuEl = document.getElementById('menuCoinValue');
    const shopEl = document.getElementById('shopCoinValue');
    const hudEl  = document.getElementById('hudCoinValue');
    const gainEl = document.getElementById('hudCoinGain');

    if (menuEl) menuEl.textContent = String(total);
    if (shopEl) shopEl.textContent = String(total);
    if (hudEl)  hudEl.textContent  = String(total);

    if (gainEl) {
      const runGain = (world && world.runGold) ? world.runGold : 0;
      gainEl.textContent = `+${runGain}`;
      gainEl.classList.toggle('visible', runGain > 0);
    }

    if (bump) {
      const b1 = document.getElementById('menuCoinBoard');
      const b2 = document.getElementById('hudCoinBoard');
      if (b1) b1.classList.add('coin-bump');
      if (b2) b2.classList.add('coin-bump');
      if (coinBumpTimeout) clearTimeout(coinBumpTimeout);
      coinBumpTimeout = setTimeout(() => {
        if (b1) b1.classList.remove('coin-bump');
        if (b2) b2.classList.remove('coin-bump');
      }, 240);
    }
  }

  function isItemOwned(itemId) {
    return Array.isArray(saveData.ownedItems) && saveData.ownedItems.includes(itemId);
  }

  function isHeroUnlocked(heroId) {
    const h = CONFIG.HEROES[heroId];
    if (!h) return false;
    if (h.adventOnly) return Boolean(window.LeoAdvent && window.LeoAdvent.hasReward('ninja_elfo'));
    if (!h.shopItemId) return true;
    return isItemOwned(h.shopItemId);
  }
  const elfoCardEl = document.getElementById('heroCardElfo');
  if (elfoCardEl) {
    elfoCardEl.style.display = isHeroUnlocked('elfo') ? '' : 'none';
  }
  if (!isHeroUnlocked(saveData.selectedHero)) {
    saveData.selectedHero = 'azul';
  }
  if ((saveData.selectedLevelIdx || 0) >= LEVELS.length) {
    saveData.selectedLevelIdx = 0;
  }

  function isWeaponAvailable(weapon) {
    if (!weapon) return false;
    if (weapon.id === 'fists') return true;
    if (weapon.requiresAltar) return !!saveData.katanaObtained;
    if (weapon.shopItemId) return isItemOwned(weapon.shopItemId);
    const highestAvailableLevel = Math.min(saveData.unlockedLevel, LEVELS.length);
    return highestAvailableLevel >= weapon.unlockLevel;
  }

  function isSkillAvailable(skill) {
    if (!skill) return false;
    if (skill.unlockType === 'default') return true;
    if (skill.unlockType === 'beat_level_1') return !!(saveData.level1Beaten || saveData.unlockedLevel >= 2);
    if (skill.unlockType === 'katana_obtained') return !!saveData.katanaObtained;
    if (skill.unlockType === 'shop') return isItemOwned(skill.shopItemId);
    return false;
  }

  function getStartingWeaponIndex() {
    const idx = CONFIG.WEAPONS.findIndex(w => w.id === saveData.equippedWeaponId && isWeaponAvailable(w));
    return idx >= 0 ? idx : 0;
  }

  function createActivePetInstance(px, py) {
    if (!saveData.equippedPetId || !isItemOwned(saveData.equippedPetId)) return null;
    const petDef = CONFIG.SHOP_ITEMS.find(it => it.id === saveData.equippedPetId);
    if (!petDef) return null;
    return {
      id: petDef.id,
      name: petDef.name,
      icon: petDef.icon,
      spriteKey: petDef.spriteKey || null,
      color: petDef.petColor || '#ffe135',
      x: px - 34,
      y: py - 8,
      dir: 1,
      rollingTimer: 0,
      cd: 70
    };
  }

  function startLevel(levelIndex = saveData.selectedLevelIdx || 0) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    saveData.selectedLevelIdx = safeIdx;
    SaveManager.save(saveData);

    const levelDef = LEVELS[safeIdx] || LEVELS[0];
    const restartPauseBtn = document.getElementById('btnRestartPause');
    const retryGameOverBtn = document.getElementById('btnRetryGameOver');
    if (restartPauseBtn) restartPauseBtn.textContent = `🔄 REINICIAR NIVEL ${levelDef.id}`;
    if (retryGameOverBtn) retryGameOverBtn.textContent = `🔄 REINTENTAR NIVEL ${levelDef.id}`;
    GameAudio.ensure();

    const startWpnIdx = getStartingWeaponIndex();
    const playerObj = Entities.createPlayer(saveData.selectedHero, startWpnIdx);

    world = {
      level: levelDef,
      levelIdx: safeIdx,
      zoneIdx: 0,
      zone: null,
      player: playerObj,
      pet: createActivePetInstance(playerObj.x, playerObj.y),
      enemies: [],
      props: [],
      barriers: [],
      portal: null,
      zoneTransition: null,
      inBossMusic: false,
      pickups: [],
      projectiles: [],
      waterJets: [],
      slashArcs: [],
      sparks: [],
      particles: [],
      popTexts: [],
      waves: [],
      waveIdx: 0,
      cameraX: 0,
      lockCameraX: null,
      screenShake: 0,
      hitStop: 0,
      lightningTimer: 0,
      goArrowTimer: 0,
      score: 0,
      runGold: 0,
      totalGold: saveData.gold || 0,
      coinFlashTimer: 0,
      coinStreakTimer: 0,
      lastCoinStreak: 0,
      activeCoinPop: null,
      comboCount: 0,
      comboTimer: 0,
      activeTargetHUD: null,
      tick: 0,
      startTime: Date.now(),

      addSpark(x, y, big = false) {
        this.sparks.push({ x, y, big, frame: 0, maxFrame: big ? 11 : 8 });
      },
      addPopText(x, y, text, color) {
        const obj = { x, y, text, color, life: 44 };
        this.popTexts.push(obj);
        return obj;
      },
      onKatanaAltarClaimed(altarProp) {
        saveData.katanaObtained = true;
        saveData.equippedWeaponId = 'katana';
        SaveManager.save(saveData);

        const katIdx = CONFIG.WEAPONS.findIndex(w => w.id === 'katana');
        if (katIdx >= 0) {
          this.player.weaponIdx = katIdx;
        }
        renderWeaponBar();
        refreshAllMenuPanels();

        GameAudio.sfx.victory();
        if (typeof Input !== 'undefined' && Input.rumble) {
          Input.rumble(200, 0.6, 0.95);
        }
        this.addPopText(altarProp.x, altarProp.y - 76, '🗡️ ¡KATANAS OBTENIDAS!', '#ffe135');
      },
      onBossDefeated() {
        handleLevelVictory();
      },
      onPlayerDefeated() {
        handleGameOver();
      }
    };

    loadZone(world, 0, true);
    // Si ya conseguiste las Katanas antes, dejar el altar visualmente reclamado salvo que quieras recoger su botín
    renderWeaponBar();
    syncCoinBoards(false);

    screenMenu.classList.remove('active');
    screenGame.classList.add('active');
    closeAllModals();

    running = true;
    paused = false;
    GameAudio.setBossMode(false);
    GameAudio.startMusic(false);
    canvas.focus();
  }

  function renderWeaponBar() {
    if (!weaponBar || !world) return;
    weaponBar.innerHTML = '';
    CONFIG.WEAPONS.forEach((w, idx) => {
      const unlocked = isWeaponAvailable(w);
      if (!unlocked) return; // Solo mostrar en el HUD las armas ya conseguidas (sin nombres de bloqueadas)
      const active = world.player.weaponIdx === idx;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `wpn-slot unlocked ${active ? 'active' : ''}`;
      btn.title = `${w.name} (Tecla ${idx + 1})`;
      btn.innerHTML = `<span>${w.icon}</span><small>${w.name}</small>`;
      btn.addEventListener('click', () => {
        selectWeapon(idx);
        canvas.focus();
      });
      weaponBar.appendChild(btn);
    });
  }

  function selectWeapon(idx) {
    if (!world || !running) return;
    const w = CONFIG.WEAPONS[idx];
    if (!w || !isWeaponAvailable(w)) return;
    world.player.weaponIdx = idx;
    renderWeaponBar();
    world.addPopText(world.player.x, world.player.y - 68, w.name.toUpperCase(), '#ffe135');
    GameAudio.sfx.pickup();
  }

  function cycleUnlockedWeapon(delta) {
    if (!world || !running) return;
    const unlockedIndices = CONFIG.WEAPONS
      .map((w, i) => (isWeaponAvailable(w) ? i : -1))
      .filter(i => i >= 0);
    if (unlockedIndices.length <= 1) return;
    const curPos = Math.max(0, unlockedIndices.indexOf(world.player.weaponIdx));
    const nextPos = (curPos + delta + unlockedIndices.length) % unlockedIndices.length;
    selectWeapon(unlockedIndices[nextPos]);
  }

  function spawnSkyRewardChest(x, y) {
    world.props.push({
      x,
      y,
      z: 180,
      vz: 0,
      type: 'chest',
      opened: false,
      drop: Math.random() < 0.55 ? 'potion' : 'ramen'
    });
    world.addPopText(x, y - 80, '¡COFRE DE RECOMPENSA!', '#ffe135');
  }

  function updateWorld() {
    if (!running || paused || !world) return;

    world.tick++;
    if (world.hitStop > 0) {
      world.hitStop--;
      return;
    }
    if (world.lightningTimer > 0) world.lightningTimer--;
    if (world.screenShake > 0) {
      world.screenShake *= 0.82;
      if (world.screenShake < 0.35) world.screenShake = 0;
    }
    if (world.goArrowTimer > 0) world.goArrowTimer--;
    if (world.coinFlashTimer > 0) world.coinFlashTimer--;
    if (world.coinStreakTimer > 0) {
      world.coinStreakTimer--;
      if (world.coinStreakTimer === 0) {
        world.lastCoinStreak = 0;
        world.activeCoinPop = null;
      }
    }
    if (world.comboTimer > 0) {
      world.comboTimer--;
      if (world.comboTimer === 0) world.comboCount = 0;
    }

    // Transición suave al cruzar una puerta entre pantallas (ej. Street -> Boss)
    if (world.zoneTransition) {
      const tr = world.zoneTransition;
      tr.timer++;
      if (tr.phase === 'out') {
        world.player.dir = 1;
        world.player.state = 'walk';
        world.player.x += 1.4;
        if (tr.timer >= tr.duration) {
          loadZone(world, tr.targetZoneIdx, false);
          tr.phase = 'in';
          tr.timer = 0;
        }
      } else if (tr.timer >= tr.duration) {
        world.zoneTransition = null;
      }
      return;
    }

    // Caída de Cofres de Recompensa desde el cielo
    world.props.forEach(pr => {
      if (pr.z > 0 || pr.vz !== 0) {
        pr.z += pr.vz;
        pr.vz -= CONFIG.GRAVITY * 1.1;
        if (pr.z <= 0) {
          pr.z = 0;
          pr.vz = 0;
          world.screenShake = 5;
          GameAudio.sfx.kickHeavy();
        }
      }
    });

    // Progresión de oleadas y Cofre al limpiar cada zona (estilo Lost Castle 2)
    if (world.waveIdx < world.waves.length) {
      const wv = world.waves[world.waveIdx];
      if (!wv.started && world.player.x >= wv.triggerX) {
        wv.started = true;
        world.lockCameraX = wv.lockX;
        hudStageTitle.textContent = wv.title;
        if (wv.isBoss) {
          world.lightningTimer = 14;
          world.inBossMusic = true;
          GameAudio.setBossMode(true);
          const isShogun = wv.spawns.some(s => s.type === 'kensei');
          world.addPopText(
            world.player.x + 110,
            190,
            isShogun ? '⚡ ¡SHOGUN RAIDEN-KURO!' : '¡GENERAL KIBA-ONI!',
            isShogun ? '#38bdf8' : '#ff5938'
          );
        }
        wv.spawns.forEach(s => {
          const en = Entities.createEnemy(s.type, s.x, s.y, s.smoke, world.player.x);
          world.enemies.push(en);
          if (s.smoke) {
            Combat.spawnElementalBurst(world, s.x, s.y - 40, { fxColor: '#c084fc' }, 10);
            world.addPopText(s.x, s.y - 52, '¡EMBOSCADA!', '#d8b4fe');
          }
        });
      } else if (wv.started && !wv.cleared && world.enemies.length === 0) {
        wv.cleared = true;
        world.lockCameraX = null;
        if (wv.rewardChest) {
          const maxChestX = world.portal ? (world.portal.x - 150) : (world.zone.length - 90);
          const cx = Math.min(maxChestX, Math.max(world.cameraX + 120, world.player.x + 90));
          spawnSkyRewardChest(cx, 282);
        }
        world.waveIdx++;
        if (!wv.isBoss) {
          world.goArrowTimer = 160;
          GameAudio.sfx.goBell();
        }
      }
    }

    // Desbloqueo automático de la puerta de salida al despejar todas las oleadas y enemigos de la pantalla
    if (world.portal && !world.portal.unlocked && world.waveIdx >= world.waves.length && world.enemies.length === 0) {
      world.portal.unlocked = true;
      GameAudio.sfx.goBell();
      Combat.spawnElementalBurst(world, world.portal.x, world.portal.y - 44, { fxColor: '#ffe135' }, 14);
      world.addPopText(world.portal.x - 40, world.portal.y - 96, '⛩️ ¡PUERTA ABIERTA!', '#ffe135');
    }

    if (world.lockCameraX !== null) {
      world.cameraX += (world.lockCameraX - world.cameraX) * 0.14;
    } else {
      const targetCam = Math.max(world.cameraX, world.player.x - CONFIG.CANVAS_W * 0.38);
      world.cameraX += (targetCam - world.cameraX) * 0.14;
    }
    world.cameraX = Math.max(0, Math.min(world.zone.length - CONFIG.CANVAS_W, world.cameraX));

    const solidObstacles = buildSolidObstacles(world);
    const bounds = {
      minX: world.cameraX + 26,
      maxX: world.lockCameraX !== null
        ? world.lockCameraX + CONFIG.CANVAS_W - 28
        : world.zone.length - 26,
      obstacles: solidObstacles
    };

    Entities.updatePlayer(world.player, Input.held, Input.consumeSprint, bounds, world.tick, {
      onDust(x, y) {
        world.particles.push({
          x, y, vx: -world.player.dir * 1.1, vy: -0.5, size: 4, color: '#a5b4fc', life: 14
        });
      },
      onTailReady(p) {
        world.addPopText(p.x, p.y - 68, '🦖 ¡COLETAZO LISTO!', '#b7ff5e');
      }
    });

    // Habilidad automática exclusiva de NINJA MORADA:
    // Si salta y se coloca encima de un villano, lanza automáticamente un ataque aéreo que le quita casi toda la vida!
    if (world.player.heroId === 'morado'
        && world.player.z >= 14
        && world.player.vz <= 2.5
        && world.player.stompCooldown <= 0
        && world.player.state !== 'hurt') {
      for (let eIdx = world.enemies.length - 1; eIdx >= 0; eIdx--) {
        const en = world.enemies[eIdx];
        if (en.hp <= 0 || en.state === 'bowled') continue;
        if (Math.abs(world.player.x - en.x) <= 34
            && Math.abs(world.player.y - en.y) <= 26
            && world.player.z >= (en.z || 0) + 8) {
          world.player.stompCooldown = 22;
          world.player.state = 'jumpkick';
          world.player.stateTimer = 18;
          world.player.invuln = Math.max(world.player.invuln, 24);
          world.player.vz = 5.8;

          const stompDmg = en.isBoss
            ? Math.max(10, Math.round(en.maxHp * 0.28))
            : Math.max(1, Math.round(en.maxHp * 0.85));

          world.hitStop = 5;
          world.screenShake = 8;
          GameAudio.sfx.kickHeavy();
          if (typeof Input !== 'undefined' && Input.rumble) {
            Input.rumble(140, 0.5, 0.85);
          }
          Combat.spawnElementalBurst(world, en.x, en.y - 34, world.player.profile, 18);
          world.addPopText(en.x, en.y - 74, '🔮 ¡ATAQUE SOMBRA!', '#d3a6ff');
          Combat.damageEnemy(world, en, stompDmg, world.player.x <= en.x ? 1 : -1, true);
          break;
        }
      }
    }

    // Comprobar si el jugador cruza hacia delante la puerta abierta para pasar a la siguiente pantalla
    if (world.portal) {
      const pt = world.portal;
      if (pt.unlocked) {
        if (world.player.x >= pt.x - 32 && world.player.y >= pt.passMinY && world.player.y <= pt.passMaxY) {
          const nextZone = world.level.zones[pt.targetZoneIdx];
          GameAudio.sfx.goBell();
          if (typeof Input !== 'undefined' && Input.rumble) Input.rumble(80, 0.25, 0.4);
          world.zoneTransition = {
            phase: 'out',
            timer: 0,
            duration: 18,
            targetZoneIdx: pt.targetZoneIdx,
            bannerText: nextZone ? nextZone.title : ''
          };
          return;
        }
      } else if (world.player.x >= pt.x - 62 && world.tick % 60 === 0) {
        world.addPopText(pt.x - 45, pt.y - 96, pt.labelClosed || '🔒 PUERTA CERRADA', '#ff8787');
      }
    }

    Entities.updateEnemies(world.enemies, world.player, world.cameraX, {
      obstacles: solidObstacles,
      zoneMaxX: world.zone.length - 28,
      onBowledStep(bowledEn) {
        // Estela elemental y choque de bolos contra otros enemigos!
        if (world.tick % 2 === 0) {
          world.particles.push({
            x: bowledEn.x, y: bowledEn.y - 26,
            vx: 0, vy: -0.6, size: 4, color: world.player.profile.fxColor, life: 12
          });
        }
        for (let j = world.enemies.length - 1; j >= 0; j--) {
          const other = world.enemies[j];
          if (other === bowledEn || bowledEn.bowledHitIds.has(other)) continue;
          if (Math.abs(other.x - bowledEn.x) < 34 && Math.abs(other.y - bowledEn.y) < 28) {
            bowledEn.bowledHitIds.add(other);
            GameAudio.sfx.kickHeavy();
            world.addPopText(other.x, other.y - 62, '¡PLENO!', '#ffe135');
            Combat.damageEnemy(world, other, 7, Math.sign(bowledEn.vx), true);
          }
        }
      },
      onBowledWallHit(bowledEn) {
        world.screenShake = 8;
        GameAudio.sfx.kickHeavy();
        Combat.damageEnemy(world, bowledEn, 6, -Math.sign(bowledEn.vx), true);
      },
      onBossCharge(boss) {
        const isShogun = boss.type === 'kensei';
        world.screenShake = isShogun ? 9 : 6;
        if (isShogun) world.lightningTimer = 8;
        GameAudio.sfx.explosion();
        world.addPopText(
          boss.x,
          boss.y - 86,
          isShogun ? '⚡ ¡TAJO IMPERIAL!' : '¡EMBESTIDA ONI!',
          isShogun ? '#38bdf8' : '#ff6b35'
        );
        if (Math.abs(world.player.x - boss.x) < 96 && Math.abs(world.player.y - boss.y) < 34 && world.player.z < 24) {
          Combat.hurtPlayer(world, boss.dmg + 1, boss.dir);
        }
      },
      onBossSmash(boss) {
        const isShogun = boss.type === 'kensei';
        world.screenShake = isShogun ? 11 : 9;
        world.lightningTimer = isShogun ? 12 : 8;
        GameAudio.sfx.explosion();
        if (isShogun) {
          world.addPopText(boss.x, boss.y - 86, '⚡ ¡TORMENTA SHOGUN!', '#7dd3fc');
        }
        const lanes = isShogun ? [-16, 16] : [0];
        lanes.forEach((dyOff, i) => {
          world.projectiles.push({
            fromPlayer: false,
            x: boss.x + boss.dir * (38 + i * 16),
            y: Math.max(CONFIG.WALK_TOP, Math.min(CONFIG.WALK_BOTTOM, boss.y + dyOff)),
            z: 28,
            vx: boss.dir * (isShogun ? 6.8 : 6.0),
            dmg: isShogun ? 6 : 4,
            color: isShogun ? '#38bdf8' : '#ff6b35',
            isWave: true,
            rot: 0,
            life: 90
          });
        });
      },
      onEnemyAttack(en) {
        GameAudio.sfx.whiff();
        if (world.player.z < 24) {
          Combat.hurtPlayer(world, en.dmg, en.dir);
        }
      }
    });

    // Altar de las Katanas en Nivel 2: también se reclama automáticamente al acercarse!
    for (let i = 0; i < world.props.length; i++) {
      const pr = world.props[i];
      if (pr.type === 'katana_altar' && !pr.claimed) {
        if (Math.hypot(world.player.x - pr.x, world.player.y - pr.y) < 42) {
          Combat.interactProp(world, pr, i);
        }
      }
    }

    // Compañero / Mascota activa (1.º Perro, 2.º Gato, 3.º Sushi, 4.º Koala, 5.º Maki)
    if (world.pet) {
      const pt = world.pet;
      if (pt.rollingTimer > 0) pt.rollingTimer--;

      const targetX = world.player.x - world.player.dir * 38;
      const targetY = world.player.y - 6;
      const dxPet = targetX - pt.x;
      if (Math.abs(dxPet) > 3) pt.dir = dxPet >= 0 ? 1 : -1;
      else pt.dir = world.player.dir;

      pt.x += dxPet * 0.14;
      pt.y += (targetY - pt.y) * 0.14;
      pt.cd--;

      if (pt.id === 'pet_dog' && pt.cd <= 0 && world.enemies.length > 0) {
        // 1. Perro Shinobi: muerde y empuja enemigos cercanos
        for (let eIdx = world.enemies.length - 1; eIdx >= 0; eIdx--) {
          const en = world.enemies[eIdx];
          if (Math.hypot(en.x - world.player.x, en.y - world.player.y) < 86) {
            pt.cd = 95;
            pt.x = en.x - (en.x >= world.player.x ? 18 : -18);
            world.addPopText(pt.x, pt.y - 38, '🐶 ¡MORDISCO!', '#fb923c');
            Combat.damageEnemy(world, en, 5, en.x >= world.player.x ? 1 : -1, true);
            break;
          }
        }
      } else if (pt.id === 'pet_cat') {
        // 2. Gato Shinobi: atrae magnéticamente monedas, pociones y ramen (+ da oro extra en cofres)
        world.pickups.forEach(pk => {
          const dist = Math.hypot(world.player.x - pk.x, world.player.y - pk.y);
          if (dist < 185 && dist > 6) {
            pk.x += ((world.player.x - pk.x) / dist) * 4.5;
            pk.y += ((world.player.y - pk.y) / dist) * 3.2;
          }
        });
      } else if (pt.id === 'pet_sushi' && pt.cd <= 0) {
        // 3. Sushi Saltarín: regenera poco a poco vida y energía del jugador
        pt.cd = 200;
        if (world.player.hp < world.player.maxHp) {
          world.player.hp = Math.min(world.player.maxHp, world.player.hp + 1);
          world.player.energy = Math.min(world.player.maxEnergy, world.player.energy + 8);
          Combat.spawnElementalBurst(world, world.player.x, world.player.y - 26, { fxColor: '#ff785a' }, 8);
          world.addPopText(pt.x, pt.y - 38, '🍣 +1 VIDA', '#ff9478');
        }
      } else if (pt.id === 'pet_koala' && pt.cd <= 0 && world.enemies.length > 0) {
        // 4. Koala Maestro: lanza hojas cortantes de eucalipto contra rivales cercanos
        pt.cd = 88;
        const nearest = world.enemies[0];
        const fDir = nearest.x >= pt.x ? 1 : -1;
        GameAudio.sfx.whiff();
        world.projectiles.push({
          fromPlayer: true,
          isWave: false,
          x: pt.x + fDir * 14,
          y: pt.y,
          z: 24,
          vx: fDir * 8.2,
          dmg: 6,
          color: '#4ade80',
          rot: 0,
          life: 65
        });
        world.addPopText(pt.x, pt.y - 38, '🐨 ¡HOJA!', '#86efac');
      } else if (pt.id === 'pet_maki' && pt.cd <= 0 && world.enemies.length > 0) {
        // 5. Maki Rodante: sale disparado rodando como mini-bolo contra enemigos cercanos
        for (let eIdx = world.enemies.length - 1; eIdx >= 0; eIdx--) {
          const en = world.enemies[eIdx];
          if (Math.hypot(en.x - world.player.x, en.y - world.player.y) < 130) {
            pt.cd = 100;
            pt.rollingTimer = 24;
            pt.x = en.x;
            pt.y = en.y;
            GameAudio.sfx.kickHeavy();
            world.addPopText(en.x, en.y - 46, '🍙 ¡MAKI RODANTE!', '#4ade80');
            Combat.damageEnemy(world, en, 7, en.x >= world.player.x ? 1 : -1, true);
            break;
          }
        }
      }
    }

    // Física de rebote y recogida de Botín + Marcador vivo cada vez que ganas monedas!
    for (let i = world.pickups.length - 1; i >= 0; i--) {
      const pk = world.pickups[i];
      if (pk.z > 0 || pk.vz !== 0) {
        pk.x += pk.vx || 0;
        pk.z += pk.vz || 0;
        pk.vz -= CONFIG.GRAVITY * 0.95;
        if (pk.z <= 0) {
          pk.z = 0;
          if (Math.abs(pk.vz) > 1.8) {
            pk.vz = -pk.vz * 0.45;
            pk.vx *= 0.55;
          } else {
            pk.vz = 0;
            pk.vx = 0;
          }
        }
        pk.x = Math.max(world.cameraX + 20, Math.min(world.zone.length - 24, pk.x));
        pk.y = Math.max(CONFIG.WALK_TOP, Math.min(CONFIG.WALK_BOTTOM, pk.y));
      } else {
        pk.bob = Math.sin(world.tick * 0.12 + i) * 2.5;
      }

      if (pk.z < 28 && Math.hypot(world.player.x - pk.x, world.player.y - pk.y) < 34) {
        if (pk.type === 'coin') {
          world.runGold++;
          saveData.gold = (saveData.gold || 0) + 1;
          world.totalGold = saveData.gold;
          world.score += 25;
          world.coinFlashTimer = 32;
          world.coinStreakTimer = 42;
          world.lastCoinStreak = (world.lastCoinStreak || 0) + 1;

          const labelTxt = world.lastCoinStreak === 1
            ? '🪙 +1 MONEDA'
            : `🪙 +${world.lastCoinStreak} MONEDAS`;
          if (world.activeCoinPop && world.activeCoinPop.life > 8) {
            world.activeCoinPop.text = labelTxt;
            world.activeCoinPop.x = world.player.x;
            world.activeCoinPop.y = world.player.y - 54;
            world.activeCoinPop.life = 40;
          } else {
            world.activeCoinPop = world.addPopText(world.player.x, world.player.y - 54, labelTxt, '#ffe45e');
          }

          SaveManager.save(saveData);
          syncCoinBoards(true);
          if (GameAudio.sfx.coin) GameAudio.sfx.coin();
          else GameAudio.sfx.pickup();
        } else if (pk.type === 'potion') {
          world.player.hp = Math.min(world.player.maxHp, world.player.hp + 10);
          world.player.energy = world.player.maxEnergy;
          world.score += 300;
          GameAudio.sfx.pickup();
          world.addPopText(pk.x, pk.y - 42, '🧪 ¡POCIÓN +10 VIDA!', '#ff5c8a');
        } else {
          world.player.hp = Math.min(world.player.maxHp, world.player.hp + 6);
          world.score += 250;
          GameAudio.sfx.pickup();
          world.addPopText(pk.x, pk.y - 42, '🍜 ¡RAMEN CALIENTE +6!', '#ffe135');
        }
        world.pickups.splice(i, 1);
      }
    }

    for (let i = world.waterJets.length - 1; i >= 0; i--) {
      const wj = world.waterJets[i];
      wj.x += wj.dir * 7.4;
      wj.life--;
      world.particles.push({
        x: wj.x, y: wj.y - 16 + (Math.random() - 0.5) * 8,
        vx: wj.dir * 2.4, vy: (Math.random() - 0.5) * 2,
        size: 5, color: '#74f7ff', life: 10
      });
      world.enemies.forEach(en => {
        if (Math.abs(en.x - wj.x) < 26 && Math.abs(en.y - wj.y) < 24 && en.timer === 0) {
          Combat.damageEnemy(world, en, 4, wj.dir, true);
        }
      });
      if (wj.life <= 0) world.waterJets.splice(i, 1);
    }

    for (let i = world.projectiles.length - 1; i >= 0; i--) {
      const pr = world.projectiles[i];
      pr.x += pr.vx;
      pr.rot += 0.45;
      pr.life--;
      let hit = pr.life <= 0;

      if (pr.fromPlayer) {
        for (let j = world.enemies.length - 1; j >= 0; j--) {
          const en = world.enemies[j];
          if (Math.abs(en.x - pr.x) < 26 && Math.abs(en.y - pr.y) < 24) {
            Combat.damageEnemy(world, en, pr.dmg, Math.sign(pr.vx), false);
            GameAudio.sfx.punchHit();
            hit = true;
            break;
          }
        }
      } else if (world.player.z < 22 && Math.abs(world.player.x - pr.x) < 22 && Math.abs(world.player.y - pr.y) < 20) {
        Combat.hurtPlayer(world, pr.dmg, Math.sign(pr.vx));
        hit = true;
      }

      if (hit) world.projectiles.splice(i, 1);
    }

    for (let i = world.slashArcs.length - 1; i >= 0; i--) {
      world.slashArcs[i].frame++;
      if (world.slashArcs[i].frame >= world.slashArcs[i].maxFrame) world.slashArcs.splice(i, 1);
    }
    for (let i = world.sparks.length - 1; i >= 0; i--) {
      world.sparks[i].frame++;
      if (world.sparks[i].frame >= world.sparks[i].maxFrame) world.sparks.splice(i, 1);
    }
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const pt = world.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.18;
      pt.life--;
      if (pt.life <= 0) world.particles.splice(i, 1);
    }
    for (let i = world.popTexts.length - 1; i >= 0; i--) {
      world.popTexts[i].y -= 0.7;
      world.popTexts[i].life--;
      if (world.popTexts[i].life <= 0) world.popTexts.splice(i, 1);
    }
    if (world.activeTargetHUD) {
      world.activeTargetHUD.timer--;
      if (world.activeTargetHUD.timer <= 0) world.activeTargetHUD = null;
    }
  }

  function loop() {
    Input.pollGamepad();
    updateWorld();
    if (running && world) {
      Renderer.renderWorld(ctx, world);
    }
    requestAnimationFrame(loop);
  }

  function handleLevelVictory() {
    running = false;
    GameAudio.stopMusic();
    GameAudio.sfx.victory();

    const elapsed = Math.max(1, Math.round((Date.now() - world.startTime) / 1000));
    const mins = Math.floor(elapsed / 60);
    const secs = String(elapsed % 60).padStart(2, '0');

    const prevBest = saveData.bestScores[world.level.id] || 0;
    const isNewRecord = world.score > prevBest;
    if (isNewRecord) saveData.bestScores[world.level.id] = world.score;

    let unlockedBannerText = '';
    if (world.level.id === 1 && !saveData.level1Beaten) {
      saveData.level1Beaten = true;
      saveData.unlockedLevel = Math.max(saveData.unlockedLevel, 2);
      unlockedBannerText = '<div class="unlock-banner">🎉 ¡NIVEL 2 DESBLOQUEADO! (Adéntrate en el Nivel 2 para conseguir las Katanas)</div>';
    } else if (world.level.id >= 2 && saveData.unlockedLevel < world.level.id + 1) {
      saveData.unlockedLevel = world.level.id + 1;
    }

    SaveManager.save(saveData);
    refreshAllMenuPanels();
    syncCoinBoards(false);

    const headingEl = document.getElementById('completeHeading');
    const subEl = document.getElementById('completeSub');
    const nextBtn = document.getElementById('btnNextLevelComplete');
    if (headingEl) headingEl.textContent = `🏆 ¡NIVEL ${world.level.id} SUPERADO!`;
    if (subEl) {
      subEl.textContent = world.level.id === 1
        ? 'Has derrotado al General Kiba-Oni. ¡Adéntrate ahora en el Nivel 2 para reclamar las Katanas Sagradas!'
        : 'Has vencido al Maestro Raiden-Kuro y dominado el filo de las Katanas Sagradas.';
    }
    if (nextBtn) {
      nextBtn.style.display = world.level.id < LEVELS.length ? 'block' : 'none';
    }

    document.getElementById('completeStats').innerHTML =
      `${unlockedBannerText}` +
      `SHINOBI: ${world.player.profile.name}<br>` +
      `PUNTUACIÓN: ${world.score} PTS ${isNewRecord ? '🏆' : ''}<br>` +
      `MONEDAS GANADAS: 🪙 +${world.runGold} (Total: ${saveData.gold || 0})<br>` +
      `TIEMPO: ${mins}:${secs}`;

    modalComplete.classList.add('active');
  }

  function handleGameOver() {
    running = false;
    GameAudio.stopMusic();
    SaveManager.save(saveData);
    syncCoinBoards(false);
    document.getElementById('gameOverStats').innerHTML =
      `PUNTUACIÓN: ${world.score} PTS<br>MONEDAS GUARDADAS: 🪙 ${saveData.gold || 0}`;
    modalGameOver.classList.add('active');
  }

  function closeAllModals() {
    [modalInstructions, modalSettings, modalPause, modalComplete, modalGameOver].forEach(m => {
      m.classList.remove('active');
    });
  }

  let activeShopCategory = 'all';
  let activeArmorySub = 'skills';
  let inspectedHeroId = saveData.selectedHero || 'azul';

  function openMenuPanel(panelName = 'title') {
    screenMenu.classList.remove('dojo-open', 'armory-open', 'shop-open');
    if (panelName === 'dojo') screenMenu.classList.add('dojo-open');
    else if (panelName === 'armory') screenMenu.classList.add('armory-open');
    else if (panelName === 'shop') screenMenu.classList.add('shop-open');

    document.querySelectorAll('.room-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.openPanel === panelName);
    });
    refreshAllMenuPanels();
  }

  function exitToMenu() {
    running = false;
    paused = false;
    SaveManager.save(saveData);
    closeAllModals();
    screenGame.classList.remove('active');
    screenMenu.classList.add('active');
    if (!saveData.muted) {
      GameAudio.startTitleMusic();
    } else {
      GameAudio.stopMusic();
    }
    refreshAllMenuPanels();
  }

  function renderLevelSelector() {
    const grid = document.getElementById('levelSelectGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const selIdx = Math.max(0, Math.min(LEVELS.length - 1, saveData.selectedLevelIdx || 0));

    LEVELS.forEach((lv, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `level-card ${idx === selIdx ? 'selected' : ''}`;
      const best = saveData.bestScores[lv.id];
      card.innerHTML =
        `<div class="level-card-head">` +
          `<span class="level-card-title">NIVEL ${lv.id} · ${lv.name.toUpperCase()}</span>` +
          `<span class="level-card-badge">${lv.badge || ''}</span>` +
        `</div>` +
        `<span class="level-card-desc">${lv.shortDesc || ''}${best ? ` · 🏆 Récord: ${best} PTS` : ''}</span>`;
      card.addEventListener('click', () => {
        ensureTitleAmbience();
        saveData.selectedLevelIdx = idx;
        SaveManager.save(saveData);
        GameAudio.sfx.pickup();
        refreshAllMenuPanels();
      });
      grid.appendChild(card);
    });

    const curLv = LEVELS[selIdx] || LEVELS[0];
    const playBtn = document.getElementById('btnPlayLevel1');
    if (playBtn) {
      playBtn.textContent = `⚔️ JUGAR NIVEL ${curLv.id} · ${curLv.name.toUpperCase()}`;
    }
  }

  function renderArmoryPanel() {
    const armoryFeedback = document.getElementById('armoryFeedbackMsg');
    const setArmoryInfo = (txt) => {
      if (armoryFeedback) armoryFeedback.textContent = txt;
    };

    const createNamelessLockCard = () => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'loadout-card locked';
      card.disabled = true;
      card.innerHTML = '<span class="loadout-icon">🔒</span>';
      card.addEventListener('mouseenter', () => setArmoryInfo('🔒'));
      return card;
    };

    const activeSub = activeArmorySub;
    if (armoryFeedback && !armoryFeedback.dataset.hasCustom) {
      if (activeSub === 'skills') {
        setArmoryInfo('🔒');
      } else if (activeSub === 'weapons') {
        const curWp = CONFIG.WEAPONS[getStartingWeaponIndex()];
        setArmoryInfo(`${curWp.icon} ${curWp.name}: ${curWp.desc}`);
      } else {
        const curPet = CONFIG.SHOP_ITEMS.find(it => it.id === saveData.equippedPetId && isItemOwned(it.id));
        setArmoryInfo(curPet ? `${curPet.icon} ${curPet.name}: ${curPet.desc}` : '🔒');
      }
    }

    // 1. Habilidades: aún no hay ninguna creada -> todas con candado (🔒) y sin nombre
    const skillsGrid = document.getElementById('armorySkillsGrid');
    if (skillsGrid) {
      skillsGrid.innerHTML = '';
      const totalSkillSlots = Math.max(CONFIG.LOCKED_SKILL_SLOTS || 4, CONFIG.SPECIAL_SKILLS.length);
      for (let i = 0; i < totalSkillSlots; i++) {
        const sk = CONFIG.SPECIAL_SKILLS[i];
        const unlocked = sk ? isSkillAvailable(sk) : false;
        if (!sk || !unlocked) {
          skillsGrid.appendChild(createNamelessLockCard());
          continue;
        }
        const equipped = saveData.equippedSkillId === sk.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `loadout-card ${equipped ? 'selected' : ''}`;
        card.innerHTML =
          `<span class="loadout-icon">${sk.icon}</span>` +
          `<span class="loadout-name">${sk.name}</span>` +
          `<span class="loadout-meta">${equipped ? '✓ EQUIPADA' : `⚡ ${sk.energyCost} Energía`}</span>`;
        const showSkInfo = () => {
          if (armoryFeedback) armoryFeedback.dataset.hasCustom = '1';
          setArmoryInfo(`${sk.icon} ${sk.name}: ${sk.desc}`);
        };
        card.addEventListener('mouseenter', showSkInfo);
        card.addEventListener('focus', showSkInfo);
        card.addEventListener('click', () => {
          saveData.equippedSkillId = sk.id;
          SaveManager.save(saveData);
          GameAudio.sfx.pickup();
          showSkInfo();
          renderArmoryPanel();
        });
        skillsGrid.appendChild(card);
      }
    }

    // 2. Armas: solo se muestran con nombre las desbloqueadas; el resto solo lleva candado (🔒) sin nombre
    const wpnsGrid = document.getElementById('armoryWeaponsGrid');
    if (wpnsGrid) {
      wpnsGrid.innerHTML = '';
      const totalWeaponSlots = Math.max(CONFIG.LOCKED_WEAPON_SLOTS || 4, CONFIG.WEAPONS.length);
      for (let i = 0; i < totalWeaponSlots; i++) {
        const wp = CONFIG.WEAPONS[i];
        const unlocked = wp ? isWeaponAvailable(wp) : false;
        if (!wp || !unlocked) {
          wpnsGrid.appendChild(createNamelessLockCard());
          continue;
        }
        const equipped = saveData.equippedWeaponId === wp.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `loadout-card ${equipped ? 'selected' : ''}`;
        card.innerHTML =
          `<span class="loadout-icon">${wp.icon}</span>` +
          `<span class="loadout-name">${wp.name}</span>` +
          `<span class="loadout-meta">${equipped ? '✓ EQUIPADA' : `Daño x${wp.dmgMult}`}</span>`;
        const showWpInfo = () => {
          if (armoryFeedback) armoryFeedback.dataset.hasCustom = '1';
          setArmoryInfo(`${wp.icon} ${wp.name}: ${wp.desc}`);
        };
        card.addEventListener('mouseenter', showWpInfo);
        card.addEventListener('focus', showWpInfo);
        card.addEventListener('click', () => {
          saveData.equippedWeaponId = wp.id;
          SaveManager.save(saveData);
          GameAudio.sfx.pickup();
          showWpInfo();
          renderArmoryPanel();
          refreshMenuArsenal();
        });
        wpnsGrid.appendChild(card);
      }
    }

    // 3. Compañeros: mascotas compradas visibles; huecos aún no obtenidos solo con candado (🔒) sin nombre
    const gearGrid = document.getElementById('armoryGearGrid');
    if (gearGrid) {
      gearGrid.innerHTML = '';
      const petItems = CONFIG.SHOP_ITEMS.filter(it => it.category === 'pet');
      petItems.forEach(it => {
        const owned = isItemOwned(it.id);
        if (!owned) {
          gearGrid.appendChild(createNamelessLockCard());
          return;
        }
        const equipped = saveData.equippedPetId === it.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `loadout-card ${equipped ? 'selected' : ''}`;
        const iconMarkup = it.spriteKey
          ? `<canvas class="pet-preview-cv" width="48" height="48" data-pet-sprite="${it.spriteKey}"></canvas>`
          : `<span class="loadout-icon">${it.icon}</span>`;
        card.innerHTML =
          `${iconMarkup}` +
          `<span class="loadout-name">${it.name}</span>` +
          `<span class="loadout-meta">${equipped ? '✓ MASCOTA ACTIVA' : 'Clic para acompañar'}</span>`;
        const showGearInfo = () => {
          if (armoryFeedback) armoryFeedback.dataset.hasCustom = '1';
          setArmoryInfo(`${it.icon} ${it.name}: ${it.desc}`);
        };
        card.addEventListener('mouseenter', showGearInfo);
        card.addEventListener('focus', showGearInfo);
        card.addEventListener('click', () => {
          saveData.equippedPetId = saveData.equippedPetId === it.id ? null : it.id;
          SaveManager.save(saveData);
          GameAudio.sfx.pickup();
          showGearInfo();
          renderArmoryPanel();
        });
        gearGrid.appendChild(card);
      });
    }
  }

  function renderShopPanel() {
    const grid = document.getElementById('shopItemsGrid');
    const feedback = document.getElementById('shopFeedbackMsg');
    if (!grid) return;
    grid.innerHTML = '';

    const items = CONFIG.SHOP_ITEMS.filter(it => activeShopCategory === 'all' || it.category === activeShopCategory);
    items.forEach(it => {
      const owned = isItemOwned(it.id);
      const canAfford = (saveData.gold || 0) >= it.price;
      const card = document.createElement('div');
      card.className = `shop-card ${owned ? 'owned' : ''}`;

      let btnLabel = `🪙 COMPRAR · ${it.price} MONEDAS`;
      let btnClass = `shop-buy-btn ${canAfford ? '' : 'cant-afford'}`;
      if (owned) {
        btnLabel = '✓ EN PROPIEDAD';
        btnClass = 'shop-buy-btn owned-btn';
      }

      const shopVisual = it.spriteKey
        ? `<canvas class="pet-preview-cv" width="48" height="48" data-pet-sprite="${it.spriteKey}"></canvas>`
        : it.heroPreviewId
        ? `<canvas class="pet-preview-cv shop-hero-cv" width="48" height="48" data-hero-preview="${it.heroPreviewId}"></canvas>`
        : it.icon;

      card.innerHTML =
        `<div>` +
          `<div class="shop-card-top">` +
            `<div class="shop-icon">${shopVisual}</div>` +
            `<div>` +
              `<div class="shop-item-title">${it.name}</div>` +
            `</div>` +
          `</div>` +
          `<p class="shop-item-desc" style="margin-top:8px">${it.desc}</p>` +
        `</div>` +
        `<button type="button" class="${btnClass}" ${owned ? 'disabled' : ''}>${btnLabel}</button>`;

      const showShopInfo = () => {
        if (feedback) {
          feedback.textContent = `${it.icon} ${it.name}: ${it.desc}`;
        }
      };
      card.addEventListener('mouseenter', showShopInfo);
      card.addEventListener('focusin', showShopInfo);

      const buyBtn = card.querySelector('button');
      if (!owned && buyBtn) {
        buyBtn.addEventListener('click', () => {
          ensureTitleAmbience();
          const curGold = saveData.gold || 0;
          if (curGold < it.price) {
            GameAudio.sfx.hurt();
            if (feedback) {
              feedback.textContent = `❌ Te faltan ${it.price - curGold} monedas para «${it.name}». ¡Abre cofres en los niveles!`;
            }
            return;
          }

          saveData.gold = curGold - it.price;
          saveData.ownedItems.push(it.id);
          if (it.category === 'pet') saveData.equippedPetId = it.id;
          if (it.category === 'hero' && it.heroPreviewId) {
            saveData.selectedHero = it.heroPreviewId;
            inspectedHeroId = it.heroPreviewId;
          }

          SaveManager.save(saveData);
          GameAudio.sfx.victory();
          if (feedback) {
            feedback.textContent = it.category === 'hero'
              ? `🎉 ¡Has desbloqueado a «${it.name}»! Ya está seleccionado en Shinobis.`
              : `🎉 ¡Has adquirido «${it.name}»! Puedes elegirlo en Compañeros.`;
          }
          refreshAllMenuPanels();
          syncCoinBoards(true);
        });
      }

      grid.appendChild(card);
    });
  }

  function refreshMenuArsenal() {
    const strip = document.getElementById('menuArsenalStrip');
    if (!strip) return;
    strip.innerHTML = '';
    CONFIG.WEAPONS.forEach(w => {
      if (!isWeaponAvailable(w)) return;
      const pill = document.createElement('div');
      pill.className = 'arsenal-pill unlocked';
      pill.innerHTML = `<span>${w.icon}</span> <strong>${w.name}</strong>`;
      strip.appendChild(pill);
    });

    const selLv = LEVELS[saveData.selectedLevelIdx || 0] || LEVELS[0];
    const rec = saveData.bestScores[selLv.id];
    const wpn = CONFIG.WEAPONS[getStartingWeaponIndex()];
    document.getElementById('bestScoreLabel').textContent =
      `Equipado: ${wpn.icon} ${wpn.name}` +
      (rec ? ` · 🏆 Récord Nv.${selLv.id}: ${rec} PTS` : '');
  }

  function renderHeroInspectionUI() {
    const h = CONFIG.HEROES[inspectedHeroId] || CONFIG.HEROES.azul;
    const unlocked = isHeroUnlocked(h.id);
    const isAlreadySelected = unlocked && saveData.selectedHero === h.id;

    document.querySelectorAll('.hero-card').forEach(c => {
      const cId = c.dataset.select;
      c.classList.toggle('selected', cId === saveData.selectedHero);
      c.classList.toggle('inspecting', cId === h.id);
      c.classList.toggle('locked-hero', !isHeroUnlocked(cId));
    });

    const nameEl = document.getElementById('heroInfoName');
    const badgeEl = document.getElementById('heroInfoBadge');
    const descEl = document.getElementById('heroInfoDesc');
    const confirmBtn = document.getElementById('btnConfirmHero');

    if (nameEl) {
      nameEl.textContent = unlocked ? h.name : `🔒 ${h.name}`;
      nameEl.style.color = h.colorLight;
    }
    if (badgeEl) {
      badgeEl.textContent = h.abilityBadge || '';
      badgeEl.classList.toggle('has-special', !!h.hasSpecialAbility);
    }
    if (descEl) {
      descEl.textContent = h.abilityDesc || '';
    }
    if (confirmBtn) {
      if (!unlocked) {
        confirmBtn.disabled = false;
        confirmBtn.textContent = `🪙 TIENDA · ${h.unlockPrice} MONEDAS`;
      } else {
        confirmBtn.disabled = isAlreadySelected;
        confirmBtn.textContent = isAlreadySelected
          ? `✓ ${h.shortName} SELECCIONADO`
          : `✓ SELECCIONAR A ${h.shortName}`;
      }
    }
  }

  function refreshAllMenuPanels() {
    syncCoinBoards(false);
    renderHeroInspectionUI();
    renderLevelSelector();
    refreshMenuArsenal();
    renderArmoryPanel();
    renderShopPanel();
  }

  function syncSettingsUI() {
    crtOverlay.classList.toggle('active', saveData.crtEnabled);
    document.getElementById('btnToggleCrt').textContent = `Filtro CRT 16-Bit: ${saveData.crtEnabled ? 'ON' : 'OFF'}`;
    document.getElementById('btnCrtHud').textContent = `📺 CRT: ${saveData.crtEnabled ? 'ON' : 'OFF'}`;

    const m = GameAudio.isMuted();
    document.getElementById('btnMuteMenu').textContent = m ? '🔇 Sonido: OFF' : '🔊 Sonido: ON';
    document.getElementById('btnToggleMuteModal').textContent = m ? '🔇 Sonido: OFF' : '🔊 Sonido: ON';
    document.getElementById('btnSoundHud').textContent = m ? '🔇' : '🔊';
    document.getElementById('volumeSlider').value = saveData.volume;
  }

  const ensureTitleAmbience = () => {
    if (!running && screenMenu.classList.contains('active') && !saveData.muted) {
      GameAudio.startTitleMusic();
    }
  };

  document.getElementById('btnOpenDojo').addEventListener('click', () => {
    ensureTitleAmbience();
    GameAudio.sfx.goBell();
    openMenuPanel('dojo');
  });

  document.getElementById('btnOpenArmory').addEventListener('click', () => {
    ensureTitleAmbience();
    GameAudio.sfx.goBell();
    openMenuPanel('armory');
  });

  document.getElementById('btnOpenShop').addEventListener('click', () => {
    ensureTitleAmbience();
    GameAudio.sfx.goBell();
    openMenuPanel('shop');
  });

  document.getElementById('btnBackToTitle').addEventListener('click', () => {
    ensureTitleAmbience();
    GameAudio.sfx.whiff();
    openMenuPanel('title');
  });

  document.querySelectorAll('[data-open-panel]').forEach(btn => {
    btn.addEventListener('click', () => {
      ensureTitleAmbience();
      GameAudio.sfx.pickup();
      openMenuPanel(btn.dataset.openPanel);
    });
  });

  document.querySelectorAll('.shop-cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      ensureTitleAmbience();
      activeShopCategory = btn.dataset.shopCat || 'all';
      document.querySelectorAll('.shop-cat-btn').forEach(b => b.classList.toggle('active', b === btn));
      GameAudio.sfx.pickup();
      renderShopPanel();
    });
  });

  // Pestañas internas (Shinobi/Misión y Habilidades/Armas/Compañeros): una sola sección visible a la vez
  document.querySelectorAll('.sub-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const group = tab.dataset.subGroup;
      const target = tab.dataset.subTarget;
      document.querySelectorAll('.sub-tab').forEach(t => {
        if (t.dataset.subGroup === group) t.classList.toggle('active', t === tab);
      });
      document.querySelectorAll('[data-sub-id]').forEach(sec => {
        if (sec.dataset.subGroup === group) sec.classList.toggle('sub-hidden', sec.dataset.subId !== target);
      });
      if (group === 'armory') {
        activeArmorySub = target || 'skills';
        const armoryFeedback = document.getElementById('armoryFeedbackMsg');
        if (armoryFeedback) {
          delete armoryFeedback.dataset.hasCustom;
          if (target === 'skills') {
            armoryFeedback.textContent = '🔒';
          } else if (target === 'weapons') {
            const wp = CONFIG.WEAPONS[getStartingWeaponIndex()];
            armoryFeedback.textContent = `${wp.icon} ${wp.name}: ${wp.desc}`;
          } else if (target === 'gear') {
            const pet = CONFIG.SHOP_ITEMS.find(it => it.id === saveData.equippedPetId && isItemOwned(it.id));
            armoryFeedback.textContent = pet ? `${pet.icon} ${pet.name}: ${pet.desc}` : '🔒';
          }
        }
      }
      GameAudio.sfx.pickup();
    });
  });

  document.getElementById('btnQuickPlay').addEventListener('click', () => startLevel(saveData.selectedLevelIdx || 0));

  function inspectHeroById(heroId) {
    if (!CONFIG.HEROES[heroId]) return;
    ensureTitleAmbience();
    inspectedHeroId = heroId;
    renderHeroInspectionUI();
    GameAudio.sfx.pickup();
  }

  function confirmInspectedHero() {
    if (!CONFIG.HEROES[inspectedHeroId]) return;
    ensureTitleAmbience();
    if (!isHeroUnlocked(inspectedHeroId)) {
      GameAudio.sfx.pickup();
      openMenuPanel('shop');
      return;
    }
    saveData.selectedHero = inspectedHeroId;
    SaveManager.save(saveData);
    renderHeroInspectionUI();
    refreshMenuArsenal();
    GameAudio.sfx.goBell();
  }

  document.querySelectorAll('.hero-card').forEach(card => {
    card.addEventListener('click', () => {
      inspectHeroById(card.dataset.select);
    });
  });

  document.getElementById('btnConfirmHero').addEventListener('click', () => {
    confirmInspectedHero();
  });

  document.getElementById('btnPlayLevel1').addEventListener('click', () => startLevel(saveData.selectedLevelIdx || 0));
  document.getElementById('btnNextLevelComplete').addEventListener('click', () => {
    const nextIdx = world ? Math.min(LEVELS.length - 1, world.levelIdx + 1) : 1;
    startLevel(nextIdx);
  });
  document.getElementById('btnInstructions').addEventListener('click', () => {
    ensureTitleAmbience();
    modalInstructions.classList.add('active');
  });
  document.getElementById('btnCloseInstructions').addEventListener('click', () => modalInstructions.classList.remove('active'));

  document.getElementById('btnSettings').addEventListener('click', () => {
    ensureTitleAmbience();
    modalSettings.classList.add('active');
  });
  document.getElementById('btnCloseSettings').addEventListener('click', () => modalSettings.classList.remove('active'));

  document.getElementById('volumeSlider').addEventListener('input', e => {
    saveData.volume = Number(e.target.value);
    GameAudio.setVolume(saveData.volume);
    SaveManager.save(saveData);
  });

  const toggleSoundAll = () => {
    saveData.muted = GameAudio.toggleMute();
    if (!saveData.muted) {
      if (running && !paused && world) {
        GameAudio.startMusic(!!world.inBossMusic);
      } else if (screenMenu.classList.contains('active')) {
        GameAudio.startTitleMusic();
      }
    }
    SaveManager.save(saveData);
    syncSettingsUI();
  };
  document.getElementById('btnMuteMenu').addEventListener('click', toggleSoundAll);
  document.getElementById('btnToggleMuteModal').addEventListener('click', toggleSoundAll);
  document.getElementById('btnSoundHud').addEventListener('click', () => { toggleSoundAll(); canvas.focus(); });

  const toggleCrtAll = () => {
    saveData.crtEnabled = !saveData.crtEnabled;
    saveData.crtUserSet = true;
    SaveManager.save(saveData);
    syncSettingsUI();
  };
  document.getElementById('btnToggleCrt').addEventListener('click', toggleCrtAll);
  document.getElementById('btnCrtHud').addEventListener('click', () => { toggleCrtAll(); canvas.focus(); });

  const togglePause = () => {
    if (!running) return;
    paused = !paused;
    modalPause.classList.toggle('active', paused);
    if (!paused) canvas.focus();
  };
  document.getElementById('btnPauseHud').addEventListener('click', togglePause);
  document.getElementById('btnResume').addEventListener('click', togglePause);
  document.getElementById('btnRestartPause').addEventListener('click', () => startLevel(world ? world.levelIdx : 0));
  document.getElementById('btnExitPause').addEventListener('click', exitToMenu);
  document.getElementById('btnExitHud').addEventListener('click', exitToMenu);

  document.getElementById('btnReplayComplete').addEventListener('click', () => startLevel(world ? world.levelIdx : 0));
  document.getElementById('btnMenuComplete').addEventListener('click', exitToMenu);
  document.getElementById('btnRetryGameOver').addEventListener('click', () => startLevel(world ? world.levelIdx : 0));
  document.getElementById('btnMenuGameOver').addEventListener('click', exitToMenu);

  const heroOrder = ['azul', 'negro', 'rosa', 'morado', 'kata', 'dino', ...(isHeroUnlocked('elfo') ? ['elfo'] : [])];

  function updateInputBadge(mode, padConn) {
    const badge = document.getElementById('inputDeviceBadge');
    if (!badge) return;
    if (mode === 'gamepad') {
      badge.textContent = '🎮 Mando Xbox Activo';
    } else if (mode === 'touch') {
      badge.textContent = padConn ? '📱 Táctil (🎮 Mando listo)' : '📱 Controles Táctiles';
    } else {
      badge.textContent = padConn ? '⌨️ Teclado (🎮 Mando listo)' : '⌨️ Teclado PC';
    }
  }

  function selectHeroById(heroId) {
    if (!CONFIG.HEROES[heroId]) return;
    ensureTitleAmbience();
    saveData.selectedHero = heroId;
    SaveManager.save(saveData);
    document.querySelectorAll('.hero-card').forEach(c => {
      c.classList.toggle('selected', c.dataset.select === heroId);
    });
    refreshMenuArsenal();
    GameAudio.sfx.pickup();
  }

  Input.bindActions({
    onPunch: () => running && !paused && world && Combat.triggerPunch(world),
    onKick: () => running && !paused && world && Combat.triggerKick(world),
    onJump: () => running && !paused && world && Combat.triggerJump(world),
    onThrow: () => running && !paused && world && Combat.triggerBowlingThrow(world),
    onSpecial: () => running && !paused && world && Combat.triggerSpecialSkill(world, saveData.equippedSkillId),
    onSelectWeapon: idx => selectWeapon(idx),
    onCycleWeapon: delta => cycleUnlockedWeapon(delta),
    onPauseToggle: togglePause,
    onInputModeChange: (mode, padConn) => updateInputBadge(mode, padConn),

    onMenuHorizontal: dir => {
      if (!running && screenMenu.classList.contains('active') && screenMenu.classList.contains('dojo-open')
          && !modalInstructions.classList.contains('active') && !modalSettings.classList.contains('active')) {
        const idx = Math.max(0, heroOrder.indexOf(inspectedHeroId));
        const nextIdx = (idx + dir + heroOrder.length) % heroOrder.length;
        inspectHeroById(heroOrder[nextIdx]);
        return true;
      }
      return false;
    },
    onGamepadConfirm: () => {
      if (modalInstructions.classList.contains('active')) {
        modalInstructions.classList.remove('active');
        return true;
      }
      if (modalSettings.classList.contains('active')) {
        modalSettings.classList.remove('active');
        return true;
      }
      if (modalComplete.classList.contains('active')) {
        const nextIdx = world && world.level.id < LEVELS.length ? world.levelIdx + 1 : (world ? world.levelIdx : 0);
        startLevel(nextIdx);
        return true;
      }
      if (modalGameOver.classList.contains('active')) {
        startLevel(world ? world.levelIdx : 0);
        return true;
      }
      if (paused && modalPause.classList.contains('active')) {
        togglePause();
        return true;
      }
      if (!running && screenMenu.classList.contains('active')) {
        const anyOpen = screenMenu.classList.contains('dojo-open')
          || screenMenu.classList.contains('armory-open')
          || screenMenu.classList.contains('shop-open');
        if (!anyOpen) {
          ensureTitleAmbience();
          GameAudio.sfx.goBell();
          openMenuPanel('dojo');
        } else if (screenMenu.classList.contains('dojo-open')) {
          if (inspectedHeroId !== saveData.selectedHero) {
            confirmInspectedHero();
          } else {
            startLevel(saveData.selectedLevelIdx || 0);
          }
        }
        return true;
      }
      return false;
    },
    onGamepadBack: () => {
      if (modalInstructions.classList.contains('active')) {
        modalInstructions.classList.remove('active');
        return true;
      }
      if (modalSettings.classList.contains('active')) {
        modalSettings.classList.remove('active');
        return true;
      }
      if (modalComplete.classList.contains('active') || modalGameOver.classList.contains('active') || (paused && modalPause.classList.contains('active'))) {
        exitToMenu();
        return true;
      }
      if (!running && screenMenu.classList.contains('active')
          && (screenMenu.classList.contains('dojo-open') || screenMenu.classList.contains('armory-open') || screenMenu.classList.contains('shop-open'))) {
        GameAudio.sfx.whiff();
        openMenuPanel('title');
        return true;
      }
      return false;
    },
    onGamepadStart: () => {
      if (!running && screenMenu.classList.contains('active')) {
        startLevel(saveData.selectedLevelIdx || 0);
        return true;
      }
      return false;
    },
    onGamepadView: () => {
      if (!running && screenMenu.classList.contains('active')) {
        ensureTitleAmbience();
        modalInstructions.classList.toggle('active');
        return true;
      }
      return false;
    }
  });
  Input.initDOM();
  updateInputBadge(Input.getMode(), Input.isGamepadConnected());

  syncSettingsUI();
  refreshAllMenuPanels();
  Assets.init(() => {});
  requestAnimationFrame(renderMenuPreviews);
  requestAnimationFrame(loop);
})();
