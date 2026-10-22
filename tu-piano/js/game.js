/**
 * Tu Piano — Lógica Principal del Juego y la Academia
 * Modos: Normal (10 notas Do-Mi), Completo (Cromático), Piano (Estudio Eléctrico) y Canciones (Aprende)
 */

(function () {
  'use strict';

  // Instancia de motor de audio
  const audio = new PianoAudioEngine();

  // Notas para MODO NORMAL (10 notas diatónicas exactas solicitadas por el usuario)
  const NORMAL_NOTES = [
    { name: 'C4', label: 'Do',  color: '#e53935', pcKey: '1', altKey: 'a' },
    { name: 'D4', label: 'Re',  color: '#fb8c00', pcKey: '2', altKey: 's' },
    { name: 'E4', label: 'Mi',  color: '#fdd835', pcKey: '3', altKey: 'd' },
    { name: 'F4', label: 'Fa',  color: '#43a047', pcKey: '4', altKey: 'f' },
    { name: 'G4', label: 'Sol', color: '#00acc1', pcKey: '5', altKey: 'g' },
    { name: 'A4', label: 'La',  color: '#1e88e5', pcKey: '6', altKey: 'h' },
    { name: 'B4', label: 'Si',  color: '#8e24aa', pcKey: '7', altKey: 'j' },
    { name: 'C5', label: 'Do',  color: '#d81b60', pcKey: '8', altKey: 'k' },
    { name: 'D5', label: 'Re',  color: '#ff7043', pcKey: '9', altKey: 'l' },
    { name: 'E5', label: 'Mi',  color: '#ffd54f', pcKey: '0', altKey: 'ñ' }
  ];

  // Estructura de octava estándar (teclas blancas y negras)
  const OCTAVE_PATTERN = [
    { name: 'C',  black: false, label: 'Do',  pcWhite: 'a' },
    { name: 'C#', black: true,  label: 'Do#', pcBlack: 'w' },
    { name: 'D',  black: false, label: 'Re',  pcWhite: 's' },
    { name: 'D#', black: true,  label: 'Re#', pcBlack: 'e' },
    { name: 'E',  black: false, label: 'Mi',  pcWhite: 'd' },
    { name: 'F',  black: false, label: 'Fa',  pcWhite: 'f' },
    { name: 'F#', black: true,  label: 'Fa#', pcBlack: 't' },
    { name: 'G',  black: false, label: 'Sol', pcWhite: 'g' },
    { name: 'G#', black: true,  label: 'Sol#', pcBlack: 'y' },
    { name: 'A',  black: false, label: 'La',  pcWhite: 'h' },
    { name: 'A#', black: true,  label: 'La#', pcBlack: 'u' },
    { name: 'B',  black: false, label: 'Si',  pcWhite: 'j' },
  ];

  // Estado global de la aplicación
  const state = {
    mode: 'normal', // 'normal' | 'completo' | 'piano' | 'songs'
    normalKeyCount: 8, // 8 notas (Do a Do) por defecto para máxima sencillez, o 10 notas
    baseOctave: 4, // Para modo completo: octava inicial visible (ej: 3, 4, 5)
    numOctaves: 2, // Cuántas octavas mostrar en modo completo
    labelType: 'all', // 'all' (Do, Re + PC keys) | 'solfege' (Do, Re) | 'anglo' (C, D) | 'pckeys' (A, S) | 'none'
    colorKeys: true, // Teclas con colores divertidos en modo normal
    activePointers: new Map(), // pointerId -> noteName

    // Metrónomo
    metronome: {
      running: false,
      bpm: 100,
      beatsPerBar: 4,
      currentBeat: 0,
      timerId: null,
      nextTickTime: 0
    },

    // Grabación
    recording: {
      isRecording: false,
      isPlaying: false,
      startTime: 0,
      events: [], // [{ note, time, type: 'start'|'stop' }]
      savedRecordings: []
    },

    // Academia / Canciones
    songs: {
      currentSong: null,
      submode: 'step', // 'step' (paso a paso) | 'waterfall' (cascada) | 'demo' (escuchar)
      stepIndex: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      notesHit: 0,
      notesMissed: 0,
      isPlayingDemo: false,
      waterfallAnimId: null,
      waterfallNotes: [], // Notas animadas en canvas
      songStartTime: 0
    }
  };

  // Referencias a elementos DOM
  const dom = {};

  function cacheDom() {
    dom.pianoContainer = document.getElementById('pianoKeyboard');
    dom.waterfallCanvas = document.getElementById('waterfallCanvas');
    dom.waterfallWrap = document.getElementById('waterfallWrap');
    dom.waterfallCtx = dom.waterfallCanvas ? dom.waterfallCanvas.getContext('2d') : null;

    // Selector de modos
    dom.modeButtons = document.querySelectorAll('.mode-tab-btn');
    dom.panelNormal = document.getElementById('panelNormal');
    dom.panelCompleto = document.getElementById('panelCompleto');
    dom.panelPiano = document.getElementById('panelPiano');
    dom.panelInstruments = document.getElementById('panelInstruments') || document.getElementById('panelPiano');
    dom.panelSongs = document.getElementById('panelSongs');
    dom.drumKitSection = document.getElementById('drumKitSection');

    // Paneles de control del modo piano / instrumentos
    dom.instrumentSelect = document.getElementById('instrumentSelect');
    dom.sustainBtn = document.getElementById('sustainBtn');
    dom.reverbSelect = document.getElementById('reverbSelect');
    dom.chorusBtn = document.getElementById('chorusBtn');
    dom.delayBtn = document.getElementById('delayBtn');
    dom.octaveDisplay = document.getElementById('octaveDisplay');
    dom.btnOctaveDown = document.getElementById('btnOctaveDown');
    dom.btnOctaveUp = document.getElementById('btnOctaveUp');
    dom.volumeSlider = document.getElementById('volumeSlider');

    // Metrónomo
    dom.metroBtn = document.getElementById('metroBtn');
    dom.bpmSlider = document.getElementById('bpmSlider');
    dom.bpmVal = document.getElementById('bpmVal');
    dom.metroLed = document.getElementById('metroLed');
    dom.metroBeats = document.getElementById('metroBeats');
    dom.btnBpmMinus = document.getElementById('btnBpmMinus');
    dom.btnBpmPlus = document.getElementById('btnBpmPlus');

    // Grabación
    dom.btnRec = document.getElementById('btnRec');
    dom.btnStopRec = document.getElementById('btnStopRec');
    dom.btnPlayRec = document.getElementById('btnPlayRec');
    dom.recStatus = document.getElementById('recStatus');
    dom.savedRecordingsList = document.getElementById('savedRecordingsList');

    // Canciones
    dom.songsList = document.getElementById('songsList');
    dom.songPlayerBar = document.getElementById('songPlayerBar');
    dom.currentSongTitle = document.getElementById('currentSongTitle');
    dom.currentSongArtist = document.getElementById('currentSongArtist');
    dom.songStepHint = document.getElementById('songStepHint');
    dom.btnSongRhythm = document.getElementById('btnSongRhythm');
    dom.btnSongStep = document.getElementById('btnSongStep');
    dom.btnSongWaterfall = document.getElementById('btnSongWaterfall');
    dom.btnSongDemo = document.getElementById('btnSongDemo');
    dom.btnSongExit = document.getElementById('btnSongExit');
    dom.songScoreVal = document.getElementById('songScoreVal');
    dom.songComboVal = document.getElementById('songComboVal');

    // Modal de victoria de canción
    dom.songFinishModal = document.getElementById('songFinishModal');
    dom.modalSongTitle = document.getElementById('modalSongTitle');
    dom.modalScore = document.getElementById('modalScore');
    dom.modalAccuracy = document.getElementById('modalAccuracy');
    dom.modalStars = document.getElementById('modalStars');
    dom.btnModalRetry = document.getElementById('btnModalRetry');
    dom.btnModalNext = document.getElementById('btnModalNext');

    // Opciones de visualización
    dom.labelSelect = document.getElementById('labelSelect');
    dom.btnColorsToggle = document.getElementById('btnColorsToggle');
    dom.btnKeyCountToggle = document.getElementById('btnKeyCountToggle');
    dom.fullOctaveDown = document.getElementById('fullOctaveDown');
    dom.fullOctaveUp = document.getElementById('fullOctaveUp');
    dom.fullOctaveLabel = document.getElementById('fullOctaveLabel');

    // Botón de audio master
    dom.btnMute = document.getElementById('btnMute');
  }

  // ============================================================
  //  CONSTRUCCIÓN Y RENDERIZADO DEL TECLADO
  // ============================================================

  function renderKeyboard() {
    if (!dom.pianoContainer) return;
    dom.pianoContainer.innerHTML = '';
    dom.pianoContainer.className = 'piano-keyboard ' + 'mode-' + state.mode;

    if (state.mode === 'normal') {
      renderNormalKeyboard();
    } else {
      renderFullKeyboard();
    }

    // Actualizar etiquetas en las teclas
    updateKeyLabels();
  }

  /**
   * Renderiza el Modo Normal: 8 notas (Do-Re-Mi-Fa-Sol-La-Si-Do) o 10 notas naturales
   */
  function renderNormalKeyboard() {
    const count = state.normalKeyCount || 8;
    const notesToRender = NORMAL_NOTES.slice(0, count);

    notesToRender.forEach((item, index) => {
      const keyEl = document.createElement('div');
      keyEl.className = 'piano-key white-key normal-key';
      keyEl.dataset.note = item.name;
      keyEl.dataset.index = index;

      if (state.colorKeys) {
        keyEl.style.setProperty('--key-color', item.color);
        keyEl.classList.add('has-color');
      }

      const noteBadge = document.createElement('div');
      noteBadge.className = 'key-label-badge';
      noteBadge.innerHTML = `<span class="note-solfege">${item.label}</span><span class="note-anglo">${item.name}</span><span class="note-pc">${item.pcKey} / ${item.altKey.toUpperCase()}</span>`;

      keyEl.appendChild(noteBadge);
      attachKeyPointerEvents(keyEl, item.name);
      dom.pianoContainer.appendChild(keyEl);
    });
  }

  /**
   * Renderiza el Modo Completo / Modo Piano: Teclado cromático con teclas blancas y negras
   */
  function renderFullKeyboard() {
    const startOctave = state.baseOctave;
    const octaves = state.numOctaves;

    const keyboardWrapper = document.createElement('div');
    keyboardWrapper.className = 'full-keys-wrap';

    // PC Keyboard shortcuts mapping
    const whiteKeysPC = ['z','x','c','v','b','n','m','a','s','d','f','g','h','j','k','l','q','w','e','r','t','y','u'];
    const blackKeysPC = ['s','d','g','h','j','w','e','t','y','u','o','p','2','3','5','6','7'];
    let whiteCount = 0;
    let blackCount = 0;

    for (let oct = startOctave; oct < startOctave + octaves; oct++) {
      const octaveGroup = document.createElement('div');
      octaveGroup.className = 'octave-group';

      OCTAVE_PATTERN.forEach(item => {
        const fullNoteName = item.name + oct;
        const keyEl = document.createElement('div');
        keyEl.className = `piano-key ${item.black ? 'black-key' : 'white-key'}`;
        keyEl.dataset.note = fullNoteName;

        const pcKey = item.black ? (blackKeysPC[blackCount++] || '') : (whiteKeysPC[whiteCount++] || '');
        keyEl.dataset.pckey = pcKey;

        const noteBadge = document.createElement('div');
        noteBadge.className = 'key-label-badge';
        noteBadge.innerHTML = `<span class="note-solfege">${item.label}</span><span class="note-anglo">${fullNoteName}</span><span class="note-pc">${pcKey.toUpperCase()}</span>`;

        keyEl.appendChild(noteBadge);
        attachKeyPointerEvents(keyEl, fullNoteName);
        octaveGroup.appendChild(keyEl);
      });

      keyboardWrapper.appendChild(octaveGroup);
    }

    // Añadir una tecla C final para cerrar la octava elegantemente
    const finalOctave = startOctave + octaves;
    const finalKey = document.createElement('div');
    finalKey.className = 'piano-key white-key';
    finalKey.dataset.note = 'C' + finalOctave;
    const finalBadge = document.createElement('div');
    finalBadge.className = 'key-label-badge';
    finalBadge.innerHTML = `<span class="note-solfege">Do</span><span class="note-anglo">C${finalOctave}</span>`;
    finalKey.appendChild(finalBadge);
    attachKeyPointerEvents(finalKey, 'C' + finalOctave);
    keyboardWrapper.appendChild(finalKey);

    dom.pianoContainer.appendChild(keyboardWrapper);

    // Actualizar indicador de octavas
    if (dom.fullOctaveLabel) {
      dom.fullOctaveLabel.textContent = `Octavas ${startOctave} - ${startOctave + octaves - 1}`;
    }
  }

  // ============================================================
  //  INTERACCIÓN CON TECLAS (RATÓN, TOQUE Y GLISSANDO)
  // ============================================================

  function attachKeyPointerEvents(keyEl, noteName) {
    keyEl.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { keyEl.setPointerCapture(e.pointerId); } catch (_) {}
      state.activePointers.set(e.pointerId, noteName);
      pressNote(noteName);
    });

    keyEl.addEventListener('pointermove', e => {
      // Glissando / arrastre de dedo por el teclado
      if (!state.activePointers.has(e.pointerId)) return;
      const currentTarget = document.elementFromPoint(e.clientX, e.clientY);
      const targetKey = currentTarget ? currentTarget.closest('.piano-key') : null;
      if (targetKey && targetKey.dataset.note && targetKey.dataset.note !== state.activePointers.get(e.pointerId)) {
        // Soltar nota previa y tocar la nueva
        releaseNote(state.activePointers.get(e.pointerId));
        const newNote = targetKey.dataset.note;
        state.activePointers.set(e.pointerId, newNote);
        pressNote(newNote);
      }
    });

    const releaseHandler = e => {
      if (state.activePointers.has(e.pointerId)) {
        const note = state.activePointers.get(e.pointerId);
        state.activePointers.delete(e.pointerId);
        releaseNote(note);
      }
    };

    keyEl.addEventListener('pointerup', releaseHandler);
    keyEl.addEventListener('pointercancel', releaseHandler);
  }

  /**
   * Acción ejecutada al pulsar una nota (audio + visual + grabación + tutorial)
   */
  function pressNote(noteName, fromSystem = false) {
    audio.startNote(noteName);

    // Destacar tecla visualmente
    const keyEls = document.querySelectorAll(`[data-note="${noteName}"]`);
    keyEls.forEach(el => el.classList.add('active'));

    // Registrar en grabadora si está grabando
    if (state.recording.isRecording && !fromSystem) {
      state.recording.events.push({
        note: noteName,
        type: 'start',
        time: Date.now() - state.recording.startTime
      });
    }

    // Evaluar en Modo Academia / Canciones
    if (state.mode === 'songs' && state.songs.currentSong && !fromSystem) {
      evaluateSongNote(noteName);
    }
  }

  /**
   * Acción ejecutada al soltar una nota
   */
  function releaseNote(noteName, fromSystem = false) {
    audio.stopNote(noteName);

    const keyEls = document.querySelectorAll(`[data-note="${noteName}"]`);
    keyEls.forEach(el => el.classList.remove('active'));

    if (state.recording.isRecording && !fromSystem) {
      state.recording.events.push({
        note: noteName,
        type: 'stop',
        time: Date.now() - state.recording.startTime
      });
    }
  }

  // ============================================================
  //  CONTROLES DE TECLADO DE ORDENADOR (PC KEYBOARD)
  // ============================================================

  const activeKeysPC = new Set();

  const DRUM_PAD_KEY_MAP = {
    '1': 'kick', 'q': 'kick',
    '2': 'snare', 'w': 'snare',
    '3': 'hihat-closed', 'e': 'hihat-closed',
    '4': 'hihat-open', 'r': 'hihat-open',
    '5': 'clap', 'a': 'clap',
    '6': 'tom-low', 's': 'tom-low',
    '7': 'tom-high', 'd': 'tom-high',
    '8': 'crash', 'f': 'crash',
    '9': 'cowbell', 'g': 'cowbell'
  };

  window.addEventListener('keydown', e => {
    // Si el usuario escribe en un input, ignorar
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    // Barra espaciadora: Pedal de sustain toggle/hold
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        toggleSustain(!audio.sustainPedal);
      }
      return;
    }

    if (e.repeat) return; // Evitar autofire de teclado
    const key = e.key.toLowerCase();
    activeKeysPC.add(key);

    // Si estamos en modo instrumentos y la batería está seleccionada, disparar pads
    if ((state.mode === 'instruments' || state.mode === 'piano') && audio.instrument === 'drums' && DRUM_PAD_KEY_MAP[key]) {
      e.preventDefault();
      triggerDrumPad(DRUM_PAD_KEY_MAP[key]);
      return;
    }

    const note = getNoteFromPCKey(key);
    if (note) {
      pressNote(note);
    }
  });

  window.addEventListener('keyup', e => {
    if (e.code === 'Space') {
      e.preventDefault();
      return;
    }

    const key = e.key.toLowerCase();
    activeKeysPC.delete(key);

    const note = getNoteFromPCKey(key);
    if (note) {
      releaseNote(note);
    }
  });

  function getNoteFromPCKey(key) {
    if (state.mode === 'normal') {
      const match = NORMAL_NOTES.find(n => n.pcKey === key || n.altKey === key);
      return match ? match.name : null;
    } else {
      const keyEl = document.querySelector(`.piano-key[data-pckey="${key}"]`);
      return keyEl ? keyEl.dataset.note : null;
    }
  }

  // ============================================================
  //  GESTIÓN DE INSTRUMENTOS Y PADS DE BATERÍA
  // ============================================================

  function changeInstrument(instName, playPreview = true) {
    audio.setInstrument(instName);

    if (dom.instrumentSelect) dom.instrumentSelect.value = instName;

    // Actualizar tarjetas de instrumentos
    document.querySelectorAll('.instrument-card').forEach(card => {
      card.classList.toggle('active', card.dataset.instrument === instName);
    });

    // Actualizar botones de selector rápido
    document.querySelectorAll('.qi-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.inst === instName);
    });

    // Mostrar u ocultar set de batería
    if (dom.drumKitSection) {
      dom.drumKitSection.style.display = instName === 'drums' ? 'block' : 'none';
    }

    if (playPreview) {
      audio.previewInstrument(instName);
    }
  }

  function triggerDrumPad(drumType) {
    audio.playDrumSound(drumType);

    // Destello de pulsación en el pad correspondiente
    const pad = document.querySelector(`.drum-pad[data-drum="${drumType}"]`);
    if (pad) {
      pad.classList.add('hit');
      setTimeout(() => pad.classList.remove('hit'), 150);
    }
  }

  // ============================================================
  //  GESTIÓN DE MODOS (NORMAL, COMPLETO, INSTRUMENTOS, CANCIONES)
  // ============================================================

  function setMode(newMode) {
    state.mode = newMode;

    // Actualizar botones de pestaña
    dom.modeButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === newMode);
    });

    const isInstruments = newMode === 'instruments' || newMode === 'piano';

    // Mostrar/ocultar paneles auxiliares
    if (dom.panelNormal) dom.panelNormal.style.display = newMode === 'normal' ? 'flex' : 'none';
    if (dom.panelCompleto) dom.panelCompleto.style.display = newMode === 'completo' ? 'flex' : 'none';
    if (dom.panelInstruments) dom.panelInstruments.style.display = isInstruments ? 'block' : 'none';
    if (dom.panelPiano && dom.panelPiano !== dom.panelInstruments) {
      dom.panelPiano.style.display = isInstruments ? 'block' : 'none';
    }
    if (dom.panelSongs) dom.panelSongs.style.display = newMode === 'songs' ? 'block' : 'none';

    // Manejar lienzo de cascada para modo canciones
    if (dom.waterfallWrap) {
      dom.waterfallWrap.style.display = (newMode === 'songs' && state.songs.currentSong) ? 'block' : 'none';
      resizeWaterfallCanvas();
    }

    // Detener canciones activas si salimos de modo canciones
    if (newMode !== 'songs' && state.songs.currentSong) {
      exitSongMode();
    }

    renderKeyboard();
  }

  function updateKeyLabels() {
    const badges = document.querySelectorAll('.key-label-badge');
    badges.forEach(badge => {
      badge.className = 'key-label-badge show-' + state.labelType;
    });
  }

  function toggleSustain(forceState) {
    const newState = forceState !== undefined ? forceState : !audio.sustainPedal;
    audio.setSustain(newState);
    if (dom.sustainBtn) {
      dom.sustainBtn.classList.toggle('active', newState);
      dom.sustainBtn.setAttribute('aria-pressed', String(newState));
    }
  }

  // ============================================================
  //  METRÓNOMO
  // ============================================================

  function toggleMetronome() {
    state.metronome.running = !state.metronome.running;
    if (dom.metroBtn) {
      dom.metroBtn.classList.toggle('active', state.metronome.running);
      dom.metroBtn.textContent = state.metronome.running ? '⏹ Detener' : '▶ Iniciar';
    }

    if (state.metronome.running) {
      audio.init();
      state.metronome.currentBeat = 0;
      scheduleMetronomeTick();
    } else {
      clearTimeout(state.metronome.timerId);
      if (dom.metroLed) dom.metroLed.classList.remove('pulse', 'accent');
    }
  }

  function scheduleMetronomeTick() {
    if (!state.metronome.running) return;

    const isAccent = state.metronome.currentBeat === 0;
    audio.playMetronomeTick(isAccent);

    // Feedback visual LED
    if (dom.metroLed) {
      dom.metroLed.classList.add(isAccent ? 'accent' : 'pulse');
      setTimeout(() => {
        if (dom.metroLed) dom.metroLed.classList.remove('pulse', 'accent');
      }, 70);
    }

    state.metronome.currentBeat = (state.metronome.currentBeat + 1) % state.metronome.beatsPerBar;
    const intervalMs = (60 / state.metronome.bpm) * 1000;
    state.metronome.timerId = setTimeout(scheduleMetronomeTick, intervalMs);
  }

  function setBpm(newBpm) {
    state.metronome.bpm = Math.max(40, Math.min(240, newBpm));
    if (dom.bpmSlider) dom.bpmSlider.value = state.metronome.bpm;
    if (dom.bpmVal) dom.bpmVal.textContent = state.metronome.bpm + ' BPM';
  }

  // ============================================================
  //  GRABADORA Y REPRODUCTOR DE CANCIONES
  // ============================================================

  function toggleRecord() {
    if (state.recording.isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }

  function startRecording() {
    state.recording.isRecording = true;
    state.recording.startTime = Date.now();
    state.recording.events = [];
    if (dom.btnRec) {
      dom.btnRec.classList.add('recording');
      dom.btnRec.textContent = '⏹ Grabando...';
    }
    if (dom.recStatus) dom.recStatus.textContent = '🔴 Grabando tu melodía...';
  }

  function stopRecording() {
    if (!state.recording.isRecording) return;
    state.recording.isRecording = false;
    if (dom.btnRec) {
      dom.btnRec.classList.remove('recording');
      dom.btnRec.textContent = '🔴 Grabar';
    }
    const durationSec = ((Date.now() - state.recording.startTime) / 1000).toFixed(1);
    if (dom.recStatus) {
      dom.recStatus.textContent = `Grabación lista (${state.recording.events.length} notas, ${durationSec}s)`;
    }

    if (state.recording.events.length > 0) {
      saveRecordingPrompt(state.recording.events);
    }
  }

  function saveRecordingPrompt(events) {
    const defaultName = 'Mi Melodía ' + (state.recording.savedRecordings.length + 1);
    const recName = prompt('¡Buena interpretación! Escribe un nombre para guardar tu canción:', defaultName);
    if (recName) {
      const newRec = {
        id: 'rec_' + Date.now(),
        name: recName.trim() || defaultName,
        date: new Date().toLocaleDateString('es-ES'),
        events: events
      };
      state.recording.savedRecordings.push(newRec);
      persistRecordings();
      renderSavedRecordingsList();
    }
  }

  function persistRecordings() {
    try {
      localStorage.setItem('tu_piano_recordings', JSON.stringify(state.recording.savedRecordings));
    } catch (_) {}
  }

  function loadPersistedRecordings() {
    try {
      const data = localStorage.getItem('tu_piano_recordings');
      if (data) state.recording.savedRecordings = JSON.parse(data);
    } catch (_) {
      state.recording.savedRecordings = [];
    }
    renderSavedRecordingsList();
  }

  function renderSavedRecordingsList() {
    if (!dom.savedRecordingsList) return;
    dom.savedRecordingsList.innerHTML = '';

    if (state.recording.savedRecordings.length === 0) {
      dom.savedRecordingsList.innerHTML = '<li class="empty-rec">No tienes canciones grabadas todavía. ¡Pulsa Grabar y toca algo!</li>';
      return;
    }

    state.recording.savedRecordings.forEach((rec, idx) => {
      const li = document.createElement('li');
      li.className = 'saved-rec-item';
      li.innerHTML = `
        <span class="rec-name">🎵 ${rec.name} <small>(${rec.date})</small></span>
        <div class="rec-actions">
          <button class="btn btn-sm btn-play" data-idx="${idx}">▶ Reproducir</button>
          <button class="btn btn-sm btn-del" data-idx="${idx}">🗑️</button>
        </div>
      `;

      li.querySelector('.btn-play').addEventListener('click', () => playRecordedEvents(rec.events));
      li.querySelector('.btn-del').addEventListener('click', () => {
        if (confirm(`¿Borrar "${rec.name}"?`)) {
          state.recording.savedRecordings.splice(idx, 1);
          persistRecordings();
          renderSavedRecordingsList();
        }
      });

      dom.savedRecordingsList.appendChild(li);
    });
  }

  function playRecordedEvents(events) {
    if (!events || events.length === 0) return;
    audio.init();

    events.forEach(ev => {
      setTimeout(() => {
        if (ev.type === 'start') {
          pressNote(ev.note, true);
        } else {
          releaseNote(ev.note, true);
        }
      }, ev.time);
    });
  }

  // ============================================================
  //  MODO ACADEMIA: CANCIONES Y APRENDIZAJE INTERACTIVO
  // ============================================================

  function renderSongsList(filterCat = 'all') {
    if (!dom.songsList) return;
    dom.songsList.innerHTML = '';

    const list = filterCat === 'all'
      ? window.SONGS_DATA
      : window.SONGS_DATA.filter(s => (s.category || '').toLowerCase().includes(filterCat.toLowerCase()));

    list.forEach(song => {
      const card = document.createElement('div');
      card.className = 'song-card';
      const stars = '⭐'.repeat(song.difficulty);
      const isNormal = song.modeCompat.includes('normal');

      card.innerHTML = `
        <div class="sc-header">
          <span class="sc-icon">${song.icon}</span>
          <div class="sc-meta">
            <h4 class="sc-title">${song.title}</h4>
            <span class="sc-artist">${song.artist}</span>
          </div>
        </div>
        <p class="sc-desc">${song.desc}</p>
        <div class="sc-footer">
          <span class="sc-cat">${song.category}</span>
          <span class="sc-diff" title="Dificultad">${stars}</span>
          ${isNormal ? '<span class="sc-badge-normal">Apta Modo Normal</span>' : ''}
        </div>
      `;

      card.addEventListener('click', () => {
        selectSong(song);
      });

      dom.songsList.appendChild(card);
    });
  }

  function selectSong(song) {
    state.songs.currentSong = song;
    state.songs.stepIndex = 0;
    state.songs.score = 0;
    state.songs.combo = 0;
    state.songs.maxCombo = 0;
    state.songs.notesHit = 0;
    state.songs.notesMissed = 0;

    // Si la canción requiere teclas negras y estamos en modo normal, cambiar a modo completo
    const requiresFull = !song.modeCompat.includes('normal');
    if (requiresFull && state.mode === 'normal') {
      setMode('completo');
    } else if (state.mode === 'normal') {
      // Si la canción usa notas agudas (Re5 / Mi5), expandir teclado a 10 notas automáticamente
      const hasHighNotes = song.notes.some(n => n.note === 'D5' || n.note === 'E5');
      if (hasHighNotes && state.normalKeyCount < 10) {
        state.normalKeyCount = 10;
        if (dom.btnKeyCountToggle) dom.btnKeyCountToggle.textContent = '🎹 10 Notas (Do a Mi)';
        renderKeyboard();
      }
    }

    if (dom.songPlayerBar) dom.songPlayerBar.style.display = 'flex';
    if (dom.currentSongTitle) dom.currentSongTitle.textContent = song.title;
    if (dom.currentSongArtist) dom.currentSongArtist.textContent = song.artist;
    if (dom.waterfallWrap) dom.waterfallWrap.style.display = 'block';

    updateSongScoreUI();
    setSongSubmode('rhythm'); // Por defecto, ritmo brillante interactivo
  }

  let rhythmTimers = [];
  function clearRhythmTimers() {
    rhythmTimers.forEach(id => clearTimeout(id));
    rhythmTimers = [];
  }

  function setSongSubmode(submode) {
    state.songs.submode = submode;

    // Actualizar botones de submodo
    if (dom.btnSongRhythm) dom.btnSongRhythm.classList.toggle('active', submode === 'rhythm');
    if (dom.btnSongStep) dom.btnSongStep.classList.toggle('active', submode === 'step');
    if (dom.btnSongWaterfall) dom.btnSongWaterfall.classList.toggle('active', submode === 'waterfall');
    if (dom.btnSongDemo) dom.btnSongDemo.classList.toggle('active', submode === 'demo');

    // Cancelar animaciones y temporizadores previos
    cancelAnimationFrame(state.songs.waterfallAnimId);
    clearRhythmTimers();
    clearKeyHighlights();

    if (submode === 'rhythm') {
      startRhythmMode();
    } else if (submode === 'step') {
      startStepMode();
    } else if (submode === 'waterfall') {
      startWaterfallMode();
    } else if (submode === 'demo') {
      startDemoMode();
    }
  }

  // --- 1. Modo Ritmo en Vivo (Las teclas brillan al compás y tienes que tocarlas) ---
  function startRhythmMode() {
    clearKeyHighlights();
    clearRhythmTimers();
    const song = state.songs.currentSong;
    if (!song) return;

    state.songs.stepIndex = 0;
    state.songs.notesHit = 0;
    state.songs.notesMissed = 0;
    state.songs.combo = 0;
    state.songs.score = 0;
    updateSongScoreUI();

    const beatMs = (60 / song.bpm) * 1000;
    let accumulatedTime = 1200; // 1.2s de preparación

    if (dom.songStepHint) {
      dom.songStepHint.innerHTML = `🎵 ¡Atento al ritmo! Toca las teclas <strong>cuando se pongan brillantes</strong>...`;
    }

    song.notes.forEach((item, idx) => {
      const noteTime = accumulatedTime;
      const noteDur = item.duration * beatMs;

      // Anticipación: aviso 350ms antes con brillo suave
      const antTime = Math.max(0, noteTime - 350);
      rhythmTimers.push(setTimeout(() => {
        if (state.songs.submode !== 'rhythm' || !state.songs.currentSong) return;
        const keyEls = document.querySelectorAll(`[data-note="${item.note}"]`);
        keyEls.forEach(el => el.classList.add('rhythm-anticipate'));
      }, antTime));

      // Momento del Ritmo: ¡La tecla se pone BRILLANTE con oro neon y flecha!
      rhythmTimers.push(setTimeout(() => {
        if (state.songs.submode !== 'rhythm' || !state.songs.currentSong) return;
        clearKeyHighlights();
        const keyEls = document.querySelectorAll(`[data-note="${item.note}"]`);
        keyEls.forEach(el => {
          el.classList.remove('rhythm-anticipate');
          el.classList.add('tutorial-target');
        });

        state.songs.stepIndex = idx;
        state.songs.currentRhythmNote = item;
        state.songs.currentRhythmHit = false;

        if (dom.songStepHint) {
          dom.songStepHint.innerHTML = `✨ ¡TOCA: <strong>${item.label} (${item.note})</strong>! · ${idx + 1}/${song.notes.length}`;
        }

        // Ventana de pulsación
        const windowDuration = Math.min(650, Math.max(320, noteDur * 0.9));
        rhythmTimers.push(setTimeout(() => {
          if (state.songs.submode !== 'rhythm' || !state.songs.currentSong) return;
          if (!state.songs.currentRhythmHit && state.songs.stepIndex === idx) {
            state.songs.notesMissed++;
            state.songs.combo = 0;
            updateSongScoreUI();
          }
          keyEls.forEach(el => el.classList.remove('tutorial-target', 'rhythm-anticipate'));

          // Si es la última nota, finalizar
          if (idx === song.notes.length - 1) {
            setTimeout(finishSong, 600);
          }
        }, windowDuration));

      }, noteTime));

      accumulatedTime += noteDur;
    });
  }

  // --- 2. Modo Paso a Paso (La tecla correcta se ilumina y espera a que la toques) ---
  function startStepMode() {
    state.songs.stepIndex = 0;
    highlightNextSongKey();
  }

  function highlightNextSongKey() {
    clearKeyHighlights();
    const song = state.songs.currentSong;
    if (!song) return;

    if (state.songs.stepIndex >= song.notes.length) {
      finishSong();
      return;
    }

    const currentNoteObj = song.notes[state.songs.stepIndex];
    const keyEls = document.querySelectorAll(`[data-note="${currentNoteObj.note}"]`);
    keyEls.forEach(el => {
      el.classList.add('tutorial-target');
    });

    if (dom.songStepHint) {
      // Indicador de tecla del ordenador para máxima facilidad
      let pcKeyText = '';
      if (state.mode === 'normal') {
        const match = NORMAL_NOTES.find(n => n.name === currentNoteObj.note);
        if (match) {
          pcKeyText = `Pulsa tecla <strong>${match.pcKey}</strong> (o <strong>${match.altKey.toUpperCase()}</strong>) o clic`;
        }
      } else {
        const firstKey = keyEls[0];
        const pcKey = firstKey ? firstKey.dataset.pckey : '';
        if (pcKey) {
          pcKeyText = `Pulsa tecla <strong>${pcKey.toUpperCase()}</strong> o clic`;
        }
      }

      const fingerText = currentNoteObj.finger ? ` · (Dedo ${currentNoteObj.finger})` : '';
      const actionText = pcKeyText || 'Haz clic con el ratón o pulsa la tecla en tu teclado';
      dom.songStepHint.innerHTML = `✨ Toca: <strong>${currentNoteObj.label} (${currentNoteObj.note})</strong> — ${actionText}${fingerText} · [${state.songs.stepIndex + 1}/${song.notes.length}]`;
    }
  }

  function clearKeyHighlights() {
    document.querySelectorAll('.piano-key').forEach(el => {
      el.classList.remove('tutorial-target', 'rhythm-anticipate');
    });
  }

  function evaluateSongNote(playedNote) {
    const song = state.songs.currentSong;
    if (!song) return;

    if (state.songs.submode === 'rhythm') {
      const currentObj = state.songs.currentRhythmNote;
      if (currentObj && currentObj.note === playedNote && !state.songs.currentRhythmHit) {
        state.songs.currentRhythmHit = true;
        state.songs.notesHit++;
        state.songs.combo++;
        if (state.songs.combo > state.songs.maxCombo) state.songs.maxCombo = state.songs.combo;
        state.songs.score += 150 + state.songs.combo * 20;
        showFloatingHit(playedNote, '¡PERFECTO AL RITMO! ⭐');
        updateSongScoreUI();

        // Destello de acierto inmediato
        const keyEls = document.querySelectorAll(`[data-note="${playedNote}"]`);
        keyEls.forEach(el => {
          el.classList.remove('tutorial-target', 'rhythm-anticipate');
          el.classList.add('hit-sparkle');
          setTimeout(() => el.classList.remove('hit-sparkle'), 300);
        });
      } else {
        showFloatingHit(playedNote, '¡A destiempo!', false);
        state.songs.combo = 0;
        updateSongScoreUI();
      }
    } else if (state.songs.submode === 'step') {
      const targetNoteObj = song.notes[state.songs.stepIndex];
      if (targetNoteObj && targetNoteObj.note === playedNote) {
        // Acierto
        state.songs.stepIndex++;
        state.songs.notesHit++;
        state.songs.combo++;
        if (state.songs.combo > state.songs.maxCombo) state.songs.maxCombo = state.songs.combo;
        state.songs.score += 100 + state.songs.combo * 10;
        showFloatingHit(playedNote, '¡PERFECTO!');
        updateSongScoreUI();
        highlightNextSongKey();
      } else {
        // Fallo
        state.songs.combo = 0;
        showFloatingHit(playedNote, '¡Casi! Toca la brillante', false);
        updateSongScoreUI();
      }
    }
  }

  // --- 2. Modo Cascada (Falling Notes / Synthesia) ---
  function startWaterfallMode() {
    clearKeyHighlights();
    const song = state.songs.currentSong;
    if (!song) return;

    resizeWaterfallCanvas();
    state.songs.songStartTime = performance.now();
    state.songs.waterfallNotes = [];

    // Pre-calcular posiciones de tiempo de notas
    let currentTimeBeat = 0;
    const beatDurationMs = (60 / song.bpm) * 1000;

    song.notes.forEach((item, idx) => {
      const noteStartTime = currentTimeBeat * beatDurationMs;
      const noteLengthMs = item.duration * beatDurationMs;
      state.songs.waterfallNotes.push({
        idx,
        note: item.note,
        startTimeMs: noteStartTime,
        durationMs: noteLengthMs,
        hit: false,
        missed: false
      });
      currentTimeBeat += item.duration;
    });

    runWaterfallLoop();
  }

  function resizeWaterfallCanvas() {
    if (!dom.waterfallCanvas || !dom.pianoContainer) return;
    const rect = dom.pianoContainer.getBoundingClientRect();
    dom.waterfallCanvas.width = rect.width;
    dom.waterfallCanvas.height = 180;
  }

  function runWaterfallLoop() {
    const canvas = dom.waterfallCanvas;
    const ctx = dom.waterfallCtx;
    if (!canvas || !ctx || !state.songs.currentSong || state.songs.submode !== 'waterfall') return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const now = performance.now();
    const elapsed = now - state.songs.songStartTime;
    const fallSpeed = 0.22; // px por ms
    const hitLineY = canvas.height - 10;

    // Dibujar línea de impacto
    ctx.strokeStyle = 'rgba(255, 179, 0, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, hitLineY);
    ctx.lineTo(canvas.width, hitLineY);
    ctx.stroke();

    let allDone = true;

    state.songs.waterfallNotes.forEach(fn => {
      // Posición Y en base al tiempo
      const targetTimeY = hitLineY - (fn.startTimeMs - elapsed) * fallSpeed;
      const height = Math.max(16, fn.durationMs * fallSpeed);
      const topY = targetTimeY - height;

      if (topY < canvas.height + 40 && topY + height > -40) {
        // Encontrar posición X de la tecla correspondiente en el piano
        const keyEl = document.querySelector(`[data-note="${fn.note}"]`);
        if (keyEl) {
          const keyRect = keyEl.getBoundingClientRect();
          const containerRect = dom.pianoContainer.getBoundingClientRect();
          const x = keyRect.left - containerRect.left + 4;
          const width = keyRect.width - 8;

          // Dibujar bloque de nota
          ctx.fillStyle = fn.hit ? '#4caf50' : (keyEl.classList.contains('black-key') ? '#7c4dff' : '#00e5ff');
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 10;

          roundRect(ctx, x, topY, width, height, 6);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      if (targetTimeY < canvas.height + 100) allDone = false;
    });

    if (allDone) {
      finishSong();
    } else {
      state.songs.waterfallAnimId = requestAnimationFrame(runWaterfallLoop);
    }
  }

  // --- 3. Modo Demostración (Auto-Play) ---
  function startDemoMode() {
    clearKeyHighlights();
    const song = state.songs.currentSong;
    if (!song) return;

    if (dom.songStepHint) {
      dom.songStepHint.innerHTML = `🎧 Escuchando: <strong>${song.title}</strong>... ¡Observa las teclas iluminadas!`;
    }

    const beatMs = (60 / song.bpm) * 1000;
    let accumulatedTime = 0;

    song.notes.forEach((item, idx) => {
      const noteDelay = accumulatedTime;
      const noteDur = item.duration * beatMs;

      setTimeout(() => {
        if (state.songs.submode !== 'demo' || !state.songs.currentSong) return;
        pressNote(item.note, true);
        setTimeout(() => {
          releaseNote(item.note, true);
        }, noteDur * 0.85);

        // Si es la última nota, avisar
        if (idx === song.notes.length - 1) {
          setTimeout(() => {
            if (dom.songStepHint) dom.songStepHint.textContent = '¡Demostración completada! Ahora pruébalo en modo Paso a Paso.';
          }, noteDur + 500);
        }
      }, noteDelay);

      accumulatedTime += noteDur;
    });
  }

  function exitSongMode() {
    state.songs.currentSong = null;
    clearKeyHighlights();
    clearRhythmTimers();
    cancelAnimationFrame(state.songs.waterfallAnimId);
    if (dom.songPlayerBar) dom.songPlayerBar.style.display = 'none';
    if (dom.waterfallWrap) dom.waterfallWrap.style.display = 'none';
  }

  function updateSongScoreUI() {
    if (dom.songScoreVal) dom.songScoreVal.textContent = state.songs.score;
    if (dom.songComboVal) dom.songComboVal.textContent = state.songs.combo + 'x';
  }

  function showFloatingHit(noteName, text, isGood = true) {
    const keyEl = document.querySelector(`[data-note="${noteName}"]`);
    if (!keyEl) return;

    const floater = document.createElement('div');
    floater.className = 'piano-floater ' + (isGood ? 'hit-good' : 'hit-miss');
    floater.textContent = text;
    keyEl.appendChild(floater);
    setTimeout(() => floater.remove(), 800);
  }

  function finishSong() {
    const song = state.songs.currentSong;
    if (!song) return;

    const totalNotes = song.notes.length;
    const accuracy = Math.round((state.songs.notesHit / Math.max(1, totalNotes)) * 100);
    let stars = '⭐';
    if (accuracy >= 75) stars = '⭐⭐';
    if (accuracy >= 92) stars = '⭐⭐⭐';

    if (dom.modalSongTitle) dom.modalSongTitle.textContent = song.title;
    if (dom.modalScore) dom.modalScore.textContent = state.songs.score + ' puntos';
    if (dom.modalAccuracy) dom.modalAccuracy.textContent = accuracy + '%';
    if (dom.modalStars) dom.modalStars.textContent = stars;

    if (dom.songFinishModal) dom.songFinishModal.classList.add('active');
    triggerConfetti();
  }

  function triggerConfetti() {
    // Generar partículas festivas de confeti sobre la pantalla
    const container = document.body;
    const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#00bcd4', '#4caf50', '#ffeb3b', '#ff9800'];

    for (let i = 0; i < 40; i++) {
      const conf = document.createElement('div');
      conf.className = 'confetti-particle';
      conf.style.left = Math.random() * 100 + 'vw';
      conf.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      conf.style.animationDelay = Math.random() * 0.5 + 's';
      container.appendChild(conf);
      setTimeout(() => conf.remove(), 2500);
    }
  }

  function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // ============================================================
  //  CONFIGURACIÓN DE LISTENERS DE UI
  // ============================================================

  function setupListeners() {
    // Tabs de modo principal
    dom.modeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        audio.init();
        setMode(btn.dataset.mode);
      });
    });

    // Instrumentos
    if (dom.instrumentSelect) {
      dom.instrumentSelect.addEventListener('change', e => {
        changeInstrument(e.target.value, true);
      });
    }

    // Tarjetas de Selección de Instrumentos
    document.querySelectorAll('.instrument-card').forEach(card => {
      card.addEventListener('click', () => {
        const inst = card.dataset.instrument;
        if (inst) changeInstrument(inst, true);
      });
    });

    // Botones rápidos de instrumento en modo básico y modo completo
    document.querySelectorAll('.qi-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const inst = btn.dataset.inst;
        if (inst) changeInstrument(inst, true);
      });
    });

    // Pads interactivos de batería
    document.querySelectorAll('.drum-pad').forEach(pad => {
      pad.addEventListener('pointerdown', e => {
        e.preventDefault();
        const drum = pad.dataset.drum;
        if (drum) triggerDrumPad(drum);
      });
    });

    // Filtros de categoría de canciones
    document.querySelectorAll('#songCategoryFilters .filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#songCategoryFilters .filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const cat = chip.dataset.cat || 'all';
        renderSongsList(cat);
      });
    });

    // Pedal de Sustain
    if (dom.sustainBtn) {
      dom.sustainBtn.addEventListener('click', () => {
        toggleSustain();
      });
    }

    // Reverberación
    if (dom.reverbSelect) {
      dom.reverbSelect.addEventListener('change', e => {
        audio.setReverb(e.target.value);
      });
    }

    // Chorus
    if (dom.chorusBtn) {
      dom.chorusBtn.addEventListener('click', () => {
        const next = !audio.chorusEnabled;
        audio.setChorus(next);
        dom.chorusBtn.classList.toggle('active', next);
      });
    }

    // Delay
    if (dom.delayBtn) {
      dom.delayBtn.addEventListener('click', () => {
        const next = !audio.delayEnabled;
        audio.setDelay(next);
        dom.delayBtn.classList.toggle('active', next);
      });
    }

    // Desplazamiento de Octavas en Modo Piano
    if (dom.btnOctaveDown) {
      dom.btnOctaveDown.addEventListener('click', () => {
        audio.setOctaveShift(audio.octaveShift - 1);
        if (dom.octaveDisplay) dom.octaveDisplay.textContent = (audio.octaveShift > 0 ? '+' : '') + audio.octaveShift;
      });
    }
    if (dom.btnOctaveUp) {
      dom.btnOctaveUp.addEventListener('click', () => {
        audio.setOctaveShift(audio.octaveShift + 1);
        if (dom.octaveDisplay) dom.octaveDisplay.textContent = (audio.octaveShift > 0 ? '+' : '') + audio.octaveShift;
      });
    }

    // Volumen
    if (dom.volumeSlider) {
      dom.volumeSlider.addEventListener('input', e => {
        audio.setVolume(parseFloat(e.target.value));
      });
    }

    // Metrónomo
    if (dom.metroBtn) dom.metroBtn.addEventListener('click', toggleMetronome);
    if (dom.bpmSlider) dom.bpmSlider.addEventListener('input', e => setBpm(parseInt(e.target.value, 10)));
    if (dom.btnBpmMinus) dom.btnBpmMinus.addEventListener('click', () => setBpm(state.metronome.bpm - 5));
    if (dom.btnBpmPlus) dom.btnBpmPlus.addEventListener('click', () => setBpm(state.metronome.bpm + 5));
    if (dom.metroBeats) {
      dom.metroBeats.addEventListener('change', e => {
        state.metronome.beatsPerBar = parseInt(e.target.value, 10);
      });
    }

    // Grabadora
    if (dom.btnRec) dom.btnRec.addEventListener('click', toggleRecord);

    // Selector de etiquetas de teclas
    if (dom.labelSelect) {
      dom.labelSelect.addEventListener('change', e => {
        state.labelType = e.target.value;
        updateKeyLabels();
      });
    }

    // Alternar colores en Modo Normal
    if (dom.btnColorsToggle) {
      dom.btnColorsToggle.addEventListener('click', () => {
        state.colorKeys = !state.colorKeys;
        dom.btnColorsToggle.classList.toggle('active', state.colorKeys);
        renderKeyboard();
      });
    }

    // Alternar entre 8 notas (Do a Do) y 10 notas en Modo Normal
    if (dom.btnKeyCountToggle) {
      dom.btnKeyCountToggle.addEventListener('click', () => {
        state.normalKeyCount = state.normalKeyCount === 8 ? 10 : 8;
        dom.btnKeyCountToggle.textContent = state.normalKeyCount === 8 ? '🎹 8 Notas (Do a Do)' : '🎹 10 Notas (Do a Mi)';
        renderKeyboard();
      });
    }

    // Octavas en Modo Completo
    if (dom.fullOctaveDown) {
      dom.fullOctaveDown.addEventListener('click', () => {
        if (state.baseOctave > 2) {
          state.baseOctave--;
          renderKeyboard();
        }
      });
    }
    if (dom.fullOctaveUp) {
      dom.fullOctaveUp.addEventListener('click', () => {
        if (state.baseOctave < 5) {
          state.baseOctave++;
          renderKeyboard();
        }
      });
    }

    // Submodos de Canciones
    if (dom.btnSongRhythm) dom.btnSongRhythm.addEventListener('click', () => setSongSubmode('rhythm'));
    if (dom.btnSongStep) dom.btnSongStep.addEventListener('click', () => setSongSubmode('step'));
    if (dom.btnSongWaterfall) dom.btnSongWaterfall.addEventListener('click', () => setSongSubmode('waterfall'));
    if (dom.btnSongDemo) dom.btnSongDemo.addEventListener('click', () => setSongSubmode('demo'));
    if (dom.btnSongExit) dom.btnSongExit.addEventListener('click', exitSongMode);

    // Modal de victoria
    if (dom.btnModalRetry) {
      dom.btnModalRetry.addEventListener('click', () => {
        dom.songFinishModal.classList.remove('active');
        if (state.songs.currentSong) selectSong(state.songs.currentSong);
      });
    }
    if (dom.btnModalNext) {
      dom.btnModalNext.addEventListener('click', () => {
        dom.songFinishModal.classList.remove('active');
        exitSongMode();
        setMode('songs');
      });
    }

    // Botón de sonido maestro
    if (dom.btnMute) {
      dom.btnMute.addEventListener('click', () => {
        audio.soundEnabled = !audio.soundEnabled;
        dom.btnMute.textContent = audio.soundEnabled ? '🔊 Sonido: ON' : '🔇 Sonido: OFF';
        dom.btnMute.classList.toggle('muted', !audio.soundEnabled);
      });
    }

    // Redimensionar ventana
    window.addEventListener('resize', () => {
      resizeWaterfallCanvas();
    });
  }

  // ============================================================
  //  INICIALIZACIÓN
  // ============================================================

  function init() {
    cacheDom();
    setupListeners();
    renderKeyboard();
    renderSongsList();
    loadPersistedRecordings();

    // Activar audio en primera interacción
    const unlockAudio = () => {
      audio.init();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
