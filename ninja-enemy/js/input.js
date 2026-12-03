// ============================================================================
// SISTEMA DE ENTRADA UNIFICADO: DETECCIÓN TÁCTIL + TECLADO + MANDO XBOX (GAMEPAD API)
// ============================================================================

const Input = (() => {
  // Estados separados por fuente para que nunca se pisen entre sí
  const keyHeld   = { left: false, right: false, up: false, down: false };
  const touchHeld = { left: false, right: false, up: false, down: false };
  const padHeld   = { left: false, right: false, up: false, down: false };

  // Estado combinado leído por Entities.updatePlayer
  const held = { left: false, right: false, up: false, down: false };

  let sprintTriggered = false;
  let lastTap = { dir: 0, time: 0 };
  let handlers = {};

  // Modos activos: 'touch' | 'keyboard' | 'gamepad'
  let activeMode = 'keyboard';
  let gamepadConnected = false;
  let gamepadName = '';
  let activePadIndex = null;

  // Seguimiento de flancos (edge detection) para botones y ejes del mando Xbox
  const prevPadButtons = {};
  let prevStickDirX = 0;
  let menuNavCooldown = 0;

  const DEADZONE = 0.28;

  function syncCombinedHeld() {
    held.left  = !!(keyHeld.left  || touchHeld.left  || padHeld.left);
    held.right = !!(keyHeld.right || touchHeld.right || padHeld.right);
    held.up    = !!(keyHeld.up    || touchHeld.up    || padHeld.up);
    held.down  = !!(keyHeld.down  || touchHeld.down  || padHeld.down);
  }

  function detectTouchPrimaryDevice() {
    if (typeof window === 'undefined') return false;
    const mqCoarseHoverNone = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const mqCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const hasTouchPoints = (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
    // Móviles y tablets tienen puntero principal "coarse"; portátiles táctiles con ratón arrancan en teclado hasta que se toque la pantalla
    return !!(mqCoarseHoverNone || (hasTouchPoints && mqCoarse));
  }

  function setInputMode(mode) {
    if (activeMode === mode && document.body && document.body.dataset && document.body.dataset.inputMode === mode) {
      return;
    }
    activeMode = mode;
    if (document.body && document.body.dataset) {
      document.body.dataset.inputMode = mode;
    }
    if (handlers.onInputModeChange) {
      handlers.onInputModeChange(mode, gamepadConnected, gamepadName);
    }
  }

  function getMode() {
    return activeMode;
  }

  function isGamepadConnected() {
    return gamepadConnected;
  }

  function bindActions(cbs) {
    handlers = cbs || {};
  }

  function consumeSprint() {
    const s = sprintTriggered;
    sprintTriggered = false;
    return s;
  }

  function registerHorizontalTap(sign) {
    if (!sign) return;
    const now = Date.now();
    if (lastTap.dir === sign && now - lastTap.time < 270) {
      sprintTriggered = true;
    }
    lastTap = { dir: sign, time: now };
  }

  // Vibración háptica Dual-Rumble para mandos Xbox compatibles
  function rumble(durationMs = 90, weakMagnitude = 0.35, strongMagnitude = 0.55) {
    if (activeMode !== 'gamepad' || typeof navigator === 'undefined' || !navigator.getGamepads) return;
    try {
      const pads = navigator.getGamepads();
      const gp = (activePadIndex !== null && pads[activePadIndex]) || pads[0];
      if (gp && gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
        gp.vibrationActuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
          strongMagnitude: Math.max(0, Math.min(1, strongMagnitude))
        }).catch(() => {});
      }
    } catch (_) {
      // Ignorar silenciosamente si el navegador no soporta vibración
    }
  }

  function isBtnPressed(gp, idx) {
    const b = gp && gp.buttons && gp.buttons[idx];
    if (!b) return false;
    return typeof b === 'object' ? (b.pressed || b.value > 0.5) : b > 0.5;
  }

  // Sondeo a 60 FPS del mando Xbox (Estándar W3C: A=0, B=1, X=2, Y=3, LB=4, RB=5, LT=6, RT=7, View=8, Menu=9, L3=10, DPad=12..15)
  function pollGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    let pads;
    try {
      pads = navigator.getGamepads();
    } catch (_) {
      return;
    }
    if (!pads) return;

    let gp = (activePadIndex !== null && pads[activePadIndex] && pads[activePadIndex].connected) ? pads[activePadIndex] : null;
    if (!gp) {
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) {
          gp = pads[i];
          activePadIndex = i;
          break;
        }
      }
    }

    if (!gp) {
      if (gamepadConnected) {
        gamepadConnected = false;
        gamepadName = '';
        padHeld.left = padHeld.right = padHeld.up = padHeld.down = false;
        syncCombinedHeld();
        if (activeMode === 'gamepad') {
          setInputMode(detectTouchPrimaryDevice() ? 'touch' : 'keyboard');
        } else if (handlers.onInputModeChange) {
          handlers.onInputModeChange(activeMode, false, '');
        }
      }
      return;
    }

    if (!gamepadConnected) {
      gamepadConnected = true;
      gamepadName = gp.id || 'Xbox Controller';
      if (handlers.onInputModeChange) {
        handlers.onInputModeChange(activeMode, true, gamepadName);
      }
    }

    if (menuNavCooldown > 0) menuNavCooldown--;

    const axX = (gp.axes && gp.axes.length > 0) ? gp.axes[0] : 0;
    const axY = (gp.axes && gp.axes.length > 1) ? gp.axes[1] : 0;

    const dUp    = isBtnPressed(gp, 12);
    const dDown  = isBtnPressed(gp, 13);
    const dLeft  = isBtnPressed(gp, 14);
    const dRight = isBtnPressed(gp, 15);

    const wantLeft  = dLeft  || axX < -DEADZONE;
    const wantRight = dRight || axX >  DEADZONE;
    const wantUp    = dUp    || axY < -DEADZONE;
    const wantDown  = dDown  || axY >  DEADZONE;

    const curStickDirX = wantLeft ? -1 : (wantRight ? 1 : 0);

    // Detectar actividad en el mando para activar automáticamente el modo Xbox
    let anyBtnNow = wantLeft || wantRight || wantUp || wantDown;
    const trackedIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15];
    const justPressed = {};
    for (const idx of trackedIndices) {
      const nowDown = isBtnPressed(gp, idx);
      if (nowDown) anyBtnNow = true;
      justPressed[idx] = nowDown && !prevPadButtons[idx];
      prevPadButtons[idx] = nowDown;
    }

    if (anyBtnNow && activeMode !== 'gamepad') {
      setInputMode('gamepad');
    }

    // Doble toque horizontal en cruceta o stick + gatillo LT (6) o L3 (10) para correr (Sprint)
    if (curStickDirX !== 0 && curStickDirX !== prevStickDirX) {
      registerHorizontalTap(curStickDirX);
      if (menuNavCooldown === 0 && handlers.onMenuHorizontal) {
        handlers.onMenuHorizontal(curStickDirX);
        menuNavCooldown = 12;
      }
    }
    prevStickDirX = curStickDirX;

    if (justPressed[6] || justPressed[10] || ((isBtnPressed(gp, 6) || isBtnPressed(gp, 10)) && curStickDirX !== 0)) {
      sprintTriggered = true;
    }

    padHeld.left  = wantLeft;
    padHeld.right = wantRight;
    padHeld.up    = wantUp;
    padHeld.down  = wantDown;
    syncCombinedHeld();

    // Acciones de botones estilo Xbox:
    // A (0) = Salto en juego / Confirmar en menús
    if (justPressed[0]) {
      if (handlers.onGamepadConfirm && handlers.onGamepadConfirm()) {
        // Consumido por el menú o ventana modal
      } else if (handlers.onJump) {
        handlers.onJump();
      }
    }

    // B (1) = Lanzamiento Arrollador en juego / Volver o Cerrar en menús
    if (justPressed[1]) {
      if (handlers.onGamepadBack && handlers.onGamepadBack()) {
        // Consumido por menú/modal
      } else if (handlers.onThrow) {
        handlers.onThrow();
      }
    }

    // X (2) = Puño / Combo Elemental
    if (justPressed[2] && handlers.onPunch) {
      handlers.onPunch();
    }

    // Y (3) = Patada / Malabarismo Aéreo
    if (justPressed[3] && handlers.onKick) {
      handlers.onKick();
    }

    // RT (7) = Alternativa cómoda para Lanzamiento Arrollador
    if (justPressed[7] && handlers.onThrow) {
      handlers.onThrow();
    }

    // LB (4) = Habilidad Especial en partida / Mover selector a la izq. en el Dojo
    // RB (5) = Cambiar Arma en partida / Mover selector a la der. en el Dojo
    if (justPressed[4]) {
      if (handlers.onMenuHorizontal && handlers.onMenuHorizontal(-1)) {
        // Movió selector en menú
      } else if (handlers.onSpecial) {
        handlers.onSpecial();
      }
    }
    if (justPressed[5]) {
      if (handlers.onMenuHorizontal && handlers.onMenuHorizontal(1)) {
        // Movió selector en menú
      } else if (handlers.onCycleWeapon) {
        handlers.onCycleWeapon(1);
      }
    }

    // Menu / Start (9) = Pausa en partida / Empezar en menú
    if (justPressed[9]) {
      if (handlers.onGamepadStart && handlers.onGamepadStart()) {
        // Consumido por menú
      } else if (handlers.onPauseToggle) {
        handlers.onPauseToggle();
      }
    }

    // View / Back (8) = Manual de controles en menú
    if (justPressed[8] && handlers.onGamepadView) {
      handlers.onGamepadView();
    }
  }

  function initDOM() {
    // 1. Detectar al arrancar si es pantalla táctil (móvil/tablet) o PC con teclado
    setInputMode(detectTouchPrimaryDevice() ? 'touch' : 'keyboard');

    // Cambiar automáticamente a modo táctil en cuanto se toque la pantalla con el dedo
    window.addEventListener('touchstart', () => {
      if (activeMode !== 'touch') setInputMode('touch');
    }, { passive: true });

    window.addEventListener('pointerdown', e => {
      if (e && e.pointerType === 'touch' && activeMode !== 'touch') {
        setInputMode('touch');
      }
    });

    // Eventos de conexión / desconexión de mando Xbox
    window.addEventListener('gamepadconnected', e => {
      const gp = e.gamepad;
      gamepadConnected = true;
      activePadIndex = gp ? gp.index : 0;
      gamepadName = (gp && gp.id) ? gp.id : 'Xbox Controller';
      setInputMode('gamepad');
    });

    window.addEventListener('gamepaddisconnected', e => {
      if (e.gamepad && e.gamepad.index === activePadIndex) {
        activePadIndex = null;
      }
      padHeld.left = padHeld.right = padHeld.up = padHeld.down = false;
      syncCombinedHeld();
    });

    // 2. Teclado de ordenador
    window.addEventListener('keydown', e => {
      if (activeMode === 'touch' || activeMode === 'gamepad') {
        setInputMode('keyboard');
      }

      const k = (e.key || '').toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }

      if (k === 'escape' && !e.repeat) {
        if (handlers.onGamepadBack && handlers.onGamepadBack()) return;
        if (handlers.onPauseToggle) handlers.onPauseToggle();
        return;
      }

      const setDir = (dirName, tapSign) => {
        if (!e.repeat && tapSign !== 0) {
          registerHorizontalTap(tapSign);
        }
        keyHeld[dirName] = true;
        syncCombinedHeld();
      };

      if (k === 'arrowleft' || k === 'a') setDir('left', -1);
      else if (k === 'arrowright' || k === 'd') setDir('right', 1);
      else if (k === 'arrowup' || k === 'w') setDir('up', 0);
      else if (k === 'arrowdown' || k === 's') setDir('down', 0);

      if (!e.repeat) {
        if (k === 'z' || k === 'j') handlers.onPunch && handlers.onPunch();
        else if (k === 'x' || k === 'k') handlers.onKick && handlers.onKick();
        else if (k === ' ') handlers.onJump && handlers.onJump();
        else if (k === 'c' || k === 'l') handlers.onThrow && handlers.onThrow();
        else if (k === 'e' || k === 'v' || k === 'u') handlers.onSpecial && handlers.onSpecial();
        else if (['1', '2', '3', '4', '5', '6'].includes(k)) {
          handlers.onSelectWeapon && handlers.onSelectWeapon(Number(k) - 1);
        }
      }
    });

    window.addEventListener('keyup', e => {
      const k = (e.key || '').toLowerCase();
      if (k === 'arrowleft' || k === 'a') keyHeld.left = false;
      else if (k === 'arrowright' || k === 'd') keyHeld.right = false;
      else if (k === 'arrowup' || k === 'w') keyHeld.up = false;
      else if (k === 'arrowdown' || k === 's') keyHeld.down = false;
      syncCombinedHeld();
    });

    // Evitar teclas atascadas si la ventana o pestaña pierde el foco
    const clearAllHeld = () => {
      keyHeld.left = keyHeld.right = keyHeld.up = keyHeld.down = false;
      touchHeld.left = touchHeld.right = touchHeld.up = touchHeld.down = false;
      padHeld.left = padHeld.right = padHeld.up = padHeld.down = false;
      syncCombinedHeld();
    };
    window.addEventListener('blur', clearAllHeld);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearAllHeld();
    });

    // 3. Cruceta táctil (solo visible cuando body[data-input-mode="touch"])
    document.querySelectorAll('[data-dpad]').forEach(btn => {
      const dir = btn.dataset.dpad;
      const onDown = e => {
        e.preventDefault();
        setInputMode('touch');
        if (dir === 'left' || dir === 'right') {
          registerHorizontalTap(dir === 'left' ? -1 : 1);
        }
        touchHeld[dir] = true;
        syncCombinedHeld();
      };
      const onUp = e => {
        e.preventDefault();
        touchHeld[dir] = false;
        syncCombinedHeld();
      };
      btn.addEventListener('touchstart', onDown, { passive: false });
      btn.addEventListener('touchend', onUp, { passive: false });
      btn.addEventListener('touchcancel', onUp, { passive: false });
      btn.addEventListener('mousedown', onDown);
      btn.addEventListener('mouseup', onUp);
      btn.addEventListener('mouseleave', onUp);
    });

    // 4. Botones táctiles de acción
    const wireBtn = (id, cbName) => {
      const el = document.getElementById(id);
      if (!el) return;
      const fire = e => {
        e.preventDefault();
        setInputMode('touch');
        if (handlers[cbName]) handlers[cbName]();
      };
      el.addEventListener('touchstart', fire, { passive: false });
      el.addEventListener('mousedown', fire);
    };

    wireBtn('touchPunch', 'onPunch');
    wireBtn('touchKick', 'onKick');
    wireBtn('touchJump', 'onJump');
    wireBtn('touchThrow', 'onThrow');
    wireBtn('touchSpecial', 'onSpecial');
  }

  return {
    held,
    bindActions,
    consumeSprint,
    pollGamepad,
    rumble,
    getMode,
    isGamepadConnected,
    initDOM
  };
})();
