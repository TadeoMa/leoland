/**
 * Aplicación Principal de Ajedrez LeoLand
 * Integra el tablero interactivo, piezas vectoriales SVG, modos de juego,
 * selector de oponente (Máquina fija, Máquina adaptativa, 2 Jugadores en misma pantalla, Modo Edad),
 * selección directa de edad y cumpleaños, botón de empezar partida,
 * problemas de Jaque Mate (por niveles y diario), y academia del Rey Stickman.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Instancias de soporte
  const sounds = window.sounds || new SoundEffects();
  const profileSystem = (typeof ProfileSystem !== 'undefined') ? new ProfileSystem() : null;
  if (profileSystem) window.profileSystem = profileSystem;
  const ageSystem = new AgeSystem();
  if (profileSystem) {
    ageSystem.setProfile(profileSystem.getActiveProfile());
  }
  let stickmanAcademy = new KingStickman();

  // Estado del juego
  let opponentMode = 'ai_fixed'; // 'ai_fixed' | 'ai_adaptive' | 'two_players' | 'age_mode'
  let currentMode = 'normal'; // 'normal' | 'draws_allowed' | 'custom_placement'
  let currentDifficulty = 1;
  let adaptiveLevel = (profileSystem && profileSystem.getActiveProfile() && profileSystem.getActiveProfile().adaptiveLevel !== undefined)
    ? profileSystem.getActiveProfile().adaptiveLevel
    : (parseInt(localStorage.getItem('leoland_chess_adaptive_level'), 10) || 3);
  let autoFlipEnabled = false;

  let engine = new ChessEngine(currentMode);
  let playerColor = 'w';
  let flipped = false;
  let selectedSquare = null;
  let legalMovesForSelected = [];
  let isAIThinking = false;
  let aiRequestId = 0;
  let pendingPromotion = null;
  let currentGameInitialFen = null;

  // Estado de Problemas (Puzzles) y Pantalla Táctil
  let activePuzzle = null;
  let puzzleMoveStep = 0;
  let isDailyChallengeMode = false;
  let activeDailyChallenge = null;
  let activeTouchDrag = null;

  // Estado para Modo 3: Colocación Libre
  const PLACEMENT_INVENTORY_DEFAULT = { K: 1, Q: 1, R: 2, B: 2, N: 2, P: 8 };
  let playerPlacementInventory = { ...PLACEMENT_INVENTORY_DEFAULT };
  let selectedPlacementPiece = null;
  let isPlacementPhase = false;

  // Elementos DOM con guardas seguras
  const boardEl = document.getElementById('chessboard');
  const btnStartGame = document.getElementById('btn-start-game');
  const opponentSelect = document.getElementById('opponent-select');
  const colorSelect = document.getElementById('color-select');
  const modeSelect = document.getElementById('mode-select');
  const difficultyGroup = document.getElementById('difficulty-group');
  const difficultySelect = document.getElementById('difficulty-select');
  const adaptiveBadge = document.getElementById('adaptive-badge');
  const ageControlGroup = document.getElementById('age-control-group');
  const ageSelect = document.getElementById('age-select');
  const btnBirthdayModal = document.getElementById('btn-birthday-modal');
  const autoflipContainer = document.getElementById('autoflip-container');
  const checkAutoflip = document.getElementById('check-autoflip');

  const btnProfileTop = document.getElementById('btn-profile-top');
  const profileAvatarTop = document.getElementById('profile-avatar-top');
  const profileNameTop = document.getElementById('profile-name-top');
  const btnHistoryTop = document.getElementById('btn-history-top');
  const btnPuzzlesTop = document.getElementById('btn-puzzles-top');
  const btnAcademyTop = document.getElementById('btn-academy-top');
  const btnSoundToggle = document.getElementById('btn-sound-toggle');
  const btnUndo = document.getElementById('btn-undo');
  const btnRestart = document.getElementById('btn-restart');
  const btnFlip = document.getElementById('btn-flip');
  const btnHint = document.getElementById('btn-hint');
  const btnDraw = document.getElementById('btn-draw');

  const welcomeBanner = document.getElementById('welcome-tutorial-banner');
  const btnBannerAcademy = document.getElementById('btn-banner-academy');
  const btnBannerSkip = document.getElementById('btn-banner-skip');

  const puzzleBanner = document.getElementById('puzzle-banner');
  const puzzleBadge = document.getElementById('puzzle-badge');
  const puzzleTitleText = document.getElementById('puzzle-title-text');
  const btnPuzzleHint = document.getElementById('btn-puzzle-hint');
  const btnPuzzleRetry = document.getElementById('btn-puzzle-retry');
  const btnPuzzleModal = document.getElementById('btn-puzzle-modal');
  const btnPuzzleExit = document.getElementById('btn-puzzle-exit');

  const companionAvatar = document.getElementById('companion-avatar');
  const companionText = document.getElementById('companion-text');
  const statusMessage = document.getElementById('status-message');
  const movesLog = document.getElementById('moves-log');

  const whiteCapturedEl = document.getElementById('white-captured');
  const blackCapturedEl = document.getElementById('black-captured');
  const whitePlayerCard = document.getElementById('player-card-white');
  const blackPlayerCard = document.getElementById('player-card-black');
  const whiteNameText = document.getElementById('white-name-text');
  const whiteRoleText = document.getElementById('white-role-text');
  const blackNameText = document.getElementById('black-name-text');
  const blackRoleText = document.getElementById('black-role-text');
  const blackAvatarIcon = document.getElementById('black-avatar-icon');

  const placementPanel = document.getElementById('placement-panel');
  const pieceTray = document.getElementById('piece-tray');
  const btnStartCustomBattle = document.getElementById('btn-start-custom-battle');
  const btnRandomPlacement = document.getElementById('btn-random-placement');
  const btnClearPlacement = document.getElementById('btn-clear-placement');

  // Inicializar sonido en botón
  updateSoundButton();
  if (btnSoundToggle) {
    btnSoundToggle.addEventListener('click', () => {
      sounds.toggleSound();
      updateSoundButton();
    });
  }

  function updateSoundButton() {
    if (btnSoundToggle) {
      const icon = document.getElementById('sound-icon');
      const text = document.getElementById('sound-text');
      if (icon && text) {
        icon.textContent = sounds.enabled ? '🔊' : '🔇';
        text.textContent = sounds.enabled ? 'Sonido: ON' : 'Sonido: OFF';
      } else {
        btnSoundToggle.textContent = sounds.enabled ? '🔊 Sonido: ON' : '🔇 Sonido: OFF';
      }
    }
  }

  // Sanitización de cadenas para prevención XSS en inyección HTML
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ===== GESTIÓN DE AJUSTES PERSISTENTES (Permanecen intactos tras suspender/apagar) =====
  function loadPersistedSettings() {
    const activeProf = (typeof profileSystem !== 'undefined' && profileSystem) ? profileSystem.getActiveProfile() : null;

    // Obtener los modos de juego guardados (a través del ficherito GameModesManager)
    const saved = (typeof GameModesManager !== 'undefined')
      ? GameModesManager.getSavedModes(activeProf)
      : {
          rulesMode: (activeProf && activeProf.rulesMode) || localStorage.getItem('leoland_chess_rules_mode') || 'normal',
          opponentMode: (activeProf && activeProf.opponentMode) || localStorage.getItem('leoland_chess_opponent_mode') || 'ai_fixed',
          color: (activeProf && activeProf.preferredColor) || localStorage.getItem('leoland_chess_selected_color') || 'w',
          difficulty: (activeProf && activeProf.difficulty) || parseInt(localStorage.getItem('leoland_chess_difficulty'), 10) || 3,
          age: (activeProf && activeProf.age) || 8,
          autoFlip: (activeProf && activeProf.autoFlip !== undefined) ? activeProf.autoFlip : (localStorage.getItem('leoland_chess_autoflip') === 'true')
        };

    // 1. Color de piezas
    const savedColor = saved.color || 'w';
    if (colorSelect) colorSelect.value = savedColor;
    playerColor = (savedColor === 'random') ? 'w' : savedColor;

    // 2. Modo de Oponente
    opponentMode = saved.opponentMode || 'ai_fixed';
    if (opponentSelect) opponentSelect.value = saved.opponentMode;

    // 3. Reglas de Juego
    currentMode = saved.rulesMode || 'normal';
    if (modeSelect) modeSelect.value = currentMode;
    if (engine) engine.mode = currentMode;

    // 4. Dificultad
    currentDifficulty = parseInt(saved.difficulty, 10) || 3;
    if (difficultySelect) difficultySelect.value = String(currentDifficulty);

    // 4b. Nivel Adaptativo aislado por perfil
    const savedAdaptive = (activeProf && activeProf.adaptiveLevel !== undefined)
      ? activeProf.adaptiveLevel
      : (parseInt(localStorage.getItem('leoland_chess_adaptive_level'), 10) || 3);
    adaptiveLevel = savedAdaptive;

    // 5. Auto-girar tablero en 2 jugadores
    autoFlipEnabled = Boolean(saved.autoFlip);
    if (checkAutoflip) checkAutoflip.checked = autoFlipEnabled;

    // 6. Perspectiva / Giro manual del tablero
    if (savedColor === 'random') {
      flipped = (playerColor === 'b');
    } else {
      flipped = (savedColor === 'b');
    }
    const boardWrapper = document.getElementById('board-wrapper') || (document.querySelector ? document.querySelector('.board-wrapper') : null);
    if (boardWrapper && boardWrapper.classList) {
      if (flipped) boardWrapper.classList.add('flipped');
      else boardWrapper.classList.remove('flipped');
    }

    // 7. Edad sincronizada con el perfil
    const savedAge = parseInt(saved.age, 10) || 8;
    if (ageSystem && ageSystem.profile) {
      ageSystem.profile.age = savedAge;
      ageSystem.saveProfile();
    }
    if (ageSelect) {
      ageSelect.value = String(savedAge);
    }

    // Sincronizar visibilidad de controles según oponente y reglas
    applyOpponentModeUI();
    if (btnDraw) {
      btnDraw.style.display = (currentMode === 'draws_allowed') ? 'flex' : 'none';
    }
    updateProfileTopBadge();
    updateSavedModesIndicator();
  }

  function applyOpponentModeUI() {
    if (opponentMode === 'two_players') {
      if (difficultyGroup) difficultyGroup.style.display = 'none';
      if (autoflipContainer) autoflipContainer.classList.add('active');
    } else if (opponentMode === 'ai_adaptive') {
      if (difficultyGroup) difficultyGroup.style.display = 'flex';
      if (autoflipContainer) autoflipContainer.classList.remove('active');
      if (adaptiveBadge) {
        adaptiveBadge.style.display = 'inline-flex';
        adaptiveBadge.textContent = `📈 Nivel ${adaptiveLevel}`;
      }
      currentDifficulty = adaptiveLevel;
      if (difficultySelect) difficultySelect.value = currentDifficulty;
    } else if (opponentMode === 'age_mode') {
      if (difficultyGroup) difficultyGroup.style.display = 'flex';
      if (autoflipContainer) autoflipContainer.classList.remove('active');
      if (adaptiveBadge) adaptiveBadge.style.display = 'none';
      if (ageSystem && ageSystem.profile) {
        ageSystem.profile.enabled = true;
        ageSystem.saveProfile();
        const ageLvl = ageSystem.getEffectiveLevel();
        currentDifficulty = ageLvl;
        if (difficultySelect) difficultySelect.value = currentDifficulty;
      }
    } else {
      // ai_fixed
      if (difficultyGroup) difficultyGroup.style.display = 'flex';
      if (autoflipContainer) autoflipContainer.classList.remove('active');
      if (adaptiveBadge) adaptiveBadge.style.display = 'none';
    }
  }

  // Comprobar cumpleaños al inicio
  checkBirthdayOnLoad();

  // Banner opcional de tutorial (NO bloquea la pantalla)
  const hideTutorial = localStorage.getItem('leoland_chess_hide_tutorial') === 'true';
  if (!hideTutorial && welcomeBanner) {
    welcomeBanner.style.display = 'flex';
  }

  if (btnBannerAcademy) {
    btnBannerAcademy.onclick = () => {
      if (welcomeBanner) welcomeBanner.style.display = 'none';
      stickmanAcademy.openAcademy();
    };
  }

  if (btnBannerSkip) {
    btnBannerSkip.onclick = () => {
      if (welcomeBanner) welcomeBanner.style.display = 'none';
      localStorage.setItem('leoland_chess_hide_tutorial', 'true');
      setCompanionSpeech('happy', '¡Perfecto, ya sabes jugar! Pulsa el botón verde para empezar.');
    };
  }

  // Botón superior de perfil (sin contraseña)
  updateProfileTopBadge();
  if (btnProfileTop) {
    btnProfileTop.addEventListener('click', () => {
      sounds.playClick();
      openProfileModal();
    });
  }

  // Botón superior de mis partidas e historial
  if (btnHistoryTop) {
    btnHistoryTop.addEventListener('click', () => {
      sounds.playClick();
      openGameHistoryModal();
    });
  }

  // Botón superior para abrir la academia cuando se quiera
  if (btnAcademyTop) {
    btnAcademyTop.addEventListener('click', () => {
      sounds.playClick();
      stickmanAcademy.openAcademy();
    });
  }

  // Botón superior para abrir problemas de jaque mate
  if (btnPuzzlesTop) {
    btnPuzzlesTop.addEventListener('click', () => {
      sounds.playClick();
      openPuzzlesModal();
    });
  }

  // ===== BOTÓN DESTACADO PARA EMPEZAR PARTIDA =====
  if (btnStartGame) {
    btnStartGame.addEventListener('click', () => {
      sounds.playVictory();
      startNewGame();
      const colorText = playerColor === 'w' ? 'Blancas (¡mueves tú!)' : 'Negras (¡mueve la máquina!)';
      setCompanionSpeech('cheering', `¡A LA BATALLA! ⚔️ ¡Empieza la partida con ${colorText}!`);
    });
  }

  // ===== SELECTOR DE COLOR DE PIEZAS (Blancas / Negras / Aleatorio) =====
  if (colorSelect) {
    colorSelect.addEventListener('change', (e) => {
      sounds.playClick();
      const val = e.target.value;

      if (val === 'random') {
        playerColor = Math.random() < 0.5 ? 'w' : 'b';
        setCompanionSpeech('cheering', '🎲 ¡Modo Al Azar! En cada partida se sorteará si juegas con Blancas o Negras.');
      } else if (val === 'b') {
        playerColor = 'b';
        setCompanionSpeech('cheering', '⚫ ¡Has elegido las Negras! Tu ejército defenderá el tablero. ¡Las Blancas del rival abren el juego!');
      } else {
        playerColor = 'w';
        setCompanionSpeech('cheering', '⚪ ¡Has elegido las Blancas! Tu ejército iniciará la batalla.');
      }

      flipped = (playerColor === 'b');
      const boardWrapper = document.getElementById('board-wrapper') || (document.querySelector ? document.querySelector('.board-wrapper') : null);
      if (boardWrapper && boardWrapper.classList) {
        if (flipped) boardWrapper.classList.add('flipped');
        else boardWrapper.classList.remove('flipped');
      }

      updateSavedModesIndicator();
      startNewGame();
    });
  }

  // ===== SELECTOR DIRECTO DE EDAD (4 a 18+) =====
  if (ageSelect) {
    if (ageSystem.profile && ageSystem.profile.age) {
      ageSelect.value = String(ageSystem.profile.age);
    }

    ageSelect.addEventListener('change', (e) => {
      const selectedAge = parseInt(e.target.value, 10) || 8;
      if (ageSystem && ageSystem.profile) {
        ageSystem.profile.age = selectedAge;
      }
      if (profileSystem) {
        profileSystem.updateActiveProfile({ age: selectedAge });
      }

      const newLvl = ageSystem.getEffectiveLevel();
      currentDifficulty = newLvl;
      if (difficultySelect) difficultySelect.value = String(newLvl);

      sounds.playVictory();
      const info = ChessAI.getLevelInfo(newLvl);
      setCompanionSpeech('cheering', `🎂 ¡Edad actualizada a ${selectedAge} años! He ajustado el nivel de juego al Nivel ${newLvl} (${info.name}).`);
      updateStatus(`Nivel calibrado para ${selectedAge} años: Nivel ${newLvl}`);
      updateProfileTopBadge();
      updateSavedModesIndicator();
    });
  }

  if (btnBirthdayModal) {
    btnBirthdayModal.addEventListener('click', () => {
      sounds.playClick();
      openBirthdayConfigModal();
    });
  }

  // Selector de Oponente (Fijo, Adaptativo, 2 Jugadores, Edad)
  if (opponentSelect) {
    opponentSelect.addEventListener('change', (e) => {
      sounds.playClick();
      opponentMode = e.target.value;
      handleOpponentModeChange();
      updateSavedModesIndicator();
    });
  }

  function updatePlayerCardLabels() {
    const activeProf = (typeof profileSystem !== 'undefined' && profileSystem && profileSystem.getActiveProfile) ? profileSystem.getActiveProfile() : null;
    const playerName = activeProf ? activeProf.name : 'Tú';
    const playerAvatar = activeProf ? (activeProf.avatar || '👑') : '👑';

    if (opponentMode === 'two_players') {
      if (whiteNameText) whiteNameText.textContent = `${playerName} (Blancas)`;
      if (whiteRoleText) whiteRoleText.textContent = 'Humano ⚪';
      if (whiteAvatarIcon) whiteAvatarIcon.textContent = playerAvatar;
      if (blackNameText) blackNameText.textContent = 'Jugador 2 (Negras)';
      if (blackRoleText) blackRoleText.textContent = 'Humano ⚫';
      if (blackAvatarIcon) blackAvatarIcon.textContent = '👤';
      return;
    }

    let aiRole = `IA Nivel ${currentDifficulty}`;
    if (opponentMode === 'ai_adaptive') {
      aiRole = `IA Adaptativa (Nivel ${adaptiveLevel})`;
    } else if (opponentMode === 'age_mode' && ageSystem.profile.enabled) {
      aiRole = `IA Calibrada (${ageSystem.profile.age} años)`;
    }

    if (playerColor === 'w') {
      if (whiteNameText) whiteNameText.textContent = `${playerName} (Blancas)`;
      if (whiteRoleText) whiteRoleText.textContent = 'Jugador ⚪';
      if (whiteAvatarIcon) whiteAvatarIcon.textContent = playerAvatar;
      if (blackNameText) blackNameText.textContent = 'Rival IA (Negras)';
      if (blackRoleText) blackRoleText.textContent = aiRole;
      if (blackAvatarIcon) blackAvatarIcon.textContent = '🤖';
    } else {
      if (whiteNameText) whiteNameText.textContent = 'Rival IA (Blancas)';
      if (whiteRoleText) whiteRoleText.textContent = aiRole;
      if (whiteAvatarIcon) whiteAvatarIcon.textContent = '🤖';
      if (blackNameText) blackNameText.textContent = `${playerName} (Negras)`;
      if (blackRoleText) blackRoleText.textContent = 'Jugador ⚫';
      if (blackAvatarIcon) blackAvatarIcon.textContent = playerAvatar;
    }
  }

  function handleOpponentModeChange() {
    if (activePuzzle) exitPuzzleMode();
    applyOpponentModeUI();

    if (opponentMode === 'two_players') {
      setCompanionSpeech('cheering', '¡Modo 2 Jugadores en la misma pantalla! Las Blancas mueven primero. ¡A por la victoria!');
    } else if (opponentMode === 'ai_adaptive') {
      setCompanionSpeech('thinking', `¡Modo Adaptativo! La máquina juega a Nivel ${adaptiveLevel}. Si ganas subirá de dificultad, y si pierdes bajará.`);
    } else if (opponentMode === 'age_mode') {
      setCompanionSpeech('happy', `¡Modo Edad activado! Los rivales se adaptan a tus ${ageSystem.profile.age} años (Nivel ${currentDifficulty}).`);
    } else {
      setCompanionSpeech('happy', 'Partida contra la máquina en nivel fijo. ¡A por todas!');
    }

    startNewGame();
  }

  if (checkAutoflip) {
    checkAutoflip.addEventListener('change', (e) => {
      autoFlipEnabled = e.target.checked;
      updateSavedModesIndicator();
    });
  }

  // Selector de Modo de Reglas
  if (modeSelect) {
    modeSelect.addEventListener('change', (e) => {
      sounds.playClick();
      currentMode = e.target.value;
      engine.mode = currentMode;

      if (currentMode === 'custom_placement') {
        enterCustomPlacementMode();
      } else {
        exitCustomPlacementMode();
        startNewGame();
      }

      if (btnDraw) {
        btnDraw.style.display = (currentMode === 'draws_allowed') ? 'flex' : 'none';
      }
      updateSavedModesIndicator();
    });
  }

  // Selector de Dificultad
  if (difficultySelect) {
    difficultySelect.addEventListener('change', (e) => {
      sounds.playClick();
      currentDifficulty = parseInt(e.target.value, 10);
      if (opponentMode === 'ai_adaptive') {
        adaptiveLevel = currentDifficulty;
        if (adaptiveBadge) adaptiveBadge.textContent = `📈 Nivel ${adaptiveLevel}`;
        if (blackRoleText) blackRoleText.textContent = `IA Nivel ${adaptiveLevel}`;
      }
      const info = ChessAI.getLevelInfo(currentDifficulty);
      setCompanionSpeech('thinking', `Nivel seleccionado: "${info.name}". ${info.desc}`);
      updateSavedModesIndicator();
    });
  }

  // ===== GESTIÓN Y GUARDADO DE MODOS DE JUEGO (FICHERITO) =====
  function saveCurrentGameModes() {
    const activeProf = (typeof profileSystem !== 'undefined' && profileSystem) ? profileSystem.getActiveProfile() : null;
    const current = {
      rulesMode: modeSelect ? modeSelect.value : currentMode,
      opponentMode: opponentSelect ? opponentSelect.value : opponentMode,
      color: colorSelect ? colorSelect.value : (playerColor || 'w'),
      difficulty: difficultySelect ? parseInt(difficultySelect.value, 10) : currentDifficulty,
      age: ageSelect ? parseInt(ageSelect.value, 10) : (ageSystem && ageSystem.profile ? ageSystem.profile.age : 8),
      autoFlip: checkAutoflip ? checkAutoflip.checked : autoFlipEnabled
    };

    if (typeof GameModesManager !== 'undefined') {
      GameModesManager.saveModes(current, activeProf, profileSystem);
    }

    // Limpiar partidas previas guardadas para que siempre arranque directamente con la configuración guardada
    clearOngoingGameSave();

    if (sounds && sounds.playVictory) sounds.playVictory();

    const saveBtn = document.getElementById('btn-save-game-modes');
    if (saveBtn) {
      saveBtn.innerHTML = '✅ ¡Modos Guardados!';
      saveBtn.classList.add('saved-pulse');
      setTimeout(() => {
        saveBtn.innerHTML = '💾 Guardar Modos de Juego';
        saveBtn.classList.remove('saved-pulse');
      }, 2500);
    }

    const desc = (typeof GameModesManager !== 'undefined')
      ? GameModesManager.getReadableDescription(current)
      : `${current.rulesMode} (${current.age} años)`;

    setCompanionSpeech('cheering', `💾 ¡Modos de juego guardados! He recordado que prefieres: ${desc}. Cada vez que abras el juego o apagues el ordenador, ¡empezará automáticamente así!`);

    updateSavedModesIndicator();
  }

  function updateSavedModesIndicator() {
    const statusEl = document.getElementById('saved-modes-status');
    const restoreBtn = document.getElementById('btn-restore-saved-modes');
    const saveBtn = document.getElementById('btn-save-game-modes');
    if (!statusEl && !saveBtn) return;

    const activeProf = (typeof profileSystem !== 'undefined' && profileSystem) ? profileSystem.getActiveProfile() : null;
    const current = {
      rulesMode: modeSelect ? modeSelect.value : currentMode,
      opponentMode: opponentSelect ? opponentSelect.value : opponentMode,
      color: colorSelect ? colorSelect.value : (playerColor || 'w'),
      difficulty: difficultySelect ? parseInt(difficultySelect.value, 10) : currentDifficulty,
      age: ageSelect ? parseInt(ageSelect.value, 10) : (ageSystem && ageSystem.profile ? ageSystem.profile.age : 8),
      autoFlip: checkAutoflip ? checkAutoflip.checked : autoFlipEnabled
    };

    const isSaved = (typeof GameModesManager !== 'undefined')
      ? GameModesManager.isCurrentMatchingSaved(current, activeProf)
      : true;

    if (isSaved) {
      if (statusEl) {
        statusEl.textContent = '⭐ Modos Guardados';
        statusEl.className = 'saved-modes-status is-saved';
        statusEl.title = 'Esta configuración está guardada y se cargará siempre al iniciar el juego';
      }
      if (restoreBtn) restoreBtn.style.display = 'none';
      if (saveBtn) saveBtn.classList.remove('has-unsaved');
    } else {
      if (statusEl) {
        statusEl.textContent = '✏️ Temporal (sin guardar)';
        statusEl.className = 'saved-modes-status is-modified';
        statusEl.title = 'Has cambiado los modos para esta partida. Pulsa Guardar Modos de Juego si quieres que siempre empiece así.';
      }
      if (restoreBtn) restoreBtn.style.display = 'inline-flex';
      if (saveBtn) saveBtn.classList.add('has-unsaved');
    }
  }

  const btnSaveModes = document.getElementById('btn-save-game-modes');
  if (btnSaveModes) {
    btnSaveModes.addEventListener('click', () => {
      saveCurrentGameModes();
    });
  }

  const btnRestoreModes = document.getElementById('btn-restore-saved-modes');
  if (btnRestoreModes) {
    btnRestoreModes.addEventListener('click', () => {
      sounds.playClick();
      loadPersistedSettings();
      if (currentMode === 'custom_placement') {
        enterCustomPlacementMode();
      } else {
        exitCustomPlacementMode();
        startNewGame();
      }
      setCompanionSpeech('happy', '↩️ ¡He restablecido tus modos de juego guardados!');
    });
  }

  // Acciones de partida
  if (btnUndo) {
    btnUndo.addEventListener('click', () => {
      if (isAIThinking) {
        sounds.playClick();
        setCompanionSpeech('thinking', '¡El rival está calculando su jugada! Espera un instante para deshacer.');
        return;
      }
      if (isPlacementPhase) {
        sounds.playClick();
        setCompanionSpeech('thinking', 'En modo colocación puedes pulsar "Limpiar" o quitar piezas pulsando sobre ellas.');
        return;
      }
      if (activePuzzle) {
        sounds.playClick();
        startPuzzle(activePuzzle);
        setCompanionSpeech('talking', '¡Has reiniciado el problema para probar otra jugada!');
        updateStatus('Problema reiniciado. ¡Encuentra el jaque mate!');
        return;
      }

      if (opponentMode === 'two_players') {
        if (engine.history.length === 0) {
          sounds.playClick();
          setCompanionSpeech('thinking', '¡Aún no hay jugadas que deshacer!');
          return;
        }
        engine.undoMove();
        sounds.playMove();
        if (autoFlipEnabled) flipped = (engine.turn === 'b');
        selectedSquare = null;
        legalMovesForSelected = [];
        renderBoard();
        updateCapturedPieces();
        renderHistoryLog();
        updatePlayerCards();
        saveOngoingGameProcess();
        updateStatus(`Jugada deshecha. Turno de las ${engine.turn === 'w' ? 'Blancas' : 'Negras'}.`);
        setCompanionSpeech('talking', `¡Jugada deshecha! Ahora juegan las ${engine.turn === 'w' ? 'Blancas' : 'Negras'}.`);
        return;
      }

      // Modo contra la máquina
      if (playerColor === 'w') {
        if (engine.history.length === 0) {
          sounds.playClick();
          setCompanionSpeech('thinking', '¡Aún no has hecho ningún movimiento! Mueve una pieza en el tablero primero.');
          updateStatus('No hay movimientos que deshacer.');
          return;
        }
        if (engine.history.length >= 2) {
          engine.undoMove(); // Deshace jugada de la IA
          engine.undoMove(); // Deshace jugada del jugador
        } else if (engine.history.length === 1) {
          engine.undoMove();
        }
      } else {
        // playerColor === 'b'
        // Al inicio, la IA (Blancas) hizo su apertura (history.length === 1).
        if (engine.history.length <= 1) {
          sounds.playClick();
          setCompanionSpeech('thinking', '¡Aún no has hecho ningún movimiento con tus piezas negras! Mueve una pieza primero.');
          updateStatus('No hay movimientos que deshacer.');
          return;
        }
        if (engine.history.length >= 3) {
          engine.undoMove(); // Deshace jugada de la IA
          engine.undoMove(); // Deshace jugada del jugador
        } else if (engine.history.length === 2) {
          engine.undoMove();
        }
      }

      sounds.playMove();
      selectedSquare = null;
      legalMovesForSelected = [];
      renderBoard();
      updateCapturedPieces();
      renderHistoryLog();
      updatePlayerCards();
      saveOngoingGameProcess();
      updateStatus(`Jugada deshecha. Turno de las ${engine.turn === 'w' ? 'Blancas' : 'Negras'}.`);
      setCompanionSpeech('talking', '¡Has vuelto atrás en el tiempo! Piensa una jugada mejor.');
    });
  }

  if (btnRestart) {
    btnRestart.addEventListener('click', () => {
      if (isAIThinking) return;
      sounds.playVictory();
      if (isDailyChallengeMode) {
        startDailyChallenge(activeDailyChallenge);
        setCompanionSpeech('cheering', '🔁 ¡Reto Diario reiniciado! ¡A por el Jaque Mate con tus piezas revueltas!');
        updateStatus('Reto Diario reiniciado. ¡Juega libremente hasta dar Jaque Mate!');
      } else if (activePuzzle) {
        startPuzzle(activePuzzle);
        setCompanionSpeech('cheering', '🔁 ¡Problema reiniciado! ¡Encuentra el Jaque Mate!');
        updateStatus(`Problema: ${activePuzzle.title}. ¡A por el Mate!`);
      } else {
        startNewGame();
        setCompanionSpeech('cheering', '🔁 ¡Partida reiniciada con éxito! ¡Todas las piezas a sus puestos! Mueven las Blancas.');
        updateStatus('Partida reiniciada. ¡Juegan las Blancas!');
      }
      if (boardEl) {
        boardEl.classList.remove('restarting');
        void boardEl.offsetWidth;
        boardEl.classList.add('restarting');
      }
    });
  }

  if (btnFlip) {
    btnFlip.addEventListener('click', () => {
      sounds.playClick();
      flipped = !flipped;
      try {
        localStorage.setItem('leoland_chess_board_flipped', String(flipped));
      } catch (e) {}
      const boardWrapper = document.getElementById('board-wrapper') || (document.querySelector ? document.querySelector('.board-wrapper') : null);
      if (boardWrapper && boardWrapper.classList) {
        if (flipped) boardWrapper.classList.add('flipped');
        else boardWrapper.classList.remove('flipped');
      }
      renderBoard();
      saveOngoingGameProcess();
      setCompanionSpeech('happy', flipped ? '🔄 ¡Tablero girado! Ahora ves el tablero desde las Negras.' : '🔄 ¡Tablero girado! Ahora ves el tablero desde las Blancas.');
      updateStatus(`Perspectiva: ${flipped ? 'Negras (abajo)' : 'Blancas (abajo)'}`);
    });
  }

  if (btnHint) {
    btnHint.addEventListener('click', () => {
      if (isAIThinking) {
        sounds.playClick();
        setCompanionSpeech('thinking', '¡El rival está pensando su jugada! Espera tu turno para pedir pista.');
        return;
      }
      if (engine.gameOver) {
        sounds.playClick();
        setCompanionSpeech('happy', '¡La partida ya ha finalizado! Pulsa "Reiniciar" o "Empezar Partida" para comenzar una nueva.');
        return;
      }
      if (isPlacementPhase) {
        sounds.playClick();
        setCompanionSpeech('cheering', '¡Coloca tu Rey y tus tropas en tus 3 primeras filas y luego pulsa "A la Batalla"!');
        return;
      }

      if (activePuzzle) {
        sounds.playClick();
        setCompanionSpeech('cheering', `💡 Pista del Rey: ${activePuzzle.hint}`);
        if (activePuzzle.moves && activePuzzle.moves[puzzleMoveStep]) {
          const m = activePuzzle.moves[puzzleMoveStep];
          highlightHint(ChessEngine.squareToIndex(m.from), ChessEngine.squareToIndex(m.to));
        }
        return;
      }

      sounds.playClick();
      setCompanionSpeech('thinking', 'Mmm... déjame examinar el tablero con mi ojo real...');

      setTimeout(() => {
        const hintMove = ChessAI.getBestMove(engine, 5);
        if (hintMove) {
          const fromName = ChessEngine.indexToSquare(hintMove.from);
          const toName = ChessEngine.indexToSquare(hintMove.to);
          const piece = engine.board[hintMove.from];
          const pieceName = getPieceName(piece);

          setCompanionSpeech('cheering', `¡Te aconsejo mover tu ${pieceName} de ${fromName} a ${toName}! ¡Pruébalo!`);
          highlightHint(hintMove.from, hintMove.to);
        } else {
          setCompanionSpeech('talking', '¡No veo jugadas claras disponibles!');
        }
      }, 250);
    });
  }

  if (btnDraw) {
    btnDraw.addEventListener('click', () => {
      if (currentMode !== 'draws_allowed') {
        sounds.playClick();
        setCompanionSpeech('thinking', 'En modo Combate Total no se permiten tablas. ¡Hay que luchar hasta el final!');
        return;
      }
      if (engine.gameOver) return;

      if (opponentMode === 'two_players') {
        engine.gameOver = true;
        engine.gameResult = 'draw';
        engine.gameResultReason = '¡Tablas acordadas de mutuo acuerdo entre ambos jugadores!';
        sounds.playVictory();
        showGameOverModal('Tablas Acordadas 🤝', engine.gameResultReason);
        return;
      }

      const score = ChessAI.evaluateBoard(engine);
      if (Math.abs(score) < 150) {
        engine.gameOver = true;
        engine.gameResult = 'draw';
        engine.gameResultReason = '¡Tablas acordadas de mutuo acuerdo!';
        sounds.playVictory();
        showGameOverModal('Tablas Acordadas 🤝', engine.gameResultReason);
      } else {
        sounds.playClick();
        setCompanionSpeech('thinking', '¡No acepto tablas ahora mismo! La posición está demasiado emocionante.');
      }
    });
  }

  // Botones de Problema Activo / Reto Diario
  if (btnPuzzleHint) {
    btnPuzzleHint.addEventListener('click', () => {
      if (isDailyChallengeMode) {
        sounds.playClick();
        setCompanionSpeech('cheering', '💡 Pista del Rey: Desarrolla tus piezas hacia el centro, busca jaques y debilidades en el rey rival.');
        ChessAI.getBestMoveAsync(engine, 2).then(m => {
          if (m) highlightHint(m.from, m.to);
        });
        return;
      }
      if (activePuzzle) {
        sounds.playClick();
        setCompanionSpeech('cheering', `💡 Pista: ${activePuzzle.hint}`);
        if (activePuzzle.moves && activePuzzle.moves[puzzleMoveStep]) {
          const m = activePuzzle.moves[puzzleMoveStep];
          highlightHint(ChessEngine.squareToIndex(m.from), ChessEngine.squareToIndex(m.to));
        }
      }
    });
  }

  if (btnPuzzleRetry) {
    btnPuzzleRetry.addEventListener('click', () => {
      if (isDailyChallengeMode) {
        sounds.playClick();
        startDailyChallenge(activeDailyChallenge);
        setCompanionSpeech('cheering', '🔄 ¡Reto Diario reiniciado! ¡A por el jaque mate con tus piezas revueltas!');
        return;
      }
      if (activePuzzle) {
        sounds.playClick();
        startPuzzle(activePuzzle);
        setCompanionSpeech('cheering', '🔄 ¡Problema reiniciado! ¡A por el jaque mate!');
      }
    });
  }

  if (btnPuzzleModal) {
    btnPuzzleModal.addEventListener('click', () => {
      sounds.playClick();
      openPuzzlesModal();
    });
  }

  if (btnPuzzleExit) {
    btnPuzzleExit.addEventListener('click', () => {
      sounds.playClick();
      if (isDailyChallengeMode) exitDailyChallengeMode();
      else exitPuzzleMode();
      startNewGame();
    });
  }

  // ===== Persistencia del Proceso de Partida en Curso =====
  function saveOngoingGameProcess() {
    if (!engine || engine.gameOver) return;
    const profId = (typeof profileSystem !== 'undefined' && profileSystem && profileSystem.getActiveProfile()) ? profileSystem.getActiveProfile().id : 'default';
    const ongoing = {
      fen: engine.getFen ? engine.getFen() : engine.toFen(),
      initialFen: currentGameInitialFen,
      turn: engine.turn,
      playerColor: playerColor,
      opponentMode: opponentMode,
      currentDifficulty: currentDifficulty,
      currentMode: currentMode,
      flipped: flipped,
      historyLength: engine.history ? engine.history.length : 0,
      history: engine.history ? engine.history : [],
      isDailyChallengeMode: isDailyChallengeMode,
      activeDailyChallenge: activeDailyChallenge,
      activePuzzle: activePuzzle ? { id: activePuzzle.id, title: activePuzzle.title, fen: activePuzzle.fen, turn: activePuzzle.turn, moves: activePuzzle.moves, speech: activePuzzle.speech, hint: activePuzzle.hint, botReplies: activePuzzle.botReplies } : null,
      puzzleMoveStep: puzzleMoveStep,
      timestamp: Date.now()
    };
    try {
      localStorage.setItem('leoland_chess_ongoing_' + profId, JSON.stringify(ongoing));
    } catch (e) {}
  }

  function clearOngoingGameSave() {
    const profId = (typeof profileSystem !== 'undefined' && profileSystem && profileSystem.getActiveProfile()) ? profileSystem.getActiveProfile().id : 'default';
    try {
      localStorage.removeItem('leoland_chess_ongoing_' + profId);
    } catch (e) {}
  }

  function restoreOngoingGameProcessIfAvailable() {
    const profId = (typeof profileSystem !== 'undefined' && profileSystem && profileSystem.getActiveProfile()) ? profileSystem.getActiveProfile().id : 'default';
    try {
      const raw = localStorage.getItem('leoland_chess_ongoing_' + profId);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || !data.fen) return false;
      // Sin caducidad: se preserva indefinidamente al suspender o apagar el ordenador

      currentMode = data.currentMode || currentMode || 'normal';
      opponentMode = data.opponentMode || opponentMode || 'ai_fixed';
      currentDifficulty = data.currentDifficulty || currentDifficulty || 3;
      playerColor = data.playerColor || playerColor || 'w';
      flipped = (data.flipped !== undefined) ? data.flipped : (playerColor === 'b');
      currentGameInitialFen = data.initialFen || null;

      if (colorSelect) colorSelect.value = playerColor;
      if (opponentSelect) opponentSelect.value = opponentMode;
      if (difficultySelect) difficultySelect.value = String(currentDifficulty);
      if (modeSelect) modeSelect.value = currentMode;

      engine = new ChessEngine(currentMode);
      engine.loadFen(data.fen);
      if (data.history && Array.isArray(data.history)) {
        engine.history = data.history;
      }

      const boardWrapper = document.getElementById('board-wrapper') || (document.querySelector ? document.querySelector('.board-wrapper') : null);
      if (boardWrapper && boardWrapper.classList) {
        if (flipped) boardWrapper.classList.add('flipped');
        else boardWrapper.classList.remove('flipped');
      }

      if (data.isDailyChallengeMode) {
        isDailyChallengeMode = true;
        activeDailyChallenge = data.activeDailyChallenge;
        if (puzzleBanner) puzzleBanner.classList.add('active');
        if (puzzleBadge) puzzleBadge.textContent = '📅 RETO DIARIO';
        if (puzzleTitleText) puzzleTitleText.textContent = '🎲 Piezas Revueltas — ¡Haz Jaque Mate!';
      } else if (data.activePuzzle) {
        activePuzzle = data.activePuzzle;
        puzzleMoveStep = data.puzzleMoveStep || 0;
        if (puzzleBanner) puzzleBanner.classList.add('active');
        if (puzzleBadge) puzzleBadge.textContent = (activePuzzle.moves && activePuzzle.moves.length > 1) ? 'MATE EN 2' : 'MATE EN 1';
        if (puzzleTitleText) puzzleTitleText.textContent = activePuzzle.title;
      }

      applyOpponentModeUI();
      renderBoard();
      updatePlayerCardLabels();
      updatePlayerCards();
      updateCapturedPieces();
      renderHistoryLog();
      updateStatus(`Partida guardada recuperada. ¡Turno de las ${engine.turn === 'w' ? 'Blancas' : 'Negras'}!`);
      setCompanionSpeech('happy', '¡He recuperado tu partida guardada justo donde la dejaste!');

      // Si le toca a la IA y la partida sigue activa, arrancar su cálculo para evitar soft-lock
      if (opponentMode !== 'two_players' && !activePuzzle && engine.turn !== playerColor && !engine.gameOver) {
        setTimeout(() => {
          if (!engine.gameOver && engine.turn !== playerColor && !isAIThinking) {
            playAIMove();
          }
        }, 600);
      }

      return true;
    } catch (e) {
      return false;
    }
  }

  // Inicialización de la partida
  initGame();

  function initGame() {
    loadPersistedSettings();
    renderCompanion('happy');
    const restored = restoreOngoingGameProcessIfAvailable();
    if (!restored) {
      startNewGame();
    }
  }

  function startNewGame() {
    clearOngoingGameSave();
    aiRequestId++;
    isAIThinking = false;
    if (btnUndo) {
      btnUndo.disabled = false;
      btnUndo.classList.remove('disabled');
    }
    selectedSquare = null;
    legalMovesForSelected = [];
    activePuzzle = null;
    isDailyChallengeMode = false;
    activeDailyChallenge = null;
    currentGameInitialFen = null;
    if (puzzleBanner) puzzleBanner.classList.remove('active');

    // Determinar color de piezas del jugador respetando la preferencia persistida
    const colorVal = colorSelect ? colorSelect.value : (localStorage.getItem('leoland_chess_selected_color') || 'w');
    if (colorVal === 'random') {
      playerColor = Math.random() < 0.5 ? 'w' : 'b';
    } else {
      playerColor = colorVal || 'w';
    }

    if (currentMode === 'custom_placement') {
      enterCustomPlacementMode();
      return;
    }

    engine = new ChessEngine(currentMode);
    engine.resetToStandard();

    // Orientar tablero según el color o preferencia guardada (en modo al azar siempre orienta al color asignado)
    if (colorVal === 'random') {
      flipped = (playerColor === 'b');
    } else {
      const savedFlipped = localStorage.getItem('leoland_chess_board_flipped');
      if (savedFlipped !== null) {
        flipped = (savedFlipped === 'true');
      } else {
        flipped = (playerColor === 'b');
      }
    }
    const boardWrapper = document.getElementById('board-wrapper') || (document.querySelector ? document.querySelector('.board-wrapper') : null);
    if (boardWrapper && boardWrapper.classList) {
      if (flipped) boardWrapper.classList.add('flipped');
      else boardWrapper.classList.remove('flipped');
    }

    renderBoard();
    updatePlayerCardLabels();
    updatePlayerCards();
    updateCapturedPieces();
    renderHistoryLog();

    if (opponentMode === 'two_players') {
      updateStatus('Partida lista. ¡Juegan las Blancas (Jugador 1)!');
      setCompanionSpeech('happy', '¡Modo 2 Jugadores! Las Blancas abren la partida. ¡A por todas!');
    } else {
      if (playerColor === 'b') {
        updateStatus('Partida lista. ¡Mueven las Blancas (Rival IA)!');
        setCompanionSpeech('thinking', '¡Juegas con las Negras! Las Blancas de la máquina abren la partida. ¡Atento a su jugada!');
        setTimeout(() => {
          if (!engine.gameOver && engine.turn === 'w') {
            playAIMove();
          }
        }, 500);
      } else {
        updateStatus('Partida lista. ¡Juegan tus Blancas!');
        setCompanionSpeech('happy', '¡Las piezas están en sus puestos! Pulsa cualquier pieza blanca para mover.');
      }
    }
  }

  // ===== RENDERIZADO DEL TABLERO CON PIEZAS VECTORIALES SVG =====
  function renderBoard() {
    if (!boardEl) return;
    boardEl.innerHTML = '';

    const lastMove = engine.history.length > 0 ? engine.history[engine.history.length - 1].move : null;
    const inCheckSquare = engine.isCheck(engine.turn) ? engine.findKing(engine.turn) : null;

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const displayRank = flipped ? (7 - r) : r;
        const displayFile = flipped ? (7 - f) : f;
        const sqIdx = displayRank * 8 + displayFile;

        const sqDiv = document.createElement('div');
        const isDark = (displayRank + displayFile) % 2 === 1;
        sqDiv.className = `square ${isDark ? 'dark' : 'light'}`;
        sqDiv.dataset.idx = sqIdx;

        // Coordenadas
        if (displayFile === 0) {
          const rankLabel = document.createElement('span');
          rankLabel.className = 'coord-rank';
          rankLabel.textContent = 8 - displayRank;
          sqDiv.appendChild(rankLabel);
        }
        if (displayRank === 7) {
          const fileLabel = document.createElement('span');
          fileLabel.className = 'coord-file';
          fileLabel.textContent = String.fromCharCode('a'.charCodeAt(0) + displayFile);
          sqDiv.appendChild(fileLabel);
        }

        // Resaltar casilla seleccionada
        if (selectedSquare === sqIdx) {
          sqDiv.classList.add('selected');
        }

        // Resaltar última jugada
        if (lastMove && (sqIdx === lastMove.from || sqIdx === lastMove.to)) {
          sqDiv.classList.add(sqIdx === lastMove.from ? 'last-move-from' : 'last-move-to');
        }

        // Resaltar Jaque
        if (sqIdx === inCheckSquare) {
          sqDiv.classList.add('in-check');
        }

        // Puntos de sugerencia de movimiento legal
        const targetMove = legalMovesForSelected.find(m => m.to === sqIdx);
        if (targetMove) {
          if (engine.board[sqIdx] || targetMove.isEnPassant) {
            const ring = document.createElement('div');
            ring.className = 'capture-ring';
            sqDiv.appendChild(ring);
          } else {
            const dot = document.createElement('div');
            dot.className = 'move-dot';
            sqDiv.appendChild(dot);
          }
        }

        // Renderizar pieza vectorial SVG
        const piece = engine.board[sqIdx];
        if (piece) {
          const pieceEl = document.createElement('div');
          pieceEl.className = `chess-piece ${ChessEngine.isWhite(piece) ? 'white-piece' : 'black-piece'}`;
          pieceEl.innerHTML = (typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(piece) : getPieceGlyph(piece));
          pieceEl.draggable = true;

          pieceEl.addEventListener('dragstart', (e) => {
            if (isAIThinking || engine.gameOver || isPlacementPhase) {
              e.preventDefault();
              return;
            }
            const pieceColor = ChessEngine.getPieceColor(piece);
            if (opponentMode !== 'two_players' && !activePuzzle && (engine.turn !== playerColor || pieceColor !== playerColor)) {
              e.preventDefault();
              return;
            }
            if (pieceColor !== engine.turn) {
              e.preventDefault();
              return;
            }
            onSquareSelect(sqIdx);
            e.dataTransfer.setData('text/plain', sqIdx);
          });

          sqDiv.appendChild(pieceEl);
        }

        // Eventos táctiles para pantallas táctiles (móviles, tablets, iPad)
        sqDiv.addEventListener('touchstart', (e) => {
          if (e.touches.length > 1) return;
          if (isAIThinking || engine.gameOver) return;

          if (isPlacementPhase) {
            e.preventDefault();
            handleCustomPlacementClick(sqIdx);
            return;
          }

          const touch = e.touches[0];
          const pieceAtSq = engine.board[sqIdx];
          const isCurrentTurnPiece = pieceAtSq && ChessEngine.getPieceColor(pieceAtSq) === engine.turn;

          // Si ya teníamos una pieza seleccionada y tocamos otra casilla:
          if (selectedSquare !== null && (!isCurrentTurnPiece || selectedSquare === sqIdx)) {
            e.preventDefault();
            handleSquareClick(sqIdx);
            return;
          }

          // Si tocamos una pieza propia para moverla o arrastrarla:
          if (isCurrentTurnPiece) {
            if (opponentMode !== 'two_players' && !activePuzzle && engine.turn !== playerColor) return;
            e.preventDefault();

            onSquareSelect(sqIdx);

            // Crear fantasma flotante de la pieza
            const ghost = document.createElement('div');
            ghost.className = 'touch-drag-ghost';
            ghost.innerHTML = (typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(pieceAtSq) : getPieceGlyph(pieceAtSq));
            ghost.style.left = `${touch.clientX}px`;
            ghost.style.top = `${touch.clientY}px`;
            document.body.appendChild(ghost);

            activeTouchDrag = {
              fromIdx: sqIdx,
              ghost: ghost,
              startX: touch.clientX,
              startY: touch.clientY,
              hasMoved: false
            };
          }
        }, { passive: false });

        // Eventos ratón / desktop
        sqDiv.addEventListener('click', () => handleSquareClick(sqIdx));
        sqDiv.addEventListener('dragover', (e) => e.preventDefault());
        sqDiv.addEventListener('drop', (e) => {
          e.preventDefault();
          const fromIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
          if (!isNaN(fromIdx) && fromIdx !== sqIdx) {
            tryExecuteMove(fromIdx, sqIdx);
          }
        });

        boardEl.appendChild(sqDiv);
      }
    }

    updatePlayerCards();
  }

  function handleSquareClick(sqIdx) {
    if (isAIThinking || engine.gameOver) return;

    if (isPlacementPhase) {
      handleCustomPlacementClick(sqIdx);
      return;
    }

    if (opponentMode !== 'two_players' && !activePuzzle && engine.turn !== playerColor) return;

    const pieceAtSq = engine.board[sqIdx];
    const isCurrentTurnPiece = pieceAtSq && ChessEngine.getPieceColor(pieceAtSq) === engine.turn;

    if (selectedSquare === null) {
      if (isCurrentTurnPiece) {
        onSquareSelect(sqIdx);
      }
    } else {
      if (selectedSquare === sqIdx) {
        selectedSquare = null;
        legalMovesForSelected = [];
        renderBoard();
      } else if (isCurrentTurnPiece) {
        onSquareSelect(sqIdx);
      } else {
        tryExecuteMove(selectedSquare, sqIdx);
      }
    }
  }

  // ===== CONTROLADOR GLOBAL DE ARRASTRE TÁCTIL (TOUCHSCREEN) =====
  window.addEventListener('touchmove', (e) => {
    if (!activeTouchDrag) return;
    e.preventDefault();

    const touch = e.touches[0];
    const dist = Math.hypot(touch.clientX - activeTouchDrag.startX, touch.clientY - activeTouchDrag.startY);
    if (dist > 6) {
      activeTouchDrag.hasMoved = true;
    }

    if (activeTouchDrag.ghost) {
      activeTouchDrag.ghost.style.left = `${touch.clientX}px`;
      activeTouchDrag.ghost.style.top = `${touch.clientY}px`;
    }
  }, { passive: false });

  window.addEventListener('touchend', (e) => {
    if (!activeTouchDrag) return;

    const ghost = activeTouchDrag.ghost;
    const fromIdx = activeTouchDrag.fromIdx;
    const hasMoved = activeTouchDrag.hasMoved;

    if (ghost && ghost.parentNode) {
      ghost.parentNode.removeChild(ghost);
    }

    const touch = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : null;
    activeTouchDrag = null;

    if (hasMoved && touch) {
      const elemBelow = document.elementFromPoint(touch.clientX, touch.clientY);
      const targetSq = elemBelow ? elemBelow.closest('.square') : null;
      if (targetSq && targetSq.dataset && targetSq.dataset.idx !== undefined) {
        const targetIdx = parseInt(targetSq.dataset.idx, 10);
        if (!isNaN(targetIdx) && targetIdx !== fromIdx) {
          tryExecuteMove(fromIdx, targetIdx);
        }
      }
    }
  });

  window.addEventListener('touchcancel', () => {
    if (activeTouchDrag) {
      if (activeTouchDrag.ghost && activeTouchDrag.ghost.parentNode) {
        activeTouchDrag.ghost.parentNode.removeChild(activeTouchDrag.ghost);
      }
      activeTouchDrag = null;
    }
  });

  function onSquareSelect(sqIdx) {
    selectedSquare = sqIdx;
    const allLegal = engine.getLegalMoves(engine.turn);
    legalMovesForSelected = allLegal.filter(m => m.from === sqIdx);
    renderBoard();
  }

  function tryExecuteMove(from, to) {
    const matchingMoves = legalMovesForSelected.filter(m => m.from === from && m.to === to);

    if (matchingMoves.length === 0) {
      if (activePuzzle) {
        sounds.playClick();
        setCompanionSpeech('thinking', '❌ Te has equivocado.');
        updateStatus('❌ Te has equivocado. ¡Prueba otra jugada!');
      }
      selectedSquare = null;
      legalMovesForSelected = [];
      renderBoard();
      return;
    }

    const promoMove = matchingMoves.find(m => m.promotion);
    if (promoMove) {
      pendingPromotion = { from, to };
      showPromotionModal();
      return;
    }

    executeMove(matchingMoves[0]);
  }

  function executeMove(move) {
    if (activePuzzle) {
      handlePuzzleMove(move);
      return;
    }

    const isCapture = engine.board[move.to] !== null || move.isEnPassant;
    const success = engine.playMove(move);

    if (!success) return;

    selectedSquare = null;
    legalMovesForSelected = [];

    if (isCapture) sounds.playCapture();
    else sounds.playMove();

    if (opponentMode === 'two_players' && autoFlipEnabled) {
      flipped = (engine.turn === 'b');
    }

    renderBoard();
    updateCapturedPieces();
    renderHistoryLog();
    saveOngoingGameProcess();

    if (engine.gameOver) {
      handleGameOver();
      return;
    }

    if (engine.isCheck(engine.turn)) {
      sounds.playCheck();
      const kingName = engine.turn === 'w' ? 'blanco' : 'negro';
      setCompanionSpeech('shocked', `¡¡JAQUE!! 👑 ¡El rey ${kingName} está en peligro!`);
    } else {
      if (opponentMode === 'two_players') {
        updateStatus(`Turno de las ${engine.turn === 'w' ? 'Blancas' : 'Negras'}.`);
        setCompanionSpeech('talking', `¡Buena jugada! Turno de Jugador ${engine.turn === 'w' ? '1 (Blancas)' : '2 (Negras)'}.`);
      } else {
        setCompanionSpeech('talking', '¡Buena jugada! Veamos cómo responde la máquina...');
      }
    }

    if (opponentMode !== 'two_players' && engine.turn !== playerColor) {
      playAIMove();
    }
  }

  // ===== Turno de la IA =====
  function playAIMove() {
    const myRequestId = ++aiRequestId;
    isAIThinking = true;
    if (btnUndo) {
      btnUndo.disabled = true;
      btnUndo.classList.add('disabled');
    }
    updateStatus('El rival está pensando su siguiente jugada...');
    renderCompanion('thinking');

    let levelToUse = currentDifficulty;
    if (opponentMode === 'ai_adaptive') {
      levelToUse = adaptiveLevel;
    } else if (opponentMode === 'age_mode' && ageSystem.profile.enabled) {
      levelToUse = ageSystem.getEffectiveLevel();
    }

    ChessAI.getBestMoveAsync(engine, levelToUse).then(move => {
      if (myRequestId !== aiRequestId) return;
      isAIThinking = false;
      if (btnUndo) {
        btnUndo.disabled = false;
        btnUndo.classList.remove('disabled');
      }
      if (!move) return;

      const isCapture = engine.board[move.to] !== null || move.isEnPassant;
      engine.playMove(move);

      if (isCapture) sounds.playCapture();
      else sounds.playMove();

      renderBoard();
      updateCapturedPieces();
      renderHistoryLog();
      saveOngoingGameProcess();

      if (engine.gameOver) {
        handleGameOver();
        return;
      }

      if (engine.isCheck(engine.turn)) {
        sounds.playCheck();
        const kingName = engine.turn === 'w' ? 'blanco' : 'negro';
        setCompanionSpeech('shocked', `¡¡CUIDADO!! 👑 ¡Tu rey ${kingName} está en JAQUE! ¡Debes defenderte!`);
      } else {
        renderCompanion('happy');
        updateStatus('Tu turno. ¡Mueve con sabiduría!');
      }
    }).catch(err => {
      if (myRequestId === aiRequestId) {
        isAIThinking = false;
        if (btnUndo) {
          btnUndo.disabled = false;
          btnUndo.classList.remove('disabled');
        }
      }
      console.error('Error en turno de la IA:', err);
    });
  }

  // ===== Fin de Partida y Adaptativo =====
  function handleGameOver() {
    const result = engine.gameResult;
    const reason = engine.gameResultReason;

    updateStatus(`Partida terminada: ${reason}`);

    let title = '';
    let isPlayerWin = (result === playerColor);
    let outcome = 'draw';
    if (result === 'w' || result === 'b') {
      outcome = (result === playerColor) ? 'win' : 'loss';
    }

    // Registrar partida para repaso en el perfil activo
    let lastGameRecord = null;
    if (typeof profileSystem !== 'undefined' && profileSystem) {
      lastGameRecord = {
        id: 'game_' + Date.now(),
        date: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        mode: currentMode,
        opponentMode: opponentMode,
        difficulty: currentDifficulty,
        playerColor: playerColor,
        result: outcome,
        resultReason: reason,
        initialFen: currentGameInitialFen || null,
        totalMoves: engine.history.length,
        moves: engine.history.map(h => ({
          from: h.move.from,
          to: h.move.to,
          san: h.move.san || `${ChessEngine.indexToSquare(h.move.from)}→${ChessEngine.indexToSquare(h.move.to)}`,
          promotion: h.move.promotion || null
        }))
      };
      profileSystem.saveGame(lastGameRecord);
    }

    clearOngoingGameSave();

    // Verificación especial para Modo Reto Diario (Partida con Piezas Revueltas)
    if (isDailyChallengeMode) {
      if (isPlayerWin) {
        sounds.playVictory();
        triggerConfetti();
        const streakRec = ChessPuzzles.recordDailySolved(activeDailyChallenge ? activeDailyChallenge.dateKey : null);
        setCompanionSpeech('cheering', '🎉 ¡¡JAQUE MATE!! ¡Has completado el Reto Diario con las piezas revueltas!');
        showDailyVictoryModal(activeDailyChallenge, streakRec);
        return;
      } else if (result === 'draw') {
        sounds.playVictory();
        title = '⚖️ ¡¡TABLAS EN EL RETO DIARIO!! 🤝';
        setCompanionSpeech('thinking', '¡Tablas! La partida ha terminado en empate. ¡Vuelve a intentarlo para conseguir el Jaque Mate!');
        showGameOverModal(title, reason, lastGameRecord);
        return;
      } else {
        sounds.playDefeat();
        title = '💀 Fin del Reto Diario';
        setCompanionSpeech('shocked', '¡Vaya! La máquina te ha ganado esta vez. ¡Pulsa Reintentar o Revolver piezas para volver a intentarlo!');
        showGameOverModal(title, reason, lastGameRecord);
        return;
      }
    }

    if (opponentMode === 'two_players') {
      sounds.playVictory();
      triggerConfetti();
      const winner = result === 'w' ? 'Jugador 1 (Blancas ⚪)' : (result === 'b' ? 'Jugador 2 (Negras ⚫)' : 'Tablas 🤝');
      title = (result === 'draw') ? '⚖️ ¡¡TABLAS!! 🤝' : `🏆 ¡¡VICTORIA DE ${winner}!!`;
      setCompanionSpeech('cheering', `¡Partida finalizada! ${reason}`);
      showGameOverModal(title, reason, lastGameRecord);
      return;
    }

    if (isPlayerWin) {
      sounds.playVictory();
      title = '🏆 ¡¡VICTORIA TRIUNFAL!! 👑';
      setCompanionSpeech('cheering', '¡¡LO LOGRASTE!! ¡Has vencido a tu rival! ¡Qué demostración de maestría!');
      triggerConfetti();

      // MODO ADAPTATIVO: SUBIR NIVEL
      if (opponentMode === 'ai_adaptive') {
        if (adaptiveLevel < 9) {
          adaptiveLevel++;
          if (profileSystem) {
            profileSystem.updateActiveProfile({ adaptiveLevel });
          } else {
            localStorage.setItem('leoland_chess_adaptive_level', adaptiveLevel);
          }
          if (adaptiveBadge) adaptiveBadge.textContent = `📈 Nivel ${adaptiveLevel}`;
          if (blackRoleText) blackRoleText.textContent = `IA Nivel ${adaptiveLevel}`;
          setTimeout(() => {
            setCompanionSpeech('cheering', `📈 ¡Subida de Nivel! Como has ganado, he subido la dificultad de la máquina a Nivel ${adaptiveLevel}.`);
          }, 1500);
        }
      }
    } else if (result === 'draw') {
      sounds.playVictory();
      title = '⚖️ ¡¡TABLAS!! 🤝';
      setCompanionSpeech('thinking', reason);
    } else {
      sounds.playDefeat();
      title = '💀 Derrota...';
      setCompanionSpeech('shocked', '¡Vaya! Esta vez nos han ganado. Pero cada derrota es un paso más para ser Gran Maestro.');

      // MODO ADAPTATIVO: BAJAR NIVEL
      if (opponentMode === 'ai_adaptive') {
        if (adaptiveLevel > 1) {
          adaptiveLevel--;
          if (profileSystem) {
            profileSystem.updateActiveProfile({ adaptiveLevel });
          } else {
            localStorage.setItem('leoland_chess_adaptive_level', adaptiveLevel);
          }
          if (adaptiveBadge) adaptiveBadge.textContent = `📈 Nivel ${adaptiveLevel}`;
          if (blackRoleText) blackRoleText.textContent = `IA Nivel ${adaptiveLevel}`;
          setTimeout(() => {
            setCompanionSpeech('talking', `📉 Ajuste de Nivel: He bajado la dificultad a Nivel ${adaptiveLevel} para que entrenes más cómodo.`);
          }, 1500);
        }
      }
    }

    showGameOverModal(title, reason, lastGameRecord);
  }

  // ===== Modo Problemas (Puzzles por Niveles) =====
  function startPuzzle(puzzle) {
    isDailyChallengeMode = false;
    activeDailyChallenge = null;
    activePuzzle = puzzle;
    puzzleMoveStep = 0;

    if (!activePuzzle.moves && activePuzzle.solution) {
      activePuzzle.moves = activePuzzle.solution;
    }

    try {
      localStorage.setItem('leoland_chess_last_puzzle', puzzle.id);
    } catch (e) {}

    engine = new ChessEngine('normal');
    engine.loadFen(puzzle.fen);
    playerColor = puzzle.turn || 'w';
    flipped = (puzzle.turn === 'b');

    const boardWrapper = document.getElementById('board-wrapper') || (document.querySelector ? document.querySelector('.board-wrapper') : null);
    if (boardWrapper && boardWrapper.classList) {
      if (flipped) boardWrapper.classList.add('flipped');
      else boardWrapper.classList.remove('flipped');
    }

    if (puzzleBanner) puzzleBanner.classList.add('active');
    if (puzzleBadge) puzzleBadge.textContent = (puzzle.moves && puzzle.moves.length > 1) ? 'MATE EN 2' : 'MATE EN 1';
    if (puzzleTitleText) puzzleTitleText.textContent = puzzle.title;

    selectedSquare = null;
    legalMovesForSelected = [];

    renderBoard();
    updatePlayerCardLabels();
    updatePlayerCards();
    updateStatus(`Problema: ${puzzle.title}. ¡Encuentra el Jaque Mate!`);
    setCompanionSpeech('cheering', puzzle.speech);
  }

  // ===== Modo Reto Diario (Partida con Piezas Revueltas) =====
  function startDailyChallenge(daily, forceReshuffle = false) {
    exitPuzzleMode();
    isDailyChallengeMode = true;

    if (forceReshuffle || !daily) {
      daily = ChessPuzzles.getDailyScrambledGameForToday(forceReshuffle ? 'reshuffle_' + Date.now() : null);
    }
    activeDailyChallenge = daily;
    clearOngoingGameSave();

    engine = new ChessEngine('normal');
    engine.loadFen(daily.fen);
    currentGameInitialFen = daily.fen;
    playerColor = 'w';
    flipped = false;
    opponentMode = 'ai_fixed';
    currentDifficulty = 2;

    const boardWrapper = document.getElementById('board-wrapper') || (document.querySelector ? document.querySelector('.board-wrapper') : null);
    if (boardWrapper && boardWrapper.classList) {
      boardWrapper.classList.remove('flipped');
    }

    if (puzzleBanner) puzzleBanner.classList.add('active');
    if (puzzleBadge) puzzleBadge.textContent = '📅 RETO DIARIO';
    if (puzzleTitleText) puzzleTitleText.textContent = '🎲 Piezas Revueltas — ¡Haz Jaque Mate!';

    selectedSquare = null;
    legalMovesForSelected = [];

    renderBoard();
    updatePlayerCardLabels();
    updatePlayerCards();
    updateCapturedPieces();
    renderHistoryLog();
    updateStatus('Reto Diario activo. Juega libremente contra la máquina con las piezas revueltas hasta dar Jaque Mate.');
    setCompanionSpeech('cheering', '📅 ¡RETO DIARIO! Las piezas están revueltas en el tablero. ¡Juega a tu gusto contra la máquina y haz Jaque Mate!');
    saveOngoingGameProcess();
  }

  function exitDailyChallengeMode() {
    isDailyChallengeMode = false;
    activeDailyChallenge = null;
    if (puzzleBanner) puzzleBanner.classList.remove('active');
  }

  function handlePuzzleMove(move) {
    try {
      const fromName = ChessEngine.indexToSquare(move.from);
      const toName = ChessEngine.indexToSquare(move.to);

      const expected = (activePuzzle.moves && activePuzzle.moves[puzzleMoveStep]) ? activePuzzle.moves[puzzleMoveStep] : null;

      if (expected && fromName === expected.from && toName === expected.to) {
        const isCapture = engine.board[move.to] !== null;
        engine.playMove(move);

        if (isCapture) sounds.playCapture();
        else sounds.playMove();

        selectedSquare = null;
        legalMovesForSelected = [];
        renderBoard();

        if (puzzleMoveStep >= activePuzzle.moves.length - 1) {
          sounds.playVictory();
          triggerConfetti();
          setCompanionSpeech('cheering', '🎉 ¡¡¡JAQUE MATE PERFECTO!!! ¡Has resuelto el reto con maestría!');

          if (activePuzzle.dateKey) {
            const streakRec = ChessPuzzles.recordDailySolved(activePuzzle.dateKey);
            showPuzzleVictoryModal(activePuzzle, streakRec);
          } else {
            ChessPuzzles.markPuzzleSolved(activePuzzle.id);
            showPuzzleVictoryModal(activePuzzle);
          }
        } else {
          puzzleMoveStep++;
          setCompanionSpeech('talking', '¡Bien! El rival responde a tu jugada...');
          updateStatus('El rival responde a tu jugada...');

          setTimeout(() => {
            if (!activePuzzle || !activePuzzle.botReplies) return;
            const reply = activePuzzle.botReplies[puzzleMoveStep - 1];
            if (reply) {
              const bFrom = ChessEngine.squareToIndex(reply.from);
              const bTo = ChessEngine.squareToIndex(reply.to);
              engine.playMove({ from: bFrom, to: bTo });
              sounds.playMove();
              renderBoard();
              setCompanionSpeech('cheering', '¡Ahora remata con el Jaque Mate definitivo!');
              updateStatus('¡Tu turno de dar el Jaque Mate!');
            }
          }, 600);
        }
      } else {
        sounds.playClick();
        setCompanionSpeech('thinking', '❌ Te has equivocado.');
        updateStatus('❌ Te has equivocado. ¡Prueba otra jugada!');
        selectedSquare = null;
        legalMovesForSelected = [];
        renderBoard();
      }
    } catch (e) {
      sounds.playClick();
      setCompanionSpeech('thinking', '❌ Te has equivocado.');
      updateStatus('❌ Te has equivocado. ¡Prueba otra jugada!');
      selectedSquare = null;
      legalMovesForSelected = [];
      renderBoard();
    }
  }

  function exitPuzzleMode() {
    activePuzzle = null;
    if (puzzleBanner) puzzleBanner.classList.remove('active');
  }

  function openPuzzlesModal() {
    let modal = document.getElementById('puzzles-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'puzzles-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    const daily = ChessPuzzles.getDailyScrambledGameForToday();
    const streakInfo = ChessPuzzles.getDailyStreak();
    const solvedMap = ChessPuzzles.getSolvedPuzzles();
    const levels = ChessPuzzles.getAllLevels();

    let currentTab = 'daily';
    let currentLvlIdx = 0;

    const renderModalContent = () => {
      let contentHtml = '';

      if (currentTab === 'daily') {
        const isTodayDone = streakInfo.lastDate === daily.dateKey;
        contentHtml = `
          <div class="daily-challenge-box">
            <div style="font-size:48px; margin-bottom:8px;">📅 🎲 👑</div>
            <div class="streak-badge">🔥 Racha Actual: ${streakInfo.streak} día(s) seguidos</div>
            <h3 style="color:var(--color-gold); font-size:22px; margin-bottom:8px;">Partida con Piezas Revueltas</h3>
            <p style="color:#bdc3c7; font-size:14px; margin-bottom:16px; line-height:1.5;">
              ¡El reto diario de hoy es jugar una partida con las piezas revueltas! Juega con total libertad contra la máquina hasta hacer Jaque Mate.
              <br><br>${isTodayDone ? '<strong style="color:#2ecc71;">✅ ¡Ya has completado el reto de hoy! Puedes repetirlo o jugar otra partida revuelta.</strong>' : '⚔️ ¡Haz Jaque Mate contra la máquina para superar el reto y sumar a tu racha diaria!'}
            </p>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
              <button id="btn-play-daily" class="btn btn-warning" style="font-size:15px; padding:12px 24px;">
                🎲 ¡Jugar Reto Diario!
              </button>
              <button id="btn-play-daily-reshuffle" class="btn btn-secondary" style="font-size:15px; padding:12px 20px;">
                🔄 Revolver piezas al azar
              </button>
            </div>
          </div>
        `;
      } else {
        let levelPillsHtml = '';
        levels.forEach((lvl, idx) => {
          levelPillsHtml += `
            <button class="level-pill-btn ${idx === currentLvlIdx ? 'active' : ''}" data-lvl="${idx}">
              ${lvl.icon} ${lvl.name.split(':')[0]}
            </button>
          `;
        });

        const activeLvlData = levels[currentLvlIdx];
        let cardsHtml = '';
        activeLvlData.puzzles.forEach((p, pIdx) => {
          const isDone = !!solvedMap[p.id];
          cardsHtml += `
            <div class="puzzle-card-item ${isDone ? 'solved' : ''}">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:11px; color:var(--color-gold); font-weight:800;">#${pIdx + 1}</span>
                <span class="puzzle-status-icon">${isDone ? '⭐ Resuelto' : '⚪ Pendiente'}</span>
              </div>
              <div class="puzzle-card-title">${p.title}</div>
              <button class="btn btn-secondary btn-play-level-puzzle" data-pid="${p.id}" style="width:100%; font-size:12px;">
                ${isDone ? '🔄 Repetir' : '⚔️ Resolver'}
              </button>
            </div>
          `;
        });

        contentHtml = `
          <div class="level-pills-row">${levelPillsHtml}</div>
          <p style="color:#a8e6cf; font-size:13px; margin-bottom:14px;">${activeLvlData.desc}</p>
          <div class="puzzles-grid">${cardsHtml}</div>
        `;
      }

      modal.innerHTML = `
        <div class="puzzle-modal-card">
          <button id="btn-close-puzzles-modal" class="academy-close-x" title="Cerrar">✕</button>
          <h2 style="font-size:20px; color:#fff; margin-bottom:14px; display:flex; align-items:center; gap:8px;">
            🧩 PROBLEMAS DE AJEDREZ Y JAQUE MATE
          </h2>
          <div class="puzzle-tabs-header">
            <button id="tab-btn-daily" class="puzzle-tab-btn ${currentTab === 'daily' ? 'active' : ''}">📅 Reto Diario</button>
            <button id="tab-btn-levels" class="puzzle-tab-btn ${currentTab === 'levels' ? 'active' : ''}">🏆 Por Niveles (1 al 5)</button>
          </div>
          <div id="puzzle-modal-dynamic">${contentHtml}</div>
        </div>
      `;

      const closeBtn = document.getElementById('btn-close-puzzles-modal');
      if (closeBtn) closeBtn.onclick = () => modal.classList.remove('active');

      const tabDaily = document.getElementById('tab-btn-daily');
      if (tabDaily) tabDaily.onclick = () => { currentTab = 'daily'; renderModalContent(); };

      const tabLevels = document.getElementById('tab-btn-levels');
      if (tabLevels) tabLevels.onclick = () => { currentTab = 'levels'; renderModalContent(); };

      if (currentTab === 'daily') {
        const b = document.getElementById('btn-play-daily');
        if (b) {
          b.onclick = () => {
            modal.classList.remove('active');
            startDailyChallenge(daily);
          };
        }
        const bReshuffle = document.getElementById('btn-play-daily-reshuffle');
        if (bReshuffle) {
          bReshuffle.onclick = () => {
            modal.classList.remove('active');
            startDailyChallenge(null, true);
          };
        }
      } else {
        modal.querySelectorAll('.level-pill-btn').forEach(btn => {
          btn.onclick = () => {
            currentLvlIdx = parseInt(btn.dataset.lvl, 10);
            renderModalContent();
          };
        });

        modal.querySelectorAll('.btn-play-level-puzzle').forEach(btn => {
          btn.onclick = () => {
            const pid = btn.dataset.pid;
            const p = activeLvlData.puzzles.find(x => x.id === pid);
            if (p) {
              modal.classList.remove('active');
              startPuzzle(p);
            }
          };
        });
      }
    };

    renderModalContent();
    modal.classList.add('active');
  }

  function showDailyVictoryModal(daily, streakRec) {
    let modal = document.getElementById('puzzle-victory-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'puzzle-victory-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    const streakCount = (streakRec && streakRec.streak) ? streakRec.streak : 1;

    modal.innerHTML = `
      <div class="modal-card" style="text-align:center; border-color: var(--color-gold);">
        <div style="font-size:52px; margin-bottom:8px;">🎉 🏆 👑</div>
        <h3 class="modal-title" style="justify-content:center; color:var(--color-gold); font-size:24px;">¡¡RETO DIARIO SUPERADO!!</h3>
        <p style="color:#fff; font-size:16px; margin:12px 0;">
          ¡Has ganado la partida con las piezas revueltas y conseguido el Jaque Mate! ⚔️
        </p>
        <div style="background:#243340; border-radius:10px; padding:12px; margin: 14px 0; border: 1px solid var(--color-gold);">
          <div style="color:#f1c40f; font-size:18px; font-weight:800;">🔥 ¡Racha del Reto Diario!</div>
          <div style="color:#2ecc71; font-size:22px; font-weight:900; margin-top:4px;">${streakCount} día(s) consecutivos</div>
        </div>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:18px;">
          <button id="btn-daily-reshuffle" class="btn btn-warning" style="font-size:14px; padding:10px 16px;">🎲 Otra Partida Revuelta</button>
          <button id="btn-daily-puzzles" class="btn btn-primary" style="font-size:14px; padding:10px 16px;">📋 Ver Problemas</button>
          <button id="btn-daily-normal" class="btn btn-success" style="font-size:14px; padding:10px 16px;">🏁 Menú Principal</button>
        </div>
      </div>
    `;

    modal.classList.add('active');

    const bReshuffle = document.getElementById('btn-daily-reshuffle');
    if (bReshuffle) {
      bReshuffle.onclick = () => {
        modal.classList.remove('active');
        startDailyChallenge(null, true);
      };
    }

    const bPuzzles = document.getElementById('btn-daily-puzzles');
    if (bPuzzles) {
      bPuzzles.onclick = () => {
        modal.classList.remove('active');
        exitDailyChallengeMode();
        openPuzzlesModal();
      };
    }

    const bNormal = document.getElementById('btn-daily-normal');
    if (bNormal) {
      bNormal.onclick = () => {
        modal.classList.remove('active');
        exitDailyChallengeMode();
        startNewGame();
      };
    }
  }

  function showPuzzleVictoryModal(puzzle, streakRec) {
    let modal = document.getElementById('puzzle-victory-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'puzzle-victory-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    let extraStreakHtml = '';
    if (streakRec) {
      extraStreakHtml = `
        <div style="background:#243340; border-radius:8px; padding:10px; margin: 12px 0;">
          <strong style="color:#f1c40f;">🔥 ¡Racha del Reto Diario: ${streakRec.streak} días consecutivos!</strong>
        </div>
      `;
    }

    modal.innerHTML = `
      <div class="modal-card" style="text-align:center; border-color: #2ecc71;">
        <div style="font-size:46px;">⭐ 🏆 👑</div>
        <h3 class="modal-title" style="justify-content:center; color:#2ecc71; font-size:22px;">¡PROBLEMA RESUELTO!</h3>
        <p style="color:#fff; font-size:15px; margin:10px 0;">
          ¡Has encontrado el Jaque Mate perfecto en <strong>${puzzle.title}</strong>!
        </p>
        ${extraStreakHtml}
        <div style="display:flex; gap:10px; justify-content:center; margin-top:16px;">
          <button id="btn-vic-more" class="btn btn-primary">📋 Más Problemas</button>
          <button id="btn-vic-play" class="btn btn-success">⚔️ Partida Normal</button>
        </div>
      </div>
    `;

    modal.classList.add('active');

    const vicMore = document.getElementById('btn-vic-more');
    if (vicMore) vicMore.onclick = () => {
      modal.classList.remove('active');
      openPuzzlesModal();
    };

    const vicPlay = document.getElementById('btn-vic-play');
    if (vicPlay) vicPlay.onclick = () => {
      modal.classList.remove('active');
      exitPuzzleMode();
      startNewGame();
    };
  }

  // ===== Capturas y Tarjetas de Jugador =====
  function updateCapturedPieces() {
    const fullWhite = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
    const fullBlack = { p: 8, n: 2, b: 2, r: 2, q: 1 };

    for (let sq = 0; sq < 64; sq++) {
      const p = engine.board[sq];
      if (p) {
        if (fullWhite[p] !== undefined) fullWhite[p]--;
        if (fullBlack[p] !== undefined) fullBlack[p]--;
      }
    }

    let whiteCapturedHtml = '';
    for (const p in fullBlack) {
      for (let i = 0; i < fullBlack[p]; i++) {
        whiteCapturedHtml += `<span style="width:20px; height:20px; display:inline-block;">${(typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(p) : getPieceGlyph(p))}</span>`;
      }
    }
    if (whiteCapturedEl) whiteCapturedEl.innerHTML = whiteCapturedHtml;

    let blackCapturedHtml = '';
    for (const p in fullWhite) {
      for (let i = 0; i < fullWhite[p]; i++) {
        blackCapturedHtml += `<span style="width:20px; height:20px; display:inline-block;">${(typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(p) : getPieceGlyph(p))}</span>`;
      }
    }
    if (blackCapturedEl) blackCapturedEl.innerHTML = blackCapturedHtml;
  }

  function updatePlayerCards() {
    if (!whitePlayerCard || !blackPlayerCard) return;
    if (engine.turn === 'w') {
      whitePlayerCard.classList.add('active-turn');
      blackPlayerCard.classList.remove('active-turn');
    } else {
      blackPlayerCard.classList.add('active-turn');
      whitePlayerCard.classList.remove('active-turn');
    }
  }

  function renderHistoryLog() {
    if (!movesLog) return;
    movesLog.innerHTML = '';
    const moves = engine.history;
    for (let i = 0; i < moves.length; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const wMove = moves[i].move;
      const bMove = moves[i + 1] ? moves[i + 1].move : null;

      const row = document.createElement('div');
      row.style.display = 'contents';

      const numEl = document.createElement('span');
      numEl.style.color = '#7f8c8d';
      numEl.textContent = `${moveNum}.`;

      const wEl = document.createElement('span');
      const wCoord = `${ChessEngine.indexToSquare(wMove.from)}→${ChessEngine.indexToSquare(wMove.to)}`;
      wEl.textContent = wMove.san || wCoord;
      wEl.title = `${ChessEngine.indexToSquare(wMove.from)} a ${ChessEngine.indexToSquare(wMove.to)}`;

      const bEl = document.createElement('span');
      if (bMove) {
        const bCoord = `${ChessEngine.indexToSquare(bMove.from)}→${ChessEngine.indexToSquare(bMove.to)}`;
        bEl.textContent = bMove.san || bCoord;
        bEl.title = `${ChessEngine.indexToSquare(bMove.from)} a ${ChessEngine.indexToSquare(bMove.to)}`;
      } else {
        bEl.textContent = '';
      }

      row.appendChild(numEl);
      row.appendChild(wEl);
      row.appendChild(bEl);
      movesLog.appendChild(row);
    }
    movesLog.scrollTop = movesLog.scrollHeight;
  }

  // ===== Modo 3: Colocación Libre (Custom Placement) =====
  function enterCustomPlacementMode() {
    isPlacementPhase = true;
    engine = new ChessEngine('custom_placement');
    engine.clearBoard();

    playerPlacementInventory = { ...PLACEMENT_INVENTORY_DEFAULT };
    selectedPlacementPiece = 'K';

    if (placementPanel) placementPanel.classList.add('active');
    renderPlacementTray();
    renderBoard();

    updateStatus('Modo Colocación Libre: ¡Coloca tus piezas en las 3 primeras filas del tablero!');
    setCompanionSpeech('cheering', '¡Aquí mandas tú! Elige una pieza de tu reserva y colócala en las filas 1, 2 o 3. (Al pulsar Empezar Batalla, la máquina colocará su ejército rival automáticamente).');
  }

  function exitCustomPlacementMode() {
    isPlacementPhase = false;
    if (placementPanel) placementPanel.classList.remove('active');
  }

  function renderPlacementTray() {
    if (!pieceTray) return;
    pieceTray.innerHTML = '';
    const piecesOrder = ['K', 'Q', 'R', 'B', 'N', 'P'];

    piecesOrder.forEach(p => {
      const count = playerPlacementInventory[p];
      const item = document.createElement('div');
      item.className = `tray-item ${selectedPlacementPiece === p ? 'selected' : ''}`;
      item.innerHTML = `
        <span class="piece-glyph" style="width:30px; height:30px; display:inline-block;">${(typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(p) : getPieceGlyph(p))}</span>
        <span class="piece-count">x${count}</span>
      `;

      item.onclick = () => {
        sounds.playClick();
        selectedPlacementPiece = p;
        renderPlacementTray();
      };

      pieceTray.appendChild(item);
    });
  }

  function handleCustomPlacementClick(sqIdx) {
    const rank = Math.floor(sqIdx / 8);

    if (rank < 5) {
      setCompanionSpeech('thinking', '¡Esa es la mitad enemiga del tablero! Coloca tus piezas en tus 3 filas (filas 1, 2 y 3).');
      return;
    }

    const currentPiece = engine.board[sqIdx];

    if (currentPiece) {
      if (playerPlacementInventory[currentPiece] !== undefined) {
        playerPlacementInventory[currentPiece]++;
      }
      engine.board[sqIdx] = null;
      sounds.playClick();
    }

    if (selectedPlacementPiece && playerPlacementInventory[selectedPlacementPiece] > 0) {
      engine.board[sqIdx] = selectedPlacementPiece;
      playerPlacementInventory[selectedPlacementPiece]--;
      sounds.playMove();
    }

    renderPlacementTray();
    renderBoard();
  }

  if (btnRandomPlacement) {
    btnRandomPlacement.addEventListener('click', () => {
      sounds.playClick();
      engine.clearBoard();

      placeRandomArmy('w', [56, 57, 58, 59, 60, 61, 62, 63, 48, 49, 50, 51, 52, 53, 54, 55]);
      placeRandomArmy('b', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);

      playerPlacementInventory = { K: 0, Q: 0, R: 0, B: 0, N: 0, P: 0 };
      renderPlacementTray();
      renderBoard();
      setCompanionSpeech('cheering', '¡Tablero colocado al azar con éxito! ¡Listo para la contienda!');
    });
  }

  if (btnClearPlacement) {
    btnClearPlacement.addEventListener('click', () => {
      sounds.playClick();
      engine.clearBoard();
      playerPlacementInventory = { ...PLACEMENT_INVENTORY_DEFAULT };
      renderPlacementTray();
      renderBoard();
    });
  }

  if (btnStartCustomBattle) {
    btnStartCustomBattle.addEventListener('click', () => {
      const blackKing = engine.findKing('b');
      if (blackKing === -1) {
        placeRandomArmy('b', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
      }

      const val = engine.startCustomGame();
      if (!val.valid) {
        sounds.playClick();
        setCompanionSpeech('shocked', `⚠️ ${val.message}`);
        return;
      }

      sounds.playVictory();
      isPlacementPhase = false;
      currentGameInitialFen = engine.getFen ? engine.getFen() : engine.toFen();
      if (placementPanel) placementPanel.classList.remove('active');
      renderBoard();
      updateStatus('¡Comienza la batalla con tu formación personalizada!');
      setCompanionSpeech('cheering', '¡A LA BATALLA! ¡Tus tropas ocupan sus posiciones!');
    });
  }

  function placeRandomArmy(color, squaresArray) {
    const isW = color === 'w';
    const pieces = [
      isW ? 'K' : 'k',
      isW ? 'Q' : 'q',
      isW ? 'R' : 'r', isW ? 'R' : 'r',
      isW ? 'B' : 'b', isW ? 'B' : 'b',
      isW ? 'N' : 'n', isW ? 'N' : 'n',
      isW ? 'P' : 'p', isW ? 'P' : 'p', isW ? 'P' : 'p', isW ? 'P' : 'p',
      isW ? 'P' : 'p', isW ? 'P' : 'p', isW ? 'P' : 'p', isW ? 'P' : 'p'
    ];

    const shuffledSquares = [...squaresArray].sort(() => Math.random() - 0.5);

    pieces.forEach((p, idx) => {
      engine.board[shuffledSquares[idx]] = p;
    });
  }

  // ===== Modal de Coronación con SVG =====
  function showPromotionModal() {
    let modal = document.getElementById('promo-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'promo-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    const isWhite = (engine.turn === 'w');
    const qChar = isWhite ? 'Q' : 'q';
    const rChar = isWhite ? 'R' : 'r';
    const bChar = isWhite ? 'B' : 'b';
    const nChar = isWhite ? 'N' : 'n';

    const qSvg = typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(qChar) : (isWhite ? '♕' : '♛');
    const rSvg = typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(rChar) : (isWhite ? '♖' : '♜');
    const bSvg = typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(bChar) : (isWhite ? '♗' : '♝');
    const nSvg = typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(nChar) : (isWhite ? '♘' : '♞');

    modal.innerHTML = `
      <div class="modal-card" style="text-align:center; position:relative; max-width:360px;">
        <button id="btn-close-promo-x" class="academy-close-x" style="width:30px; height:30px; font-size:16px; top:12px; right:12px;" title="Cancelar coronación">✕</button>
        <h3 class="modal-title" style="justify-content:center;">👑 ¡CORONACIÓN DE PEÓN!</h3>
        <p style="color:#bdc3c7; font-size:13px; margin:8px 0 14px;">Elige la pieza en la que deseas transformar tu peón ${isWhite ? 'blanco' : 'negro'}:</p>
        <div class="promo-choices">
          <button class="btn-promo-choice" data-piece="Q" title="Dama / Reina" style="width:60px; height:60px; padding:6px;">${qSvg}</button>
          <button class="btn-promo-choice" data-piece="R" title="Torre" style="width:60px; height:60px; padding:6px;">${rSvg}</button>
          <button class="btn-promo-choice" data-piece="B" title="Alfil" style="width:60px; height:60px; padding:6px;">${bSvg}</button>
          <button class="btn-promo-choice" data-piece="N" title="Caballo" style="width:60px; height:60px; padding:6px;">${nSvg}</button>
        </div>
        <button id="btn-cancel-promo" class="btn btn-secondary" style="margin:16px auto 0; font-size:12px; padding:8px 16px;">
          ✕ Cancelar Movimiento
        </button>
      </div>
    `;

    modal.classList.add('active');

    const cancelPromotion = () => {
      modal.classList.remove('active');
      pendingPromotion = null;
      selectedSquare = null;
      legalMovesForSelected = [];
      renderBoard();
    };

    const cancelBtn = document.getElementById('btn-cancel-promo');
    if (cancelBtn) cancelBtn.onclick = cancelPromotion;
    const closeX = document.getElementById('btn-close-promo-x');
    if (closeX) closeX.onclick = cancelPromotion;

    modal.querySelectorAll('.btn-promo-choice').forEach(btn => {
      btn.onclick = () => {
        const chosen = btn.dataset.piece;
        modal.classList.remove('active');
        if (pendingPromotion) {
          const move = {
            from: pendingPromotion.from,
            to: pendingPromotion.to,
            promotion: chosen
          };
          pendingPromotion = null;
          executeMove(move);
        }
      };
    });
  }

  // ===== Modal de Fin de Partida =====
  function showGameOverModal(title, reason, lastGameRecord) {
    let modal = document.getElementById('gameover-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'gameover-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    const won = engine.gameResult === playerColor;

    modal.innerHTML = `
      <div class="modal-card" style="text-align:center; max-width: 480px;">
        <div class="gameover-stickman-avatar">
          ${KingStickman.getStickmanSvg(won ? 'cheering' : 'shocked', 120)}
        </div>
        <h3 class="modal-title" style="justify-content:center; font-size: 20px;">${title}</h3>
        <p class="gameover-message">${reason}</p>
        <div class="gameover-actions" style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center;">
          <button id="btn-modal-rematch" class="btn btn-success">🔄 Nueva Partida</button>
          <button id="btn-modal-replay" class="btn btn-secondary" style="background:#8e44ad; color:#fff;">📜 Repasar Partida</button>
          <button id="btn-modal-puzzles" class="btn btn-primary">🧩 Problemas</button>
          <button id="btn-modal-academy" class="btn btn-warning">🎓 Academia</button>
        </div>
      </div>
    `;

    modal.classList.add('active');

    const rematchBtn = document.getElementById('btn-modal-rematch');
    if (rematchBtn) rematchBtn.onclick = () => {
      modal.classList.remove('active');
      startNewGame();
    };

    const replayBtn = document.getElementById('btn-modal-replay');
    if (replayBtn) replayBtn.onclick = () => {
      modal.classList.remove('active');
      if (lastGameRecord) openInteractiveReplay(lastGameRecord);
    };

    const puzzlesBtn = document.getElementById('btn-modal-puzzles');
    if (puzzlesBtn) puzzlesBtn.onclick = () => {
      modal.classList.remove('active');
      openPuzzlesModal();
    };

    const academyBtn = document.getElementById('btn-modal-academy');
    if (academyBtn) academyBtn.onclick = () => {
      modal.classList.remove('active');
      stickmanAcademy.openAcademy();
    };
  }

  // ===== Modal de Configuración de Mes de Cumpleaños =====
  function openBirthdayConfigModal() {
    let modal = document.getElementById('birthday-config-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'birthday-config-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    const curProf = ageSystem.profile;
    let monthsOptions = '';
    AgeSystem.MONTH_NAMES.forEach((name, idx) => {
      const monthNum = idx + 1;
      monthsOptions += `<option value="${monthNum}" ${curProf.birthMonth === monthNum ? 'selected' : ''}>${name}</option>`;
    });

    modal.innerHTML = `
      <div class="modal-card" style="max-width: 420px;">
        <h3 class="modal-title">📅 Mes de tu Cumpleaños</h3>
        <p style="color:#bdc3c7; font-size:13px; margin-bottom:14px;">
          Dinos en qué mes naciste. Cuando llegue ese mes, el juego <strong>sumará automáticamente 1 año más a tu edad</strong> y lo celebraremos con confeti.
        </p>

        <div class="form-group">
          <label class="form-label">Elige el mes de tu cumpleaños:</label>
          <select id="select-birth-month" class="form-input">${monthsOptions}</select>
        </div>

        <div class="form-group">
          <label class="form-label">Día del mes (opcional):</label>
          <input type="number" id="input-birth-day" class="form-input" min="1" max="31" value="${curProf.birthDay || 1}" />
        </div>

        <div style="display:flex; gap:10px; margin-top:16px;">
          <button id="btn-save-birthday" class="btn btn-success" style="flex:1;">Guardar Mes</button>
          <button id="btn-cancel-birthday" class="btn btn-secondary">Cerrar</button>
        </div>
      </div>
    `;

    modal.classList.add('active');

    const saveBtn = document.getElementById('btn-save-birthday');
    if (saveBtn) {
      saveBtn.onclick = () => {
        const monthVal = parseInt(document.getElementById('select-birth-month').value, 10) || 1;
        const dayVal = parseInt(document.getElementById('input-birth-day').value, 10) || 1;

        ageSystem.profile.birthMonth = monthVal;
        ageSystem.profile.birthDay = dayVal;
        ageSystem.saveProfile();

        sounds.playVictory();
        modal.classList.remove('active');
        const monthName = AgeSystem.MONTH_NAMES[monthVal - 1];
        setCompanionSpeech('cheering', `🎉 ¡Guardado! Tu cumpleaños es en ${monthName}. ¡Cuando llegue el mes sumaremos automáticamente un año más a tu edad!`);
      };
    }

    const cancelBtn = document.getElementById('btn-cancel-birthday');
    if (cancelBtn) cancelBtn.onclick = () => modal.classList.remove('active');
  }

  // Comprobar cumpleaños al abrir la web
  function checkBirthdayOnLoad() {
    const celebration = ageSystem.checkBirthdayCelebration();
    if (celebration.isBirthday) {
      setTimeout(() => {
        sounds.playVictory();
        triggerConfetti();

        let bModal = document.getElementById('birthday-modal');
        if (!bModal) {
          bModal = document.createElement('div');
          bModal.id = 'birthday-modal';
          bModal.className = 'custom-modal-overlay active';
          document.body.appendChild(bModal);
        }

        bModal.innerHTML = `
          <div class="modal-card" style="text-align:center; border-color: #f1c40f;">
            <div style="font-size: 50px;">🎂 🎉 👑</div>
            <h2 class="modal-title" style="justify-content:center; color:#f1c40f; font-size:22px;">¡¡¡FELIZ CUMPLEAÑOS!!!</h2>
            <p style="color:#fff; font-size:16px; margin: 14px 0;">
              ¡El Rey Stickman se une a tu fiesta!
              <br>¡Has cumplido <strong>${celebration.newAge} años</strong> en ${celebration.monthName}!
            </p>
            <div style="background:#243340; border-radius:8px; padding:12px; margin-bottom:16px;">
              <span style="color:#a8e6cf; font-weight:700;">
                Tu edad se ha actualizado automáticamente a ${celebration.newAge} años y tus rivales han subido de nivel.
              </span>
            </div>
            <button id="btn-birthday-close" class="btn btn-warning" style="margin:0 auto; font-size:14px; padding:10px 20px;">
              ¡A celebrar jugando al ajedrez! 🚀
            </button>
          </div>
        `;

        const bClose = document.getElementById('btn-birthday-close');
        if (bClose) {
          bClose.onclick = () => {
            bModal.classList.remove('active');
            if (ageSelect) ageSelect.value = String(celebration.newAge);
            currentDifficulty = ageSystem.getEffectiveLevel();
            if (difficultySelect) difficultySelect.value = currentDifficulty;
          };
        }
      }, 800);
    }
  }

  // ===== Ayudantes y Animaciones =====
  function setCompanionSpeech(mood, text) {
    renderCompanion(mood);
    if (companionText) companionText.textContent = text;
  }

  function renderCompanion(mood) {
    if (companionAvatar) {
      companionAvatar.innerHTML = KingStickman.getStickmanSvg(mood, 80);
    }
  }

  function updateStatus(text) {
    if (statusMessage) statusMessage.textContent = text;
  }

  function highlightHint(from, to) {
    if (!boardEl) return;
    const squares = boardEl.children;
    for (const sq of squares) {
      const idx = parseInt(sq.dataset.idx, 10);
      if (idx === from) sq.classList.add('highlight-from');
      if (idx === to) sq.classList.add('highlight-target');
    }
    setTimeout(() => {
      for (const sq of squares) {
        sq.classList.remove('highlight-from', 'highlight-target');
      }
    }, 2500);
  }

  function getPieceName(piece) {
    if (!piece) return '';
    const map = {
      P: 'Peón', N: 'Caballo', B: 'Alfil', R: 'Torre', Q: 'Dama', K: 'Rey',
      p: 'Peón', n: 'Caballo', b: 'Alfil', r: 'Torre', q: 'Dama', k: 'Rey'
    };
    return map[piece] || 'Pieza';
  }

  function getPieceGlyph(piece) {
    const glyphs = {
      P: '♙', R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔',
      p: '♟', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚'
    };
    return glyphs[piece] || '';
  }

  // Efecto de Confeti con Canvas procedural
  function triggerConfetti() {
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-container';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const particles = [];
    const colors = ['#f1c40f', '#e74c3c', '#2ecc71', '#3498db', '#9b59b6', '#ffffff'];

    for (let i = 0; i < 90; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        r: Math.random() * 6 + 4,
        d: Math.random() * 90,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.random() * 10 - 10,
        tiltAngleInc: Math.random() * 0.07 + 0.05,
        tiltAngle: 0
      });
    }

    let animationFrame;
    let frames = 0;

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.tiltAngle += p.tiltAngleInc;
        p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2;
        p.x += Math.sin(p.d);
        p.tilt = Math.sin(p.tiltAngle) * 15;

        ctx.beginPath();
        ctx.lineWidth = p.r / 2;
        ctx.strokeStyle = p.color;
        ctx.moveTo(p.x + p.tilt + p.r / 4, p.y);
        ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 4);
        ctx.stroke();
      });

      frames++;
      if (frames < 200) {
        animationFrame = requestAnimationFrame(draw);
      } else {
        cancelAnimationFrame(animationFrame);
        canvas.remove();
      }
    }

    draw();
  }

  // ===== GESTIÓN DE PERFILES Y REPASO DE PARTIDAS =====

  function updateProfileTopBadge() {
    if (!profileSystem) return;
    const prof = profileSystem.getActiveProfile();
    if (prof) {
      if (profileAvatarTop) profileAvatarTop.textContent = prof.avatar || '👑';
      if (profileNameTop) profileNameTop.textContent = prof.name || 'Leo';
      const profileAgeTop = document.getElementById('profile-age-top');
      if (profileAgeTop) {
        profileAgeTop.textContent = prof.age ? `${prof.age} años` : '';
      }
      if (ageSelect && prof.age) {
        ageSelect.value = String(prof.age);
      }
      const ageLabel = document.querySelector('label[for="age-select"]');
      if (ageLabel) {
        ageLabel.textContent = `🎂 Edad (${prof.name || 'Perfil'}):`;
      }
    }
  }

  function openProfileModal() {
    if (!profileSystem) return;
    let modal = document.getElementById('profile-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'profile-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    const profiles = profileSystem.getAllProfiles();
    const activeProf = profileSystem.getActiveProfile();
    const canDelete = profiles.length > 1;

    let profilesHtml = '';
    profiles.forEach(p => {
      const isActive = (p.id === activeProf.id);
      const gamesCount = (p.history && Array.isArray(p.history)) ? p.history.length : 0;
      const safeName = escapeHtml(p.name);
      profilesHtml += `
        <div class="profile-card-item ${isActive ? 'active' : ''}" data-id="${p.id}">
          <button class="btn-profile-delete ${canDelete ? '' : 'disabled'}" data-id="${p.id}" data-name="${safeName}" data-avatar="${p.avatar || '👑'}" data-games="${gamesCount}" title="${canDelete ? `Borrar perfil de ${safeName}` : 'No puedes borrar el único perfil activo'}">🗑️</button>
          <div class="profile-avatar-big">${p.avatar || '👑'}</div>
          <div class="profile-name-text">${safeName}</div>
          <div class="profile-info-pill" style="gap:4px; flex-wrap:wrap; justify-content:center;">
            <span>🎂</span>
            <select class="profile-card-age-select" data-id="${p.id}" title="Cambiar edad de ${safeName}">
              ${[4,5,6,7,8,9,10,11,12,13,14,15,16,18].map(a => `<option value="${a}" ${a === p.age ? 'selected' : ''}>${a} años</option>`).join('')}
            </select>
            <span>• ${gamesCount} partidas</span>
          </div>
          ${isActive ? '<span style="font-size:10px; background:var(--color-gold); color:#1a252f; font-weight:800; padding:2px 8px; border-radius:10px;">EN USO</span>' : `<button class="btn btn-secondary btn-switch-prof" data-id="${p.id}" style="font-size:11px; padding:4px 8px;">Seleccionar</button>`}
        </div>
      `;
    });

    modal.innerHTML = `
      <div class="profile-modal-card">
        <button id="btn-close-profile-modal" class="academy-close-x" title="Cerrar">✕</button>
        <h2 style="font-size:20px; color:#fff; margin-bottom:6px; display:flex; align-items:center; gap:8px;">
          👤 PERFILES DE JUGADORES
        </h2>
        <p style="color:#bdc3c7; font-size:13px; margin-bottom:14px;">
          Elige tu perfil para no mezclar tus partidas, edad, cumpleaños ni problemas resueltos con otra persona. ¡Sin contraseñas!
        </p>

        <div class="profiles-grid">${profilesHtml}</div>

        <div style="border-top:1px solid #34495e; padding-top:16px; margin-top:10px;">
          <h3 style="color:var(--color-gold); font-size:15px; margin-bottom:10px;">➕ Crear Nuevo Perfil</h3>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
            <div class="form-group">
              <label class="form-label">Nombre del Jugador:</label>
              <input type="text" id="new-profile-name" class="form-input" placeholder="Ej: Leo, Mamá, Papá..." maxlength="15" />
            </div>
            <div class="form-group">
              <label class="form-label">Edad:</label>
              <select id="new-profile-age" class="form-input">
                ${[4,5,6,7,8,9,10,11,12,13,14,15,16,18].map(a => `<option value="${a}" ${a === 8 ? 'selected' : ''}>${a} años</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="form-group" style="margin-top:8px;">
            <label class="form-label">Elige tu Emoji de Avatar:</label>
            <div class="avatar-selector-row" id="avatar-selector-row">
              ${ProfileSystem.AVATARS.map((av, idx) => `<button type="button" class="avatar-btn ${idx === 0 ? 'selected' : ''}" data-av="${av}">${av}</button>`).join('')}
            </div>
          </div>

          <div class="form-group" style="margin-top:8px;">
            <label class="form-label">Mes de Cumpleaños:</label>
            <select id="new-profile-month" class="form-input">
              ${AgeSystem.MONTH_NAMES.map((m, i) => `<option value="${i+1}" ${i === 9 ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>

          <button id="btn-create-profile-submit" class="btn btn-success btn-full" style="margin-top:12px; padding:10px;">
            ✨ Guardar y Empezar a Jugar con este Perfil
          </button>
        </div>
      </div>
    `;

    modal.classList.add('active');

    // Eventos
    const closeBtn = document.getElementById('btn-close-profile-modal');
    if (closeBtn) closeBtn.onclick = () => modal.classList.remove('active');

    // Borrar perfil con 2 confirmaciones
    modal.querySelectorAll('.btn-profile-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        const name = btn.dataset.name;
        const avatar = btn.dataset.avatar;
        const games = parseInt(btn.dataset.games, 10) || 0;

        if (profiles.length <= 1) {
          alert('⚠️ No puedes borrar este perfil porque es el único que existe. Si quieres eliminarlo, crea primero otro perfil.');
          return;
        }

        showDeleteConfirmationTwoSteps(id, name, avatar, games);
      });
    });

    // Cambiar edad de cualquier perfil directamente en la ficha del perfil
    modal.querySelectorAll('.profile-card-age-select').forEach(sel => {
      sel.addEventListener('click', (e) => e.stopPropagation());
      sel.addEventListener('change', (e) => {
        e.stopPropagation();
        const targetId = sel.dataset.id;
        const newAge = parseInt(sel.value, 10) || 8;
        const targetProf = profiles.find(pr => pr.id === targetId);
        if (targetProf) {
          targetProf.age = newAge;
          profileSystem.saveAll();
          if (targetId === activeProf.id) {
            if (ageSystem && ageSystem.profile) {
              ageSystem.profile.age = newAge;
              ageSystem.saveProfile();
            }
            if (ageSelect) ageSelect.value = String(newAge);
            const newLvl = ageSystem.getEffectiveLevel();
            currentDifficulty = newLvl;
            if (difficultySelect) difficultySelect.value = String(newLvl);
            updateProfileTopBadge();
            updateSavedModesIndicator();
          }
          sounds.playVictory();
          setCompanionSpeech('cheering', `🎂 ¡Has actualizado la edad de ${escapeHtml(targetProf.name)} a ${newAge} años!`);
        }
      });
    });

    // Cambiar de perfil (evitando clic en el botón de borrar o en el selector de edad)
    modal.querySelectorAll('.btn-switch-prof, .profile-card-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.btn-profile-delete') || e.target.closest('.profile-card-age-select')) return;
        const id = el.dataset.id;
        if (id && id !== profileSystem.getActiveProfile().id) {
          sounds.playVictory();
          const prof = profileSystem.switchProfile(id);
          ageSystem.setProfile(prof);
          loadPersistedSettings();
          modal.classList.remove('active');
          setCompanionSpeech('happy', `¡Hola ${prof.name}! Has cambiado a tu perfil (${prof.age} años). ¡A por todas!`);
          const restored = restoreOngoingGameProcessIfAvailable();
          if (!restored) {
            startNewGame();
          }
        }
      });
    });

    // Selector de avatar
    let selectedAvatar = ProfileSystem.AVATARS[0];
    modal.querySelectorAll('.avatar-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        modal.querySelectorAll('.avatar-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        selectedAvatar = btn.dataset.av;
      };
    });

    // Guardar nuevo perfil
    const createBtn = document.getElementById('btn-create-profile-submit');
    if (createBtn) {
      createBtn.onclick = () => {
        const nameInput = document.getElementById('new-profile-name');
        const ageInput = document.getElementById('new-profile-age');
        const monthInput = document.getElementById('new-profile-month');

        const nameVal = (nameInput.value || '').trim();
        if (!nameVal) {
          alert('Por favor, introduce un nombre para el perfil.');
          nameInput.focus();
          return;
        }

        const ageVal = parseInt(ageInput.value, 10) || 8;
        const monthVal = parseInt(monthInput.value, 10) || 1;

        sounds.playVictory();
        const created = profileSystem.createProfile(nameVal, selectedAvatar, ageVal, monthVal, 1);
        ageSystem.setProfile(created);
        loadPersistedSettings();
        modal.classList.remove('active');
        setCompanionSpeech('cheering', `🎉 ¡Bienvenido ${created.name}! Perfil creado con éxito. ¡A disfrutar del ajedrez!`);
        startNewGame();
      };
    }
  }

  // ===== SISTEMA DE BORRADO CON 2 CONFIRMACIONES =====
  function showDeleteConfirmationTwoSteps(targetId, targetName, targetAvatar, gamesCount) {
    const safeName = escapeHtml(targetName);
    let confirmOverlay = document.getElementById('profile-confirm-modal');
    if (!confirmOverlay) {
      confirmOverlay = document.createElement('div');
      confirmOverlay.id = 'profile-confirm-modal';
      confirmOverlay.className = 'custom-modal-overlay';
      confirmOverlay.style.zIndex = '99999';
      document.body.appendChild(confirmOverlay);
    }

    confirmOverlay.onclick = (e) => {
      if (e.target === confirmOverlay) {
        confirmOverlay.classList.remove('active');
      }
    };

    function renderStep1() {
      confirmOverlay.innerHTML = `
        <div class="profile-confirm-card step-1">
          <span class="confirm-step-badge step-1">⚠️ Confirmación 1 de 2</span>
          <span class="confirm-modal-icon">${targetAvatar || '👤'}</span>
          <div class="confirm-modal-title">¿Borrar el perfil de "${safeName}"?</div>
          <div class="confirm-modal-desc">
            Estás a punto de borrar el perfil de <strong>${safeName}</strong>.<br>
            Se perderán sus <strong>${gamesCount} partidas jugadas</strong> y sus estadísticas.
          </div>
          <div class="confirm-modal-actions">
            <button class="btn btn-secondary" id="btn-cancel-del-step1">❌ No, cancelar</button>
            <button class="btn btn-warning" id="btn-proceed-del-step2" style="background:#f39c12; color:#1a252f; font-weight:800;">
              Continuar al paso 2 ➡️
            </button>
          </div>
        </div>
      `;
      confirmOverlay.classList.add('active');

      const cancelBtn = document.getElementById('btn-cancel-del-step1');
      if (cancelBtn) cancelBtn.onclick = () => confirmOverlay.classList.remove('active');

      const proceedBtn = document.getElementById('btn-proceed-del-step2');
      if (proceedBtn) proceedBtn.onclick = () => renderStep2();
    }

    function renderStep2() {
      confirmOverlay.innerHTML = `
        <div class="profile-confirm-card step-2">
          <span class="confirm-step-badge step-2">🚨 Confirmación 2 de 2: ¡Definitiva!</span>
          <span class="confirm-modal-icon">⚠️🔥</span>
          <div class="confirm-modal-title" style="color:#ff6b6b;">¿Estás 100% seguro?</div>
          <div class="confirm-modal-desc">
            ¡CUIDADO! Esta acción <strong>NO se puede deshacer</strong>.<br>
            ¿Confirmas definitivamente que deseas eliminar para siempre a <strong>${safeName}</strong> de LeoLand Ajedrez?
          </div>
          <div class="confirm-modal-actions">
            <button class="btn btn-secondary" id="btn-cancel-del-step2">❌ No borrar, conservar perfil</button>
            <button class="btn btn-danger-confirm" id="btn-final-del-confirm">🗑️ SÍ, BORRAR DEFINITIVAMENTE</button>
          </div>
        </div>
      `;

      const cancelBtn = document.getElementById('btn-cancel-del-step2');
      if (cancelBtn) cancelBtn.onclick = () => confirmOverlay.classList.remove('active');

      const finalBtn = document.getElementById('btn-final-del-confirm');
      if (finalBtn) {
        finalBtn.onclick = () => {
          confirmOverlay.classList.remove('active');
          executeProfileDeletion(targetId, targetName);
        };
      }
    }

    renderStep1();
  }

  function executeProfileDeletion(targetId, targetName) {
    const wasActive = (profileSystem.getActiveProfile().id === targetId);
    const result = profileSystem.deleteProfile(targetId);

    if (result.success) {
      if (sounds && sounds.playCapture) sounds.playCapture();

      if (wasActive) {
        const newActive = profileSystem.getActiveProfile();
        ageSystem.setProfile(newActive);
        loadPersistedSettings();
        updatePlayerCardLabels();
        const restored = restoreOngoingGameProcessIfAvailable();
        if (!restored) {
          startNewGame();
        }
        setCompanionSpeech('thinking', `Has eliminado el perfil de ${targetName}. Ahora estás jugando como ${newActive.name}.`);
      } else {
        setCompanionSpeech('happy', `El perfil de ${targetName} se ha eliminado con éxito.`);
      }

      // Reabrir modal de perfiles con la lista actualizada
      openProfileModal();
    } else {
      alert(result.message || 'No se pudo borrar el perfil.');
    }
  }

  function openGameHistoryModal() {
    if (!profileSystem) return;
    let modal = document.getElementById('history-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'history-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    const history = profileSystem.getGameHistory();
    const stats = profileSystem.getStats();
    const prof = profileSystem.getActiveProfile();
    const safeProfName = escapeHtml(prof.name);

    let gamesHtml = '';
    if (history.length === 0) {
      gamesHtml = `
        <div style="text-align:center; padding:30px 10px; color:#bdc3c7;">
          <div style="font-size:42px; margin-bottom:10px;">♟️ 📜</div>
          <p style="font-size:15px; color:#fff; font-weight:700;">Aún no tienes partidas registradas en el perfil de ${safeProfName}.</p>
          <p style="font-size:13px; margin-top:6px;">¡Juega una partida contra la máquina o con un amigo y aquí podrás repasarlas jugada a jugada!</p>
          <button id="btn-hist-start-now" class="btn btn-success" style="margin:16px auto 0;">▶️ ¡Empezar una Partida Ahora!</button>
        </div>
      `;
    } else {
      history.forEach((g) => {
        const badgeClass = g.result === 'win' ? 'win' : (g.result === 'loss' ? 'loss' : 'draw');
        const badgeText = g.result === 'win' ? '🏆 Victoria' : (g.result === 'loss' ? '💀 Derrota' : '🤝 Tablas');
        const colorIcon = g.playerColor === 'w' ? '⚪ Blancas' : '⚫ Negras';
        const oppName = g.opponentMode === 'two_players' ? '👥 2 Jugadores' : `🤖 IA Nivel ${g.difficulty || 1}`;

        gamesHtml += `
          <div class="history-game-row">
            <div style="display:flex; align-items:center; gap:10px;">
              <span class="result-badge ${badgeClass}">${badgeText}</span>
              <div>
                <div style="font-size:13px; font-weight:700; color:#fff;">${oppName} • ${colorIcon}</div>
                <div style="font-size:11px; color:#95a5a6;">📅 ${g.date} • ${g.totalMoves || 0} jugadas</div>
              </div>
            </div>
            <button class="btn btn-primary btn-replay-game" data-gid="${g.id}" style="font-size:12px; padding:6px 12px;">
              ▶️ Repasar Partida
            </button>
          </div>
        `;
      });
    }

    modal.innerHTML = `
      <div class="history-modal-card">
        <button id="btn-close-history-modal" class="academy-close-x" title="Cerrar">✕</button>
        <h2 style="font-size:20px; color:#fff; margin-bottom:6px; display:flex; align-items:center; gap:8px;">
          📜 HISTORIAL DE PARTIDAS DE ${prof.avatar} ${escapeHtml(prof.name.toUpperCase())}
        </h2>
        <p style="color:#bdc3c7; font-size:13px; margin-bottom:14px;">
          Aquí se guardan automáticamente todas las partidas que juegues para que puedas repasarlas paso a paso.
        </p>

        <div class="history-stats-banner">
          <div>
            <div class="history-stat-number">${stats.total}</div>
            <div class="history-stat-label">Partidas</div>
          </div>
          <div>
            <div class="history-stat-number" style="color:#2ecc71;">${stats.wins}</div>
            <div class="history-stat-label">Victorias</div>
          </div>
          <div>
            <div class="history-stat-number" style="color:#e74c3c;">${stats.losses}</div>
            <div class="history-stat-label">Derrotas</div>
          </div>
          <div>
            <div class="history-stat-number" style="color:#3498db;">${stats.draws}</div>
            <div class="history-stat-label">Tablas</div>
          </div>
          <div>
            <div class="history-stat-number" style="color:#f1c40f;">${stats.winRate}%</div>
            <div class="history-stat-label">% Éxito</div>
          </div>
        </div>

        <div class="history-games-list">${gamesHtml}</div>
      </div>
    `;

    modal.classList.add('active');

    const closeBtn = document.getElementById('btn-close-history-modal');
    if (closeBtn) closeBtn.onclick = () => modal.classList.remove('active');

    const startNow = document.getElementById('btn-hist-start-now');
    if (startNow) {
      startNow.onclick = () => {
        modal.classList.remove('active');
        startNewGame();
      };
    }

    modal.querySelectorAll('.btn-replay-game').forEach(btn => {
      btn.onclick = () => {
        const gid = btn.dataset.gid;
        const game = history.find(item => item.id === gid);
        if (game) {
          modal.classList.remove('active');
          openInteractiveReplay(game);
        }
      };
    });
  }

  let replayAutoTimer = null;

  function openInteractiveReplay(game) {
    if (replayAutoTimer) {
      clearInterval(replayAutoTimer);
      replayAutoTimer = null;
    }

    let modal = document.getElementById('replay-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'replay-modal';
      modal.className = 'custom-modal-overlay active';
      document.body.appendChild(modal);
    }

    const totalSteps = (game.moves && Array.isArray(game.moves)) ? game.moves.length : 0;
    let currentStep = totalSteps;

    function getBoardStateAtStep(step) {
      const repEngine = new ChessEngine('normal');
      if (game.initialFen) {
        repEngine.loadFen(game.initialFen);
      } else {
        repEngine.resetToStandard();
      }
      for (let i = 0; i < step && i < totalSteps; i++) {
        const m = game.moves[i];
        repEngine.playMove({
          from: m.from,
          to: m.to,
          promotion: m.promotion || null
        });
      }
      return repEngine;
    }

    function renderReplayView() {
      const repEngine = getBoardStateAtStep(currentStep);
      const lastMove = currentStep > 0 ? game.moves[currentStep - 1] : null;

      const boardContainer = document.getElementById('replay-chessboard');
      if (boardContainer) {
        boardContainer.innerHTML = '';
        const isFlipped = (game.playerColor === 'b');

        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            const displayRank = isFlipped ? (7 - r) : r;
            const displayFile = isFlipped ? (7 - f) : f;
            const sqIdx = displayRank * 8 + displayFile;

            const sqDiv = document.createElement('div');
            const isDark = (displayRank + displayFile) % 2 === 1;
            sqDiv.className = `mini-sq ${isDark ? 'dark' : 'light'}`;

            if (lastMove) {
              if (sqIdx === lastMove.from) sqDiv.classList.add('highlight-from');
              if (sqIdx === lastMove.to) sqDiv.classList.add('highlight-target');
            }

            const piece = repEngine.board[sqIdx];
            if (piece) {
              const pieceEl = document.createElement('span');
              pieceEl.className = `chess-piece ${piece === piece.toUpperCase() ? 'white-piece' : 'black-piece'}`;
              pieceEl.innerHTML = (typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(piece) : getPieceGlyph(piece));
              sqDiv.appendChild(pieceEl);
            }

            boardContainer.appendChild(sqDiv);
          }
        }
      }

      // Comentario del Rey Stickman
      const commentEl = document.getElementById('replay-comment-text');
      if (commentEl) {
        if (currentStep === 0) {
          commentEl.textContent = 'Posición inicial de las piezas. ¡Comienza el repaso de la partida!';
        } else if (lastMove) {
          const moveNum = Math.floor((currentStep - 1) / 2) + 1;
          const isWhiteTurn = ((currentStep - 1) % 2 === 0);
          const turnColorName = isWhiteTurn ? 'Blancas' : 'Negras';
          const fromSq = ChessEngine.indexToSquare(lastMove.from);
          const toSq = ChessEngine.indexToSquare(lastMove.to);

          let actionText = `Jugada ${moveNum}: Las ${turnColorName} mueven de ${fromSq} a ${toSq}.`;
          if (repEngine.isCheck(repEngine.turn)) {
            actionText += ' ⚔️ ¡JAQUE AL REY!';
          }
          if (currentStep === totalSteps) {
            actionText += ` 🏁 Final de la partida: ${game.resultReason || ''}`;
          }
          commentEl.textContent = actionText;
        }
      }

      const stepCounter = document.getElementById('replay-step-counter');
      if (stepCounter) {
        stepCounter.textContent = `Jugada ${currentStep} de ${totalSteps}`;
      }

      modal.querySelectorAll('.replay-move-item').forEach(el => {
        const stepNum = parseInt(el.dataset.step, 10);
        if (stepNum === currentStep) {
          el.classList.add('current');
          el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } else {
          el.classList.remove('current');
        }
      });

      const btnFirst = document.getElementById('btn-rep-first');
      const btnPrev = document.getElementById('btn-rep-prev');
      const btnNext = document.getElementById('btn-rep-next');
      const btnLast = document.getElementById('btn-rep-last');

      if (btnFirst) btnFirst.disabled = (currentStep === 0);
      if (btnPrev) btnPrev.disabled = (currentStep === 0);
      if (btnNext) btnNext.disabled = (currentStep === totalSteps);
      if (btnLast) btnLast.disabled = (currentStep === totalSteps);
    }

    let movesListHtml = '';
    for (let i = 0; i < totalSteps; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const wM = game.moves[i];
      const bM = game.moves[i + 1];

      const wText = wM.san || `${ChessEngine.indexToSquare(wM.from)}→${ChessEngine.indexToSquare(wM.to)}`;
      const wTooltip = `${ChessEngine.indexToSquare(wM.from)} a ${ChessEngine.indexToSquare(wM.to)}`;
      movesListHtml += `<span style="color:#7f8c8d; font-weight:700;">${moveNum}.</span> `;
      movesListHtml += `<span class="replay-move-item" data-step="${i + 1}" title="${wTooltip}">${wText}</span> `;
      if (bM) {
        const bText = bM.san || `${ChessEngine.indexToSquare(bM.from)}→${ChessEngine.indexToSquare(bM.to)}`;
        const bTooltip = `${ChessEngine.indexToSquare(bM.from)} a ${ChessEngine.indexToSquare(bM.to)}`;
        movesListHtml += `<span class="replay-move-item" data-step="${i + 2}" title="${bTooltip}">${bText}</span> `;
      }
      movesListHtml += '<br>';
    }

    modal.innerHTML = `
      <div class="replay-modal-card">
        <button id="btn-close-replay-modal" class="academy-close-x" title="Cerrar">✕</button>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <h2 style="font-size:18px; color:#fff; display:flex; align-items:center; gap:8px; margin:0;">
            📜 REPASANDO PARTIDA (${game.date})
          </h2>
          <span class="result-badge ${game.result === 'win' ? 'win' : (game.result === 'loss' ? 'loss' : 'draw')}">
            ${game.result === 'win' ? '🏆 Victoria' : (game.result === 'loss' ? '💀 Derrota' : '🤝 Tablas')}
          </span>
        </div>

        <div class="replay-layout">
          <div class="replay-board-wrap">
            <div id="replay-chessboard" class="replay-chessboard"></div>

            <div class="replay-controls-bar">
              <button id="btn-rep-first" class="replay-ctrl-btn" title="Primera jugada">|◀</button>
              <button id="btn-rep-prev" class="replay-ctrl-btn" title="Jugada anterior">◀ Anterior</button>
              <button id="btn-rep-auto" class="replay-ctrl-btn" style="background:#27ae60;" title="Reproducir partida automáticamente">▶️ Auto</button>
              <button id="btn-rep-next" class="replay-ctrl-btn" title="Siguiente jugada">Siguiente ▶</button>
              <button id="btn-rep-last" class="replay-ctrl-btn" title="Última jugada">▶|</button>
            </div>
            <div id="replay-step-counter" style="font-size:12px; font-weight:800; color:var(--color-gold);">
              Jugada ${currentStep} de ${totalSteps}
            </div>
          </div>

          <div class="replay-sidebar-col">
            <div class="replay-comment-box">
              <div class="replay-comment-avatar">👑</div>
              <div id="replay-comment-text" class="replay-comment-text">
                Comentario del Rey Stickman sobre esta jugada...
              </div>
            </div>

            <div style="font-size:12px; color:#bdc3c7; font-weight:700;">Lista de Jugadas (pulsa cualquier jugada para saltar):</div>
            <div class="replay-moves-table">${movesListHtml || '<em>Sin jugadas registradas.</em>'}</div>

            <button id="btn-exit-replay" class="btn btn-warning btn-full" style="margin-top:auto;">
              ↩️ Volver al Tablero Principal
            </button>
          </div>
        </div>
      </div>
    `;

    modal.classList.add('active');
    renderReplayView();

    const closeBtn = document.getElementById('btn-close-replay-modal');
    const exitBtn = document.getElementById('btn-exit-replay');
    const cleanup = () => {
      if (replayAutoTimer) {
        clearInterval(replayAutoTimer);
        replayAutoTimer = null;
      }
      modal.classList.remove('active');
    };
    if (closeBtn) closeBtn.onclick = cleanup;
    if (exitBtn) exitBtn.onclick = cleanup;

    const btnFirst = document.getElementById('btn-rep-first');
    if (btnFirst) btnFirst.onclick = () => {
      currentStep = 0;
      sounds.playClick();
      renderReplayView();
    };

    const btnPrev = document.getElementById('btn-rep-prev');
    if (btnPrev) btnPrev.onclick = () => {
      if (currentStep > 0) {
        currentStep--;
        sounds.playClick();
        renderReplayView();
      }
    };

    const btnNext = document.getElementById('btn-rep-next');
    if (btnNext) btnNext.onclick = () => {
      if (currentStep < totalSteps) {
        currentStep++;
        sounds.playMove();
        renderReplayView();
      }
    };

    const btnLast = document.getElementById('btn-rep-last');
    if (btnLast) btnLast.onclick = () => {
      currentStep = totalSteps;
      sounds.playClick();
      renderReplayView();
    };

    const btnAuto = document.getElementById('btn-rep-auto');
    if (btnAuto) {
      btnAuto.onclick = () => {
        if (replayAutoTimer) {
          clearInterval(replayAutoTimer);
          replayAutoTimer = null;
          btnAuto.innerHTML = '▶️ Auto';
          btnAuto.style.background = '#27ae60';
        } else {
          if (currentStep >= totalSteps) currentStep = 0;
          btnAuto.innerHTML = '⏸️ Pausa';
          btnAuto.style.background = '#e67e22';
          renderReplayView();

          replayAutoTimer = setInterval(() => {
            if (currentStep < totalSteps) {
              currentStep++;
              sounds.playMove();
              renderReplayView();
            } else {
              clearInterval(replayAutoTimer);
              replayAutoTimer = null;
              btnAuto.innerHTML = '▶️ Auto';
              btnAuto.style.background = '#27ae60';
            }
          }, 1200);
        }
      };
    }

    modal.querySelectorAll('.replay-move-item').forEach(el => {
      el.onclick = () => {
        const stepNum = parseInt(el.dataset.step, 10);
        if (!isNaN(stepNum)) {
          currentStep = stepNum;
          sounds.playClick();
          renderReplayView();
        }
      };
    });
  }

  // Tema Invernal del Calendario de Adviento (Día 12)
  const btnXmasChess = document.getElementById('btn-xmas-chess');
  if (window.LeoAdvent && window.LeoAdvent.hasReward('chess_winter_theme')) {
    document.body.classList.add('theme-xmas');
    if (btnXmasChess) {
      btnXmasChess.style.display = '';
      btnXmasChess.addEventListener('click', () => {
        const on = document.body.classList.toggle('theme-xmas');
        btnXmasChess.textContent = on ? '🎄 Navidad: ON' : '🎄 Navidad: OFF';
      });
    }
  }
});
