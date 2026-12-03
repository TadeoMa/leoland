/* =========================================================================
   OPERACIÓN POLO NORTE — Juego Exclusivo del Calendario de Adviento LeoLand
   Se desbloquea en el Día 1 y se elimina automáticamente el 1 de febrero.
========================================================================= */
(function () {
  'use strict';

  const SAVE_KEY = 'leoland_xmas_game_save';

  const gateScreen = document.getElementById('gate-screen');
  const gateIcon = document.getElementById('gate-icon');
  const gateTitle = document.getElementById('gate-title');
  const gateMsg = document.getElementById('gate-msg');
  const appEl = document.getElementById('app');

  // 1. Verificar fecha de caducidad (1 de febrero) y desbloqueo en el calendario
  if (!window.LeoAdvent || !LeoAdvent.isSeasonActive()) {
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
    gateScreen.hidden = false;
    gateIcon.textContent = '⛄';
    gateTitle.textContent = '¡Hasta la próxima Navidad!';
    gateMsg.textContent = 'Operación Polo Norte era el juego especial de Navidad de LeoLand y se eliminó automáticamente el 1 de febrero.';
    return;
  }

  if (!LeoAdvent.hasReward('xmas_game')) {
    gateScreen.hidden = false;
    gateIcon.textContent = '🎁';
    gateTitle.textContent = '¡Juego Secreto del Día 1!';
    gateMsg.textContent = 'Abre primero la puerta del Día 1 en el Calendario de Adviento de LeoLand para desbloquear Operación Polo Norte.';
    return;
  }

  appEl.hidden = false;

  const hasFinale = LeoAdvent.hasReward('xmas_game_finale');

  // Niveles del juego
  const LEVELS = [
    {
      id: 1,
      name: '1. Base Lunar Nevada',
      targetGifts: 8,
      scrollSpeed: 2.3,
      enemyRate: 115,
      skyTop: '#070d29',
      skyBot: '#153462',
      boss: false
    },
    {
      id: 2,
      name: '2. Cañón de Caramelo',
      targetGifts: 12,
      scrollSpeed: 2.8,
      enemyRate: 90,
      skyTop: '#1b092e',
      skyBot: '#4a154b',
      boss: false
    },
    {
      id: 3,
      name: '3. Ventisca Ártica',
      targetGifts: 16,
      scrollSpeed: 3.3,
      enemyRate: 72,
      skyTop: '#041b2d',
      skyBot: '#0f4c75',
      boss: false
    }
  ];

  if (hasFinale) {
    LEVELS.push({
      id: 4,
      name: '🌟 4. Fortaleza del Rey Escarcha',
      targetGifts: 10,
      scrollSpeed: 3.1,
      enemyRate: 78,
      skyTop: '#160736',
      skyBot: '#0b4f6c',
      boss: true
    });
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { unlockedLevel: 1, bestScore: 0, sleigh: 'classic', muted: false };
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, parsed.unlockedLevel || 1),
        bestScore: parsed.bestScore || 0,
        sleigh: (parsed.sleigh === 'golden' && hasFinale) ? 'golden' : 'classic',
        muted: Boolean(parsed.muted)
      };
    } catch (_) {
      return { unlockedLevel: 1, bestScore: 0, sleigh: 'classic', muted: false };
    }
  }

  function writeSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch (_) {}
  }

  const saveData = loadSave();

  // Audio chiptune sencillo
  let audioCtx = null;
  function sfx(kind) {
    if (saveData.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      const t = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.connect(g);
      g.connect(audioCtx.destination);

      if (kind === 'laser') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(760, t);
        osc.frequency.exponentialRampToValueAtTime(240, t + 0.09);
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.start(t); osc.stop(t + 0.1);
      } else if (kind === 'drop') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(500, t);
        osc.frequency.linearRampToValueAtTime(280, t + 0.12);
        g.gain.setValueAtTime(0.07, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        osc.start(t); osc.stop(t + 0.13);
      } else if (kind === 'chimney') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(659.25, t);
        osc.frequency.setValueAtTime(987.77, t + 0.07);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.start(t); osc.stop(t + 0.23);
      } else if (kind === 'boom') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, t);
        osc.frequency.exponentialRampToValueAtTime(55, t + 0.16);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
        osc.start(t); osc.stop(t + 0.18);
      } else if (kind === 'win') {
        [523, 659, 784, 1046].forEach(function (f, i) {
          const o = audioCtx.createOscillator();
          const gn = audioCtx.createGain();
          o.type = 'square';
          o.frequency.setValueAtTime(f, t + i * 0.09);
          gn.gain.setValueAtTime(0.07, t + i * 0.09);
          gn.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.18);
          o.connect(gn); gn.connect(audioCtx.destination);
          o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.19);
        });
      }
    } catch (_) {}
  }

  // Referencias UI
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const menuOverlay = document.getElementById('menu-overlay');
  const resultOverlay = document.getElementById('result-overlay');
  const levelsRow = document.getElementById('levels-row');
  const bestScoreLine = document.getElementById('best-score-line');
  const btnSound = document.getElementById('btn-sound');
  const btnGolden = document.getElementById('btn-golden-sleigh');
  const sleighBtns = document.querySelectorAll('.sleigh-btn');
  const resultIcon = document.getElementById('result-icon');
  const resultTitle = document.getElementById('result-title');
  const resultDesc = document.getElementById('result-desc');
  const btnNext = document.getElementById('btn-next');
  const btnRetry = document.getElementById('btn-retry');
  const btnMenu = document.getElementById('btn-menu');

  btnSound.textContent = saveData.muted ? '🔇' : '🔊';
  btnSound.addEventListener('click', function () {
    saveData.muted = !saveData.muted;
    btnSound.textContent = saveData.muted ? '🔇' : '🔊';
    writeSave();
  });

  if (hasFinale) {
    btnGolden.hidden = false;
  }

  sleighBtns.forEach(function (b) {
    if (b.dataset.sleigh === saveData.sleigh) b.classList.add('active');
    else b.classList.remove('active');
    b.addEventListener('click', function () {
      if (b.dataset.sleigh === 'golden' && !hasFinale) return;
      saveData.sleigh = b.dataset.sleigh;
      sleighBtns.forEach(function (x) { x.classList.toggle('active', x === b); });
      writeSave();
    });
  });

  let state = 'menu';
  let currentLevelIdx = 0;
  let score = 0;
  let delivered = 0;
  let combo = 0;
  let frame = 0;

  const keys = { up: false, down: false, left: false, right: false };

  const player = {
    x: 110, y: 170, w: 54, h: 28,
    hp: 4, maxHp: 4, invuln: 0,
    giftCooldown: 0, laserCooldown: 0, rapidTimer: 0
  };

  let gifts = [];
  let lasers = [];
  let houses = [];
  let enemies = [];
  let enemyShots = [];
  let powerups = [];
  let particles = [];
  let boss = null;
  let houseTimer = 0;

  const snow = [];
  for (let i = 0; i < 65; i++) {
    snow.push({
      x: Math.random() * 800,
      y: Math.random() * 480,
      r: Math.random() * 2 + 1,
      s: Math.random() * 1.2 + 0.5
    });
  }

  function renderMenuUI() {
    levelsRow.innerHTML = '';
    LEVELS.forEach(function (lv, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const unlocked = lv.boss ? true : (idx + 1 <= saveData.unlockedLevel);
      btn.className = 'level-card' + (lv.boss ? ' level-card--boss' : '');
      btn.disabled = !unlocked;
      btn.innerHTML = (unlocked ? '🎄 ' : '🔒 ') + lv.name + '<br><small>Meta: ' + lv.targetGifts + ' regalos</small>';
      btn.addEventListener('click', function () {
        startLevel(idx);
      });
      levelsRow.appendChild(btn);
    });
    bestScoreLine.textContent = '🏆 Récord en Polo Norte: ' + saveData.bestScore + ' pts';
  }

  function startLevel(idx) {
    currentLevelIdx = idx;
    const isGolden = saveData.sleigh === 'golden' && hasFinale;
    player.x = 110;
    player.y = 170;
    player.maxHp = isGolden ? 5 : 4;
    player.hp = player.maxHp;
    player.invuln = 0;
    player.giftCooldown = 0;
    player.laserCooldown = 0;
    player.rapidTimer = 0;

    delivered = 0;
    combo = 0;
    frame = 0;
    houseTimer = 35;
    gifts = [];
    lasers = [];
    houses = [];
    enemies = [];
    enemyShots = [];
    powerups = [];
    particles = [];
    boss = null;

    menuOverlay.hidden = true;
    resultOverlay.hidden = true;
    state = 'playing';
  }

  function dropGift() {
    if (state !== 'playing' || player.giftCooldown > 0) return;
    player.giftCooldown = 22;
    gifts.push({
      x: player.x + 18,
      y: player.y + 20,
      vy: 2.8,
      vx: 0.6,
      color: ['#ff2e55', '#2ee67a', '#9b5de5'][Math.floor(Math.random() * 3)]
    });
    sfx('drop');
  }

  function shootLaser() {
    if (state !== 'playing' || player.laserCooldown > 0) return;
    const isGolden = saveData.sleigh === 'golden' && hasFinale;
    player.laserCooldown = player.rapidTimer > 0 ? 8 : 15;
    if (isGolden || player.rapidTimer > 0) {
      lasers.push({ x: player.x + 48, y: player.y + 6, vx: 8.5, vy: -1.1, golden: isGolden });
      lasers.push({ x: player.x + 50, y: player.y + 14, vx: 9, vy: 0, golden: isGolden });
      lasers.push({ x: player.x + 48, y: player.y + 22, vx: 8.5, vy: 1.1, golden: isGolden });
    } else {
      lasers.push({ x: player.x + 48, y: player.y + 14, vx: 8.5, vy: 0, golden: false });
    }
    sfx('laser');
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x, y: y,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 24 + Math.random() * 14,
        color: color
      });
    }
  }

  function finishLevel(won) {
    state = won ? 'won' : 'lost';
    if (score > saveData.bestScore) saveData.bestScore = score;
    if (won && currentLevelIdx + 2 > saveData.unlockedLevel && currentLevelIdx < 2) {
      saveData.unlockedLevel = currentLevelIdx + 2;
    }
    writeSave();
    if (won) sfx('win');

    resultOverlay.hidden = false;
    resultIcon.textContent = won ? '🎄' : '💥';
    resultTitle.textContent = won
      ? (LEVELS[currentLevelIdx].boss ? '¡Derrotaste al Rey Escarcha!' : '¡Reparto Completado!')
      : '¡Trineo Averiado!';
    resultDesc.textContent = won
      ? ('Entregaste todos los regalos y sumaste ' + score + ' puntos.')
      : ('Te quedaste sin energía. Puntuación: ' + score + ' pts.');
    btnNext.hidden = !(won && currentLevelIdx + 1 < LEVELS.length);
  }

  btnNext.addEventListener('click', function () {
    if (currentLevelIdx + 1 < LEVELS.length) startLevel(currentLevelIdx + 1);
  });
  btnRetry.addEventListener('click', function () {
    score = Math.max(0, score - 100);
    startLevel(currentLevelIdx);
  });
  btnMenu.addEventListener('click', function () {
    resultOverlay.hidden = true;
    menuOverlay.hidden = false;
    state = 'menu';
    score = 0;
    renderMenuUI();
  });

  // Controles de teclado
  window.addEventListener('keydown', function (e) {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { keys.up = true; e.preventDefault(); }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { keys.down = true; e.preventDefault(); }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; e.preventDefault(); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; e.preventDefault(); }
    if (e.code === 'Space' || e.code === 'KeyZ') { dropGift(); e.preventDefault(); }
    if (e.code === 'KeyX' || e.code === 'Enter') { shootLaser(); e.preventDefault(); }
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  });

  // Controles táctiles
  document.querySelectorAll('.t-btn[data-dir]').forEach(function (btn) {
    const dir = btn.dataset.dir;
    const on = function (e) { e.preventDefault(); keys[dir] = true; };
    const off = function (e) { e.preventDefault(); keys[dir] = false; };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('pointercancel', off);
  });
  document.getElementById('t-gift').addEventListener('pointerdown', function (e) { e.preventDefault(); dropGift(); });
  document.getElementById('t-laser').addEventListener('pointerdown', function (e) { e.preventDefault(); shootLaser(); });

  function damagePlayer() {
    if (player.invuln > 0) return;
    player.hp--;
    player.invuln = 65;
    combo = 0;
    sfx('boom');
    spawnParticles(player.x + 24, player.y + 14, '#ff4d6d', 16);
    if (player.hp <= 0) {
      finishLevel(false);
    }
  }

  function update() {
    frame++;
    for (let i = 0; i < snow.length; i++) {
      snow[i].x -= 1.2;
      snow[i].y += snow[i].s;
      if (snow[i].x < 0) snow[i].x = 800;
      if (snow[i].y > 480) snow[i].y = 0;
    }

    if (state !== 'playing') return;

    const lv = LEVELS[currentLevelIdx];
    const isGolden = saveData.sleigh === 'golden' && hasFinale;
    const spd = isGolden ? 4.7 : 4.0;

    if (keys.up) player.y -= spd;
    if (keys.down) player.y += spd;
    if (keys.left) player.x -= spd;
    if (keys.right) player.x += spd;

    player.x = Math.max(16, Math.min(720, player.x));
    player.y = Math.max(42, Math.min(360, player.y));

    if (player.invuln > 0) player.invuln--;
    if (player.giftCooldown > 0) player.giftCooldown--;
    if (player.laserCooldown > 0) player.laserCooldown--;
    if (player.rapidTimer > 0) player.rapidTimer--;

    // Generar casas con chimenea
    houseTimer--;
    if (houseTimer <= 0 && (!boss)) {
      houseTimer = Math.floor(105 + Math.random() * 55);
      houses.push({
        x: 830,
        y: 392,
        w: 66,
        h: 46,
        chimneyX: 18,
        chimneyW: 24,
        delivered: false,
        roofColor: Math.random() > 0.5 ? '#e62e4d' : '#25b864'
      });
    }

    // Generar enemigos
    if (frame % lv.enemyRate === 0 && !boss) {
      const isDrone = Math.random() > 0.45;
      enemies.push({
        x: 830,
        y: 60 + Math.random() * 270,
        r: isDrone ? 18 : 16,
        vx: -(lv.scrollSpeed + (isDrone ? 1.3 : 1.9)),
        type: isDrone ? 'drone' : 'meteor',
        hp: isDrone ? 2 : 1,
        phase: Math.random() * 6.28
      });
    }

    // Jefe Rey Escarcha en nivel 4 tras repartir los regalos
    if (lv.boss && delivered >= lv.targetGifts && !boss) {
      boss = { x: 640, y: 180, hp: 35, maxHp: 35, dir: 1, shotTimer: 50 };
    }

    if (boss) {
      boss.y += boss.dir * 2.2;
      if (boss.y < 70 || boss.y > 310) boss.dir *= -1;
      boss.shotTimer--;
      if (boss.shotTimer <= 0) {
        boss.shotTimer = 46;
        enemyShots.push({ x: boss.x - 24, y: boss.y, vx: -5.2, vy: -1.2 });
        enemyShots.push({ x: boss.x - 24, y: boss.y, vx: -5.6, vy: 0 });
        enemyShots.push({ x: boss.x - 24, y: boss.y, vx: -5.2, vy: 1.2 });
      }
    }

    // Actualizar casas
    for (let i = houses.length - 1; i >= 0; i--) {
      const h = houses[i];
      h.x -= lv.scrollSpeed;
      if (h.x + h.w < -20) houses.splice(i, 1);
    }

    // Actualizar regalos
    for (let i = gifts.length - 1; i >= 0; i--) {
      const g = gifts[i];
      g.x += g.vx;
      g.y += g.vy;
      g.vy += 0.14;
      let hitHouse = false;

      for (let j = 0; j < houses.length; j++) {
        const h = houses[j];
        if (!h.delivered &&
            g.x > h.x + h.chimneyX - 8 &&
            g.x < h.x + h.chimneyX + h.chimneyW + 8 &&
            g.y >= h.y - 16 && g.y <= h.y + 18) {
          h.delivered = true;
          delivered++;
          combo++;
          score += 50 + Math.min(100, combo * 10);
          sfx('chimney');
          spawnParticles(g.x, h.y - 10, '#ffd65a', 14);
          hitHouse = true;
          if (!lv.boss && delivered >= lv.targetGifts) {
            finishLevel(true);
          }
          break;
        }
      }

      if (hitHouse || g.y > 440) {
        if (!hitHouse && g.y > 440) combo = 0;
        gifts.splice(i, 1);
      }
    }

    // Actualizar láseres
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i];
      l.x += l.vx;
      l.y += l.vy;
      let removed = false;

      if (boss && Math.abs(l.x - boss.x) < 38 && Math.abs(l.y - boss.y) < 44) {
        boss.hp -= l.golden ? 1.5 : 1;
        spawnParticles(l.x, l.y, '#7eeeff', 5);
        lasers.splice(i, 1);
        removed = true;
        if (boss.hp <= 0) {
          score += 500;
          spawnParticles(boss.x, boss.y, '#ffd65a', 35);
          finishLevel(true);
          return;
        }
      }

      if (removed) continue;

      for (let j = enemies.length - 1; j >= 0; j--) {
        const en = enemies[j];
        const dx = l.x - en.x;
        const dy = l.y - en.y;
        if (dx * dx + dy * dy < (en.r + 7) * (en.r + 7)) {
          en.hp--;
          lasers.splice(i, 1);
          removed = true;
          if (en.hp <= 0) {
            score += 25;
            sfx('boom');
            spawnParticles(en.x, en.y, en.type === 'drone' ? '#2ee67a' : '#7eeeff', 12);
            if (Math.random() < 0.24) {
              powerups.push({
                x: en.x,
                y: en.y,
                kind: Math.random() < 0.5 ? 'candy' : 'heart'
              });
            }
            enemies.splice(j, 1);
          }
          break;
        }
      }

      if (!removed && l.x > 820) lasers.splice(i, 1);
    }

    // Actualizar enemigos
    for (let i = enemies.length - 1; i >= 0; i--) {
      const en = enemies[i];
      en.x += en.vx;
      if (en.type === 'drone') {
        en.y += Math.sin(frame * 0.06 + en.phase) * 1.3;
      }
      if (en.x > player.x - 10 && en.x < player.x + player.w + 8 &&
          en.y > player.y - 10 && en.y < player.y + player.h + 10) {
        enemies.splice(i, 1);
        damagePlayer();
        continue;
      }
      if (en.x < -30) enemies.splice(i, 1);
    }

    // Disparos del jefe
    for (let i = enemyShots.length - 1; i >= 0; i--) {
      const s = enemyShots[i];
      s.x += s.vx;
      s.y += s.vy;
      if (s.x > player.x && s.x < player.x + player.w && s.y > player.y && s.y < player.y + player.h) {
        enemyShots.splice(i, 1);
        damagePlayer();
        continue;
      }
      if (s.x < -20) enemyShots.splice(i, 1);
    }

    // Powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.x -= 2;
      if (Math.abs(p.x - (player.x + 24)) < 28 && Math.abs(p.y - (player.y + 14)) < 24) {
        if (p.kind === 'heart') player.hp = Math.min(player.maxHp, player.hp + 1);
        else player.rapidTimer = 280;
        score += 30;
        sfx('chimney');
        powerups.splice(i, 1);
        continue;
      }
      if (p.x < -20) powerups.splice(i, 1);
    }

    // Partículas
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life--;
      if (pt.life <= 0) particles.splice(i, 1);
    }
  }

  function draw() {
    const lv = LEVELS[currentLevelIdx] || LEVELS[0];
    const grad = ctx.createLinearGradient(0, 0, 0, 480);
    grad.addColorStop(0, lv.skyTop);
    grad.addColorStop(1, lv.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 480);

    // Luna
    ctx.fillStyle = '#fff5c2';
    ctx.beginPath();
    ctx.arc(710, 72, 30, 0, Math.PI * 2);
    ctx.fill();

    // Nieve
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < snow.length; i++) {
      ctx.fillRect(snow[i].x, snow[i].y, snow[i].r, snow[i].r);
    }

    // Suelo nevado lunar
    ctx.fillStyle = '#d9f2ff';
    ctx.fillRect(0, 434, 800, 46);
    ctx.fillStyle = '#b3e0fa';
    ctx.fillRect(0, 448, 800, 32);

    // Casas con chimeneas
    for (let i = 0; i < houses.length; i++) {
      const h = houses[i];
      ctx.fillStyle = '#3b486b';
      ctx.fillRect(h.x, h.y, h.w, h.h);
      // Chimenea
      ctx.fillStyle = h.delivered ? '#2ee67a' : '#a82c43';
      ctx.fillRect(h.x + h.chimneyX, h.y - 18, h.chimneyW, 20);
      ctx.fillStyle = '#fff';
      ctx.fillRect(h.x + h.chimneyX - 2, h.y - 20, h.chimneyW + 4, 5);
      // Tejado
      ctx.fillStyle = h.roofColor;
      ctx.beginPath();
      ctx.moveTo(h.x - 6, h.y + 2);
      ctx.lineTo(h.x + h.w / 2, h.y - 14);
      ctx.lineTo(h.x + h.w + 6, h.y + 2);
      ctx.closePath();
      ctx.fill();
      // Ventana
      ctx.fillStyle = h.delivered ? '#ffe66d' : '#7692b8';
      ctx.fillRect(h.x + 24, h.y + 14, 16, 14);
      if (!h.delivered) {
        ctx.fillStyle = '#ffd65a';
        ctx.font = '10px monospace';
        ctx.fillText('▼', h.x + h.chimneyX + 7, h.y - 25);
      }
    }

    // Regalos cayendo
    for (let i = 0; i < gifts.length; i++) {
      const g = gifts[i];
      ctx.fillStyle = g.color;
      ctx.fillRect(g.x - 7, g.y - 7, 14, 14);
      ctx.fillStyle = '#ffd65a';
      ctx.fillRect(g.x - 2, g.y - 7, 4, 14);
      ctx.fillRect(g.x - 7, g.y - 2, 14, 4);
    }

    // Láseres
    for (let i = 0; i < lasers.length; i++) {
      const l = lasers[i];
      ctx.fillStyle = l.golden ? '#ffd65a' : '#7eeeff';
      ctx.fillRect(l.x - 6, l.y - 3, 14, 6);
    }

    // Enemigos
    for (let i = 0; i < enemies.length; i++) {
      const en = enemies[i];
      if (en.type === 'drone') {
        ctx.fillStyle = '#2cc96b';
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff2e55';
        ctx.fillRect(en.x - 9, en.y - 4, 6, 4);
        ctx.fillRect(en.x + 2, en.y - 4, 6, 4);
      } else {
        ctx.fillStyle = '#7bd5f5';
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d8f6ff';
        ctx.fillRect(en.x - 5, en.y - 6, 5, 5);
      }
    }

    // Jefe Rey Escarcha
    if (boss) {
      ctx.fillStyle = '#4ad8ff';
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd65a';
      ctx.beginPath();
      ctx.moveTo(boss.x - 22, boss.y - 34);
      ctx.lineTo(boss.x - 10, boss.y - 54);
      ctx.lineTo(boss.x, boss.y - 36);
      ctx.lineTo(boss.x + 10, boss.y - 54);
      ctx.lineTo(boss.x + 22, boss.y - 34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#141e38';
      ctx.fillRect(boss.x - 16, boss.y - 8, 9, 7);
      ctx.fillRect(boss.x + 6, boss.y - 8, 9, 7);
      // Barra de vida del jefe
      ctx.fillStyle = '#1c2541';
      ctx.fillRect(520, 44, 240, 12);
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(520, 44, Math.max(0, (boss.hp / boss.maxHp) * 240), 12);
    }

    // Disparos jefe
    ctx.fillStyle = '#a0f0ff';
    for (let i = 0; i < enemyShots.length; i++) {
      ctx.beginPath();
      ctx.arc(enemyShots[i].x, enemyShots[i].y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Powerups
    for (let i = 0; i < powerups.length; i++) {
      const p = powerups[i];
      ctx.font = '18px serif';
      ctx.fillText(p.kind === 'heart' ? '❤️' : '🍬', p.x - 9, p.y + 6);
    }

    // Trineo-Cohete del jugador
    if (state === 'playing' && (player.invuln % 6 < 4)) {
      const isGolden = saveData.sleigh === 'golden' && hasFinale;
      // Llama propulsora
      ctx.fillStyle = frame % 4 < 2 ? '#ff9f1c' : '#ffe66d';
      ctx.beginPath();
      ctx.moveTo(player.x - 14, player.y + 15);
      ctx.lineTo(player.x, player.y + 8);
      ctx.lineTo(player.x, player.y + 22);
      ctx.closePath();
      ctx.fill();

      // Cuerpo trineo
      ctx.fillStyle = isGolden ? '#ffd65a' : '#e62e4d';
      ctx.fillRect(player.x, player.y + 6, 46, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(player.x, player.y + 4, 42, 3);
      // Patines
      ctx.fillStyle = isGolden ? '#fff3b0' : '#ffd65a';
      ctx.fillRect(player.x - 4, player.y + 25, 54, 3);
      // Saco regalos
      ctx.fillStyle = '#25b864';
      ctx.fillRect(player.x + 4, player.y - 4, 14, 10);
      // Leo con gorrito navideño
      ctx.fillStyle = '#ffd1a6';
      ctx.beginPath();
      ctx.arc(player.x + 29, player.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2e55';
      ctx.beginPath();
      ctx.moveTo(player.x + 22, player.y - 3);
      ctx.lineTo(player.x + 30, player.y - 13);
      ctx.lineTo(player.x + 37, player.y - 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(player.x + 30, player.y - 13, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Partículas
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, 4, 4);
    }

    // HUD superior dentro del canvas
    if (state === 'playing') {
      ctx.fillStyle = 'rgba(6, 12, 36, 0.72)';
      ctx.fillRect(0, 0, 800, 34);
      ctx.fillStyle = '#ffd65a';
      ctx.font = '11px "Press Start 2P", monospace';
      ctx.fillText('❤️'.repeat(Math.max(0, player.hp)), 14, 22);
      ctx.fillText('🎁 ' + delivered + '/' + lv.targetGifts, 175, 22);
      ctx.fillStyle = '#9effc6';
      ctx.fillText('PTS: ' + score, 365, 22);
      if (player.rapidTimer > 0) {
        ctx.fillStyle = '#ff9f1c';
        ctx.fillText('🍬 TURBO!', 560, 22);
      }
    }
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  renderMenuUI();
  requestAnimationFrame(loop);
})();
