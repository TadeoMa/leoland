// ==========================================
// NINJA PARTY: RABBIT NINJA — PANTALLAS Y BUCLE PRINCIPAL
// ==========================================
(function () {
  'use strict';

  const audioMgr = new AudioManager();
  window.audio = audioMgr;

  // ---- Persistencia ----
  const store = {
    getUnlocked() {
      const v = parseInt(localStorage.getItem('ninjaparty_unlocked'), 10);
      return isNaN(v) ? 1 : Math.min(Math.max(v, 1), TOTAL_LEVELS);
    },
    setUnlocked(v) {
      const cur = store.getUnlocked();
      if (v > cur) localStorage.setItem('ninjaparty_unlocked', String(Math.min(v, TOTAL_LEVELS)));
    },
    getBestScore(n) {
      const v = parseInt(localStorage.getItem('ninjaparty_best_score_' + n), 10);
      return isNaN(v) ? 0 : v;
    },
    setBestScore(n, v) {
      if (v > store.getBestScore(n)) { localStorage.setItem('ninjaparty_best_score_' + n, String(v)); return true; }
      return false;
    },
    getBestTime(n) {
      const v = parseFloat(localStorage.getItem('ninjaparty_best_time_' + n));
      return isNaN(v) ? 0 : v;
    },
    setBestTime(n, v) {
      const cur = store.getBestTime(n);
      if (!cur || v < cur) { localStorage.setItem('ninjaparty_best_time_' + n, String(v)); return true; }
      return false;
    },
    loadSettings() {
      try {
        const raw = JSON.parse(localStorage.getItem('ninjaparty_settings'));
        if (raw) Object.assign(settings, raw);
      } catch (e) { /* valores por defecto */ }
    },
    saveSettings() {
      localStorage.setItem('ninjaparty_settings', JSON.stringify(settings));
    },
  };

  // ---- Pantallas ----
  const screens = {};
  ['modeselect', 'menu', 'game', 'pause', 'levelcomplete', 'gameover', 'victory', 'settings', 'instructions']
    .forEach(id => screens[id] = document.getElementById('screen-' + id));

  function showScreen(id) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[id].classList.add('active');
    document.body.classList.toggle('in-game', id === 'game');
  }
  function showOverlay(id) { screens[id].classList.add('active'); }
  function hideOverlay(id) { screens[id].classList.remove('active'); }

  // ---- Referencias DOM ----
  const el = {
    levelList: document.getElementById('levelList'),
    btnInstructions: document.getElementById('btnInstructions'),
    btnSettings: document.getElementById('btnSettings'),
    btnMuteQuick: document.getElementById('btnMuteQuick'),
    progressFill: document.getElementById('progressFill'),
    hudLevelName: document.getElementById('hudLevelName'),
    hudHearts: document.getElementById('hudHearts'),
    hudScore: document.getElementById('hudScore'),
    hudTime: document.getElementById('hudTime'),
    hudPhase: document.getElementById('hudPhase'),
    btnPause: document.getElementById('btnPause'),
    btnMenuFromGame: document.getElementById('btnMenuFromGame'),
    flashOverlay: document.getElementById('flashOverlay'),
    bossBar: document.getElementById('bossBar'),
    bossName: document.getElementById('bossName'),
    bossHpFill: document.getElementById('bossHpFill'),
    waveToast: document.getElementById('waveToast'),
    btnResume: document.getElementById('btnResume'),
    btnRestartLevel: document.getElementById('btnRestartLevel'),
    btnPauseInstructions: document.getElementById('btnPauseInstructions'),
    btnPauseMenu: document.getElementById('btnPauseMenu'),
    lcScore: document.getElementById('lcScore'),
    lcTime: document.getElementById('lcTime'),
    lcRecord: document.getElementById('lcRecord'),
    btnRetryLevel: document.getElementById('btnRetryLevel'),
    btnNextLevel: document.getElementById('btnNextLevel'),
    goInfo: document.getElementById('goInfo'),
    btnRetryFromOver: document.getElementById('btnRetryFromOver'),
    btnOverMenu: document.getElementById('btnOverMenu'),
    vicScore: document.getElementById('vicScore'),
    btnVictoryMenu: document.getElementById('btnVictoryMenu'),
    volumeRange: document.getElementById('volumeRange'),
    btnToggleSound: document.getElementById('btnToggleSound'),
    btnToggleVibration: document.getElementById('btnToggleVibration'),
    btnCloseSettings: document.getElementById('btnCloseSettings'),
    btnCloseInstructions: document.getElementById('btnCloseInstructions'),
    modeRabbit: document.getElementById('modeRabbit'),
    btnBackToHub: document.getElementById('btnBackToHub'),
  };

  // ---- Menú: lista de niveles ----
  function renderLevelList() {
    const unlocked = store.getUnlocked();
    el.levelList.innerHTML = '';

    // Si está desbloqueado el nivel especial de Navidad (Día 20), mostrarlo arriba del todo
    if (LEVEL_META.length > TOTAL_LEVELS && LEVEL_META[TOTAL_LEVELS].isXmasSpecial) {
      const xm = LEVEL_META[TOTAL_LEVELS];
      const xItem = document.createElement('div');
      xItem.className = 'level-item';
      xItem.style.borderColor = '#ffd65a';
      xItem.innerHTML = `<span class="level-num">${xm.world}</span>
        <span class="level-ability">${xm.name}</span>
        <span class="level-best">❄️ Adviento</span>`;
      xItem.onclick = () => { audioMgr.play('click'); startLevel(TOTAL_LEVELS); };
      el.levelList.appendChild(xItem);
    }

    for (let i = 0; i < TOTAL_LEVELS; i++) {
      const m = LEVEL_META[i];
      const isUnlocked = i < unlocked;
      const item = document.createElement('div');
      item.className = 'level-item' + (isUnlocked ? '' : ' locked');
      const best = store.getBestScore(i);
      item.innerHTML = `<span class="level-num">${m.world} ${isUnlocked ? '' : '🔒'}</span>
        <span class="level-ability">${m.name}</span>
        <span class="level-best">${best ? '🥕 ' + best : (isUnlocked ? 'Sin jugar' : '')}</span>`;
      if (isUnlocked) item.onclick = () => { audioMgr.play('click'); startLevel(i); };
      el.levelList.appendChild(item);
    }
  }

  // ---- Flujo de niveles ----
  function startLevel(idx) {
    currentLevel = idx;
    camera.x = 0;
    frameCount = 0;
    animFrame = 0;
    score = 0;
    const hasSantaRabbit = Boolean(window.LeoAdvent && window.LeoAdvent.hasReward('ninjaparty_santa_rabbit'));
    lives = MAX_LIVES + (hasSantaRabbit ? 1 : 0);
    levelStartTime = performance.now();

    buildLevel(idx);
    initEntities(idx);
    updateHUD();
    el.hudLevelName.textContent = `${LEVEL_META[idx].world} — ${LEVEL_META[idx].name}`;

    gameState = 'game';
    showScreen('game');
  }

  function togglePause() {
    if (gameState !== 'game') return;
    gameState = 'pause';
    showOverlay('pause');
  }

  function resumeGame() {
    hideOverlay('pause');
    gameState = 'game';
  }

  function restartLevel() {
    hideOverlay('pause');
    startLevel(currentLevel);
  }

  function backToMenu() {
    ['pause', 'levelcomplete', 'gameover', 'victory', 'settings', 'instructions'].forEach(hideOverlay);
    gameState = 'menu';
    renderLevelList();
    showScreen('menu');
  }

  function loseLife(reason) {
    if (player.invincible > 0) return;
    lives--;
    audioMgr.play('hit');
    audioMgr.vibrate(120);
    flashDamage();
    updateHUD();
    if (lives <= 0) {
      gameState = 'gameover';
      el.goInfo.textContent = `🥕 Zanahorias: ${score} · ${LEVEL_META[currentLevel].world} ${LEVEL_META[currentLevel].name}`;
      audioMgr.play('gameover');
      showOverlay('gameover');
    } else {
      player.x = 3 * TILE;
      player.y = 11 * TILE;
      player.vx = 0; player.vy = 0;
      player.jumpCount = 0;
      player.invincible = HIT_INVINCIBILITY;
    }
  }

  function completeLevel() {
    if (gameState !== 'game') return;
    const idx = currentLevel;
    const timeSec = (performance.now() - levelStartTime) / 1000;
    let newBestScore = false;
    let newBestTime = false;
    if (idx < TOTAL_LEVELS) {
      newBestScore = store.setBestScore(idx, score);
      newBestTime = store.setBestTime(idx, timeSec);
      store.setUnlocked(idx + 2);
    }

    audioMgr.play('levelcomplete');
    audioMgr.vibrate([40, 30, 40]);

    if (idx === TOTAL_LEVELS - 1) {
      gameState = 'victory';
      el.vicScore.textContent = `🥕 Zanahorias totales en la última partida: ${score}`;
      showOverlay('victory');
      return;
    }

    gameState = 'levelcomplete';
    el.lcScore.textContent = `🥕 Zanahorias: ${score}`;
    el.lcTime.textContent = `⏱️ Tiempo: ${formatTime(timeSec)}`;
    el.lcRecord.style.display = (newBestScore || newBestTime) ? 'block' : 'none';
    showOverlay('levelcomplete');
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  function flashDamage() {
    el.flashOverlay.classList.add('show');
    setTimeout(() => el.flashOverlay.classList.remove('show'), 90);
  }

  function updateHUD() {
    el.hudHearts.textContent = '❤️'.repeat(Math.max(0, lives));
    el.hudScore.textContent = `🥕 ${score}`;
    if (gameState !== 'game') return;

    if (roomPhase === 'boss' || roomPhase === 'cleared') {
      el.bossBar.style.display = 'flex';
      el.hudPhase.textContent = roomPhase === 'cleared' ? '🏯 Puerta abierta' : '💀 Combate final';
      if (boss) {
        el.bossName.textContent = boss.name;
        const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
        el.bossHpFill.style.width = pct + '%';
      }
      el.progressFill.style.width = '100%';
    } else {
      el.bossBar.style.display = 'none';
      const defeated = enemies.filter(e => !e.alive).length;
      const totalSoFar = waveCounts.slice(0, waveIndex).reduce((a, b) => a + b, 0) + defeated;
      const totalAll = waveCounts.reduce((a, b) => a + b, 0);
      const pct = totalAll ? Math.min(100, (totalSoFar / totalAll) * 100) : 0;
      el.progressFill.style.width = pct + '%';
      el.hudPhase.textContent = roomPhase === 'transition' ? '⏳ Siguiente oleada…' : `⚔️ Oleada ${waveIndex + 1}/${waveCounts.length}`;
    }
  }

  function showToast(text) {
    el.waveToast.textContent = text;
    el.waveToast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.waveToast.classList.remove('show'), 2200);
  }

  // ---- Bucle principal ----
  function gameLoop() {
    if (gameState === 'game') {
      frameCount++;
      if (frameCount % 8 === 0) animFrame++;

      updatePlayer();
      if (roomPhase === 'wave') updateEnemies();
      else if (roomPhase === 'transition') updateTransition();
      else if (roomPhase === 'boss' || roomPhase === 'cleared') { updateBoss(); updateEnemies(); }
      updateBossHazards();
      updateCarrots();
      updateShurikens();
      updateParticles();
      updateCamera();
      checkWin();
      render();
      updateHUD();

      const t = (performance.now() - levelStartTime) / 1000;
      el.hudTime.textContent = `⏱️ ${formatTime(t)}`;
    }
    requestAnimationFrame(gameLoop);
  }

  // ---- Ajustes ----
  function applySettingsToUI() {
    el.volumeRange.value = settings.volume;
    el.btnToggleSound.textContent = 'Sonido: ' + (settings.sound ? 'ON' : 'OFF');
    el.btnToggleVibration.textContent = 'Vibración: ' + (settings.vibration ? 'ON' : 'OFF');
    el.btnMuteQuick.textContent = 'Sonido: ' + (settings.sound ? 'ON' : 'OFF');
  }

  // ---- Eventos UI ----
  el.modeRabbit.onclick = () => { audioMgr.play('click'); gameState = 'menu'; renderLevelList(); showScreen('menu'); };
  el.btnBackToHub.onclick = () => showScreen('modeselect');

  el.btnInstructions.onclick = () => showOverlay('instructions');
  el.btnSettings.onclick = () => showOverlay('settings');
  el.btnMuteQuick.onclick = () => { settings.sound = !settings.sound; store.saveSettings(); applySettingsToUI(); };

  el.btnPause.onclick = togglePause;
  el.btnMenuFromGame.onclick = () => { gameState = 'menu'; backToMenu(); };

  el.btnResume.onclick = resumeGame;
  el.btnRestartLevel.onclick = restartLevel;
  el.btnPauseInstructions.onclick = () => showOverlay('instructions');
  el.btnPauseMenu.onclick = backToMenu;

  el.btnRetryLevel.onclick = () => { hideOverlay('levelcomplete'); startLevel(currentLevel); };
  el.btnNextLevel.onclick = () => { hideOverlay('levelcomplete'); startLevel(currentLevel + 1); };

  el.btnRetryFromOver.onclick = () => { hideOverlay('gameover'); startLevel(currentLevel); };
  el.btnOverMenu.onclick = () => { hideOverlay('gameover'); backToMenu(); };

  el.btnVictoryMenu.onclick = () => { hideOverlay('victory'); backToMenu(); };

  el.volumeRange.oninput = () => { settings.volume = parseInt(el.volumeRange.value, 10); store.saveSettings(); };
  el.btnToggleSound.onclick = () => { settings.sound = !settings.sound; store.saveSettings(); applySettingsToUI(); };
  el.btnToggleVibration.onclick = () => { settings.vibration = !settings.vibration; store.saveSettings(); applySettingsToUI(); };
  el.btnCloseSettings.onclick = () => { hideOverlay('settings'); };
  el.btnCloseInstructions.onclick = () => { hideOverlay('instructions'); };

  window.togglePause = togglePause;
  window.completeLevel = completeLevel;
  window.loseLife = loseLife;
  window.updateHUD = updateHUD;
  window.showToast = showToast;

  // ---- Inicio ----
  store.loadSettings();
  applySettingsToUI();
  renderLevelList();
  setupTouchControls();
  showScreen('modeselect');
  requestAnimationFrame(gameLoop);
})();
