/**
 * Tu Piano — Lógica Principal del Juego, Estudio de Grabación y Academia
 * Modos: Normal (Do-Mi), Completo (Cromático), Instrumentos, Aprender Canciones y Mis Grabaciones
 */

(function () {
  'use strict';

  // Instancia de motor de audio
  const audio = new PianoAudioEngine();

  // Notas para MODO NORMAL (10 notas diatónicas naturales)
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
    { name: 'C',  black: false, label: 'Do',  color: '#e53935' },
    { name: 'C#', black: true,  label: 'Do#', color: '#ef5350' },
    { name: 'D',  black: false, label: 'Re',  color: '#fb8c00' },
    { name: 'D#', black: true,  label: 'Re#', color: '#ffa726' },
    { name: 'E',  black: false, label: 'Mi',  color: '#fdd835' },
    { name: 'F',  black: false, label: 'Fa',  color: '#43a047' },
    { name: 'F#', black: true,  label: 'Fa#', color: '#66bb6a' },
    { name: 'G',  black: false, label: 'Sol', color: '#00acc1' },
    { name: 'G#', black: true,  label: 'Sol#', color: '#26c6da' },
    { name: 'A',  black: false, label: 'La',  color: '#1e88e5' },
    { name: 'A#', black: true,  label: 'La#', color: '#42a5f5' },
    { name: 'B',  black: false, label: 'Si',  color: '#8e24aa' },
  ];

  const INSTRUMENT_NAMES = {
    'grand-piano': '🎹 Piano de Cola',
    'flute': '🪈 Flauta Dulce',
    'guitar': '🎸 Guitarra Acústica',
    'drums': '🥁 Batería',
    'trumpet': '🎺 Trompeta',
    'rhodes': '⚡ Piano Eléctrico',
    'organ': '⛪ Órgano de Tubos',
    'strings': '🎻 Cuerdas Sinfónicas',
    'retro': '👾 Retro 8-Bit',
    'musicbox': '🔔 Xilófono / Campana',
    'sleigh-bells': '🎄 Cascabeles Mágicos'
  };

  const ENHARMONIC_MAP = {
    'Db': 'C#',
    'Eb': 'D#',
    'Gb': 'F#',
    'Ab': 'G#',
    'Bb': 'A#'
  };

  function normalizeNoteName(noteName) {
    if (!noteName) return '';
    const m = noteName.match(/^([A-Ga-g][#b]?)(-?\d+)$/);
    if (!m) return noteName;
    const pitch = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    const oct = m[2];
    const mapped = ENHARMONIC_MAP[pitch] || pitch;
    return mapped + oct;
  }

  function getNoteInfo(noteName) {
    const norm = normalizeNoteName(noteName);
    const normalMatch = NORMAL_NOTES.find(n => n.name === norm);
    if (normalMatch && state.keyboardType === 'normal') {
      return {
        note: norm,
        solfege: normalMatch.label,
        color: normalMatch.color,
        pcKey: `${normalMatch.pcKey} / ${normalMatch.altKey.toUpperCase()}`
      };
    }

    const m = norm.match(/^([A-G]#?)(-?\d+)$/);
    if (!m) {
      return { note: noteName, solfege: noteName, color: '#00e5ff', pcKey: '' };
    }
    const pitch = m[1];
    const pat = OCTAVE_PATTERN.find(p => p.name === pitch);
    const keyEl = document.querySelector(`.piano-key[data-note="${norm}"]`);
    const pcKey = keyEl && keyEl.dataset.pckey
      ? keyEl.dataset.pckey.toUpperCase()
      : (normalMatch ? `${normalMatch.pcKey} / ${normalMatch.altKey.toUpperCase()}` : '');

    return {
      note: norm,
      solfege: pat ? pat.label : pitch,
      color: normalMatch ? normalMatch.color : (pat ? pat.color : '#00e5ff'),
      pcKey
    };
  }

  function getKeyElementsForNote(noteName) {
    const norm = normalizeNoteName(noteName);
    const exact = document.querySelectorAll(`[data-note="${noteName}"]`);
    if (exact.length > 0) return exact;
    return document.querySelectorAll(`[data-note="${norm}"]`);
  }

  function canPlayOnNormalKeyboard(notesList) {
    if (!notesList || notesList.length === 0) return true;
    const validNormal = new Set(NORMAL_NOTES.map(n => n.name));
    return notesList.every(item => validNormal.has(normalizeNoteName(item.note)));
  }

  // Estado global de la aplicación
  const state = {
    mode: 'normal', // 'normal' | 'completo' | 'instruments' | 'songs' | 'recordings'
    previousPlayMode: 'normal',
    keyboardType: 'normal', // 'normal' | 'completo'
    normalKeyCount: 8, // 8 notas (Do a Do) por defecto o 10 notas (Do a Mi)
    baseOctave: 4, // Para modo completo: octava inicial visible
    numOctaves: 2, // Cuántas octavas mostrar en modo completo
    labelType: 'all', // 'all' | 'solfege' | 'anglo' | 'pckeys' | 'none'
    colorKeys: true,
    activePointers: new Map(), // pointerId -> noteName

    // Metrónomo
    metronome: {
      running: false,
      bpm: 100,
      beatsPerBar: 4,
      currentBeat: 0,
      timerId: null
    },

    // Estudio de Grabación y Reproducción
    recording: {
      isRecording: false,
      isPlaying: false,
      playingRecId: null, // 'current' o rec.id
      startTime: 0,
      timerInterval: null,
      events: [], // [{ note, time, type: 'start'|'stop' }]
      currentNotes: [], // [{ note, label, pcKey, color, timeMs, durationMs, duration }]
      currentDurationSec: 0,
      currentInstrument: 'grand-piano',
      currentKeyboardType: 'normal',
      currentRecName: null,
      playbackTimers: [],
      renamingRecId: null,
      savedRecordings: []
    },

    // Academia / Canciones / Práctica de Grabaciones
    songs: {
      currentSong: null,
      submode: 'rhythm', // 'rhythm' | 'step' | 'waterfall' | 'demo'
      stepIndex: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      notesHit: 0,
      notesMissed: 0,
      waterfallAnimId: null,
      waterfallNotes: [],
      songStartTime: 0,
      activeCategoryFilter: 'all'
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
    dom.tabRecBadge = document.getElementById('tabRecBadge');
    dom.panelNormal = document.getElementById('panelNormal');
    dom.panelCompleto = document.getElementById('panelCompleto');
    dom.panelInstruments = document.getElementById('panelInstruments');
    dom.panelSongs = document.getElementById('panelSongs');
    dom.panelRecordings = document.getElementById('panelRecordings');
    dom.drumKitSection = document.getElementById('drumKitSection');

    // Paneles de control del modo instrumentos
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

    // Estudio de Grabación Principal (Barra siempre visible)
    dom.recorderStudioCard = document.querySelector('.recorder-studio-card');
    dom.recStudioDot = document.getElementById('recStudioDot');
    dom.recTimerDisplay = document.getElementById('recTimerDisplay');
    dom.recMainStatus = document.getElementById('recMainStatus');
    dom.btnStartRec = document.getElementById('btnStartRec');
    dom.btnStopRec = document.getElementById('btnStopRec');
    dom.btnPlayRec = document.getElementById('btnPlayRec');
    dom.btnSaveRec = document.getElementById('btnSaveRec');
    dom.btnPracticeRec = document.getElementById('btnPracticeRec');
    dom.btnListRec = document.getElementById('btnListRec');
    dom.recCountBadge = document.getElementById('recCountBadge');
    dom.btnClearRec = document.getElementById('btnClearRec');
    dom.recSequenceHeader = document.getElementById('recSequenceHeader');
    dom.recPlaybackStepInfo = document.getElementById('recPlaybackStepInfo');
    dom.recNotesStrip = document.getElementById('recNotesStrip');

    // Visor de nota actual en tiempo real
    dom.liveNoteMonitor = document.getElementById('liveNoteMonitor');
    dom.liveNoteModeTag = document.getElementById('liveNoteModeTag');
    dom.liveNoteBadge = document.getElementById('liveNoteBadge');
    dom.liveNoteNameText = document.getElementById('liveNoteNameText');
    dom.liveNoteSubText = document.getElementById('liveNoteSubText');

    // Controles secundarios de grabadora en Modo Instrumentos
    dom.btnRec = document.getElementById('btnRec');
    dom.btnInstStopRec = document.getElementById('btnInstStopRec');
    dom.btnInstSaveRec = document.getElementById('btnInstSaveRec');
    dom.btnInstListRec = document.getElementById('btnInstListRec');
    dom.recStatus = document.getElementById('recStatus');
    dom.savedRecordingsList = document.getElementById('savedRecordingsList');

    // Panel de Listado de Grabaciones
    dom.recordingsListContainer = document.getElementById('recordingsListContainer');
    dom.btnNewRecFromPanel = document.getElementById('btnNewRecFromPanel');
    dom.btnBackFromRecordings = document.getElementById('btnBackFromRecordings');

    // Modal de Guardar Grabación y Poner Nombre
    dom.saveRecModal = document.getElementById('saveRecModal');
    dom.saveRecModalTitle = document.getElementById('saveRecModalTitle');
    dom.saveRecModalMeta = document.getElementById('saveRecModalMeta');
    dom.saveRecModalNotes = document.getElementById('saveRecModalNotes');
    dom.recNameInput = document.getElementById('recNameInput');
    dom.btnConfirmSaveRec = document.getElementById('btnConfirmSaveRec');
    dom.btnSaveAndPracticeRec = document.getElementById('btnSaveAndPracticeRec');
    dom.btnCancelSaveRec = document.getElementById('btnCancelSaveRec');

    // Canciones y Práctica
    dom.songsGalleryWrap = document.getElementById('songsGalleryWrap');
    dom.songsList = document.getElementById('songsList');
    dom.songPlayerWrap = document.getElementById('songPlayerWrap');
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
    const kbModeClass = state.keyboardType === 'normal' ? 'mode-normal' : 'mode-completo';
    dom.pianoContainer.className = 'piano-keyboard ' + kbModeClass;

    if (state.keyboardType === 'normal') {
      renderNormalKeyboard();
    } else {
      renderFullKeyboard();
    }

    updateKeyLabels();
  }

  function renderNormalKeyboard() {
    const count = state.normalKeyCount || 8;
    const notesToRender = NORMAL_NOTES.slice(0, count);

    notesToRender.forEach((item, index) => {
      const keyEl = document.createElement('div');
      keyEl.className = 'piano-key white-key normal-key';
      keyEl.dataset.note = item.name;
      keyEl.dataset.index = index;
      keyEl.dataset.pckey = item.pcKey;
      keyEl.dataset.altkey = item.altKey;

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

  function renderFullKeyboard() {
    const startOctave = state.baseOctave;
    const octaves = state.numOctaves;

    const keyboardWrapper = document.createElement('div');
    keyboardWrapper.className = 'full-keys-wrap';

    // Mapeo sin colisiones entre teclas blancas y negras
    const whiteKeysPC = ['a','s','d','f','g','h','j','k','l','ñ','z','x','c','v','b','n','m','q','r','i','o'];
    const blackKeysPC = ['w','e','t','y','u','1','2','3','4','5','6','7','8','9','0'];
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

    // Tecla C final para cerrar la octava
    const finalOctave = startOctave + octaves;
    const finalKey = document.createElement('div');
    finalKey.className = 'piano-key white-key';
    finalKey.dataset.note = 'C' + finalOctave;
    const finalPcKey = whiteKeysPC[whiteCount++] || '';
    finalKey.dataset.pckey = finalPcKey;
    const finalBadge = document.createElement('div');
    finalBadge.className = 'key-label-badge';
    finalBadge.innerHTML = `<span class="note-solfege">Do</span><span class="note-anglo">C${finalOctave}</span><span class="note-pc">${finalPcKey.toUpperCase()}</span>`;
    finalKey.appendChild(finalBadge);
    attachKeyPointerEvents(finalKey, 'C' + finalOctave);
    keyboardWrapper.appendChild(finalKey);

    dom.pianoContainer.appendChild(keyboardWrapper);

    if (dom.fullOctaveLabel) {
      dom.fullOctaveLabel.textContent = `Octavas ${startOctave} - ${startOctave + octaves - 1}`;
    }
  }

  function ensureKeyboardCoversNotes(notesList, preferredKeyboardType) {
    if (!notesList || notesList.length === 0) return;

    const fitsNormal = canPlayOnNormalKeyboard(notesList);
    if (fitsNormal && (preferredKeyboardType === 'normal' || state.keyboardType === 'normal')) {
      state.keyboardType = 'normal';
      const needs10 = notesList.some(n => {
        const norm = normalizeNoteName(n.note);
        return norm === 'D5' || norm === 'E5';
      });
      if (needs10 && state.normalKeyCount < 10) {
        state.normalKeyCount = 10;
        if (dom.btnKeyCountToggle) dom.btnKeyCountToggle.textContent = '🎹 10 Notas (Do a Mi)';
      }
      renderKeyboard();
      return;
    }

    // Necesita modo completo cromático
    state.keyboardType = 'completo';
    let minOct = 9;
    let maxOct = 0;
    notesList.forEach(n => {
      const m = normalizeNoteName(n.note).match(/^([A-G]#?)(-?\d+)$/);
      if (m) {
        const oct = parseInt(m[2], 10);
        if (oct < minOct) minOct = oct;
        if (oct > maxOct) maxOct = oct;
      }
    });

    if (minOct <= maxOct) {
      state.baseOctave = Math.max(2, Math.min(5, minOct));
      const span = Math.max(2, maxOct - state.baseOctave + 1);
      state.numOctaves = Math.min(3, span);
    }
    renderKeyboard();
  }

  // ============================================================
  //  VISOR DE NOTA ACTUAL EN TIEMPO REAL
  // ============================================================

  function updateLiveNoteMonitor(noteName, context = 'live', extraText = '') {
    if (!dom.liveNoteMonitor) return;
    if (!noteName) {
      dom.liveNoteMonitor.classList.remove('active-note');
      dom.liveNoteMonitor.style.removeProperty('--live-note-color');
      if (dom.liveNoteModeTag) dom.liveNoteModeTag.textContent = 'NOTA EN ESTE MOMENTO';
      if (dom.liveNoteBadge) dom.liveNoteBadge.textContent = '—';
      if (dom.liveNoteNameText) dom.liveNoteNameText.textContent = 'Ninguna nota activa';
      if (dom.liveNoteSubText) dom.liveNoteSubText.textContent = 'Toca una tecla o reproduce tu grabación';
      return;
    }

    const info = getNoteInfo(noteName);
    dom.liveNoteMonitor.style.setProperty('--live-note-color', info.color);
    dom.liveNoteMonitor.classList.add('active-note');

    if (dom.liveNoteBadge) {
      dom.liveNoteBadge.textContent = info.solfege;
    }

    if (context === 'playback') {
      if (dom.liveNoteModeTag) dom.liveNoteModeTag.textContent = '🔊 REPRODUCIENDO GRABACIÓN';
      if (dom.liveNoteNameText) dom.liveNoteNameText.textContent = `Sonando: ${info.solfege} (${info.note})`;
      if (dom.liveNoteSubText) {
        const keyPart = info.pcKey ? `Tecla ${info.pcKey}` : 'Teclado';
        dom.liveNoteSubText.textContent = extraText ? `${extraText} · ${keyPart}` : keyPart;
      }
    } else if (context === 'recording') {
      if (dom.liveNoteModeTag) dom.liveNoteModeTag.textContent = '🔴 GRABANDO EN VIVO';
      if (dom.liveNoteNameText) dom.liveNoteNameText.textContent = `Grabada: ${info.solfege} (${info.note})`;
      if (dom.liveNoteSubText) {
        const keyPart = info.pcKey ? `Tecla ${info.pcKey}` : '';
        dom.liveNoteSubText.textContent = extraText ? `${extraText} ${keyPart ? '· ' + keyPart : ''}` : keyPart;
      }
    } else if (context === 'practice') {
      if (dom.liveNoteModeTag) dom.liveNoteModeTag.textContent = '🎓 MODO PRÁCTICA';
      if (dom.liveNoteNameText) dom.liveNoteNameText.textContent = `${info.solfege} (${info.note})`;
      if (dom.liveNoteSubText) {
        dom.liveNoteSubText.textContent = extraText || (info.pcKey ? `Pulsa tecla ${info.pcKey}` : '');
      }
    } else {
      if (dom.liveNoteModeTag) dom.liveNoteModeTag.textContent = '🎹 TOCANDO EN VIVO';
      if (dom.liveNoteNameText) dom.liveNoteNameText.textContent = `Nota: ${info.solfege} (${info.note})`;
      if (dom.liveNoteSubText) {
        dom.liveNoteSubText.textContent = info.pcKey ? `Tecla de ordenador: ${info.pcKey}` : 'Teclado interactivo';
      }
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
      if (!state.activePointers.has(e.pointerId)) return;
      const currentTarget = document.elementFromPoint(e.clientX, e.clientY);
      const targetKey = currentTarget ? currentTarget.closest('.piano-key') : null;
      if (targetKey && targetKey.dataset.note && targetKey.dataset.note !== state.activePointers.get(e.pointerId)) {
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
   * Acción ejecutada al pulsar una nota (audio + visual + grabación + práctica)
   */
  function pressNote(noteName, fromSystem = false, isPlaybackHighlight = false) {
    const normNote = normalizeNoteName(noteName);
    audio.startNote(normNote);

    const info = getNoteInfo(normNote);
    const keyEls = getKeyElementsForNote(normNote);
    keyEls.forEach(el => {
      el.classList.add('active');
      if (isPlaybackHighlight) {
        el.classList.add('playback-active');
        // Mostrar etiqueta flotante en la propia tecla con la nota que suena
        let tag = el.querySelector('.playback-key-tag');
        if (!tag) {
          tag = document.createElement('div');
          tag.className = 'playback-key-tag';
          el.appendChild(tag);
        }
        tag.textContent = `🎵 ${info.solfege} (${info.note})`;
      }
    });

    if (!fromSystem) {
      // Si está grabando, registrar el evento y la nota para poder practicarla después
      if (state.recording.isRecording) {
        const relTime = Date.now() - state.recording.startTime;
        state.recording.events.push({
          note: normNote,
          type: 'start',
          time: relTime
        });

        const noteEntry = {
          note: normNote,
          label: info.solfege,
          pcKey: info.pcKey,
          color: info.color,
          timeMs: relTime,
          durationMs: 400,
          duration: 0.8,
          _open: true
        };
        state.recording.currentNotes.push(noteEntry);
        const count = state.recording.currentNotes.length;
        updateLiveNoteMonitor(normNote, 'recording', `Nota #${count}`);
        renderCurrentRecordingStrip();
      } else if (!state.recording.isPlaying) {
        updateLiveNoteMonitor(normNote, 'live');
      }

      // Evaluar si estamos practicando una canción o una grabación
      if (state.songs.currentSong) {
        evaluateSongNote(normNote);
      }
    }
  }

  /**
   * Acción ejecutada al soltar una nota
   */
  function releaseNote(noteName, fromSystem = false) {
    const normNote = normalizeNoteName(noteName);
    audio.stopNote(normNote);

    const keyEls = getKeyElementsForNote(normNote);
    keyEls.forEach(el => {
      el.classList.remove('active', 'playback-active');
      const tag = el.querySelector('.playback-key-tag');
      if (tag) tag.remove();
    });

    if (state.recording.isRecording && !fromSystem) {
      const relTime = Date.now() - state.recording.startTime;
      state.recording.events.push({
        note: normNote,
        type: 'stop',
        time: relTime
      });

      // Actualizar duración real de la última nota abierta con este nombre
      for (let i = state.recording.currentNotes.length - 1; i >= 0; i--) {
        const item = state.recording.currentNotes[i];
        if (item.note === normNote && item._open) {
          item._open = false;
          item.durationMs = Math.max(120, relTime - item.timeMs);
          item.duration = Math.max(0.25, Math.min(4.0, +(item.durationMs / 500).toFixed(2)));
          break;
        }
      }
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

  const DRUM_TO_NOTE_MAP = {
    'kick': 'C4',
    'snare': 'D4',
    'hihat-closed': 'E4',
    'hihat-open': 'F4',
    'clap': 'G4',
    'tom-low': 'G4',
    'tom-high': 'A4',
    'crash': 'B4',
    'cowbell': 'C5'
  };

  window.addEventListener('keydown', e => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        toggleSustain(!audio.sustainPedal);
      }
      return;
    }

    if (e.repeat) return;
    const key = e.key.toLowerCase();
    activeKeysPC.add(key);

    if (state.mode === 'instruments' && audio.instrument === 'drums' && DRUM_PAD_KEY_MAP[key]) {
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
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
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
    if (state.keyboardType === 'normal') {
      const count = state.normalKeyCount || 8;
      const visibleNotes = NORMAL_NOTES.slice(0, count);
      const match = visibleNotes.find(n => n.pcKey === key || n.altKey === key);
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

    document.querySelectorAll('.instrument-card').forEach(card => {
      card.classList.toggle('active', card.dataset.instrument === instName);
    });

    document.querySelectorAll('.qi-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.inst === instName);
    });

    if (dom.drumKitSection) {
      dom.drumKitSection.style.display = instName === 'drums' ? 'flex' : 'none';
    }

    if (playPreview) {
      audio.previewInstrument(instName);
    }
  }

  function triggerDrumPad(drumType) {
    audio.playDrumSound(drumType);

    const pad = document.querySelector(`.drum-pad[data-drum="${drumType}"]`);
    if (pad) {
      pad.classList.add('hit');
      setTimeout(() => pad.classList.remove('hit'), 150);
    }

    // Si está grabando, registrar también la nota equivalente
    const mappedNote = DRUM_TO_NOTE_MAP[drumType] || 'C4';
    if (state.recording.isRecording) {
      const relTime = Date.now() - state.recording.startTime;
      state.recording.events.push({ note: mappedNote, type: 'start', time: relTime });
      state.recording.events.push({ note: mappedNote, type: 'stop', time: relTime + 220 });
      const info = getNoteInfo(mappedNote);
      state.recording.currentNotes.push({
        note: mappedNote,
        label: info.solfege,
        pcKey: info.pcKey,
        color: info.color,
        timeMs: relTime,
        durationMs: 220,
        duration: 0.5,
        _open: false
      });
      updateLiveNoteMonitor(mappedNote, 'recording', `Nota #${state.recording.currentNotes.length}`);
      renderCurrentRecordingStrip();
    } else {
      updateLiveNoteMonitor(mappedNote, 'live');
    }
  }

  // ============================================================
  //  GESTIÓN DE MODOS (NORMAL, COMPLETO, INSTRUMENTOS, CANCIONES, GRABACIONES)
  // ============================================================

  function setMode(newMode) {
    if (newMode !== 'recordings' && newMode !== 'songs') {
      state.previousPlayMode = newMode;
    }
    state.mode = newMode;

    if (newMode === 'normal') {
      state.keyboardType = 'normal';
    } else if (newMode === 'completo') {
      state.keyboardType = 'completo';
    }

    dom.modeButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === newMode);
    });

    const isInstruments = newMode === 'instruments' || newMode === 'piano';

    if (dom.panelNormal) dom.panelNormal.style.display = newMode === 'normal' ? 'block' : 'none';
    if (dom.panelCompleto) dom.panelCompleto.style.display = newMode === 'completo' ? 'block' : 'none';
    if (dom.panelInstruments) dom.panelInstruments.style.display = isInstruments ? 'block' : 'none';
    if (dom.panelSongs) dom.panelSongs.style.display = newMode === 'songs' ? 'block' : 'none';
    if (dom.panelRecordings) dom.panelRecordings.style.display = newMode === 'recordings' ? 'block' : 'none';

    if (newMode === 'recordings') {
      renderRecordingsGallery();
    }

    if (newMode === 'songs') {
      renderSongsList(state.songs.activeCategoryFilter);
    }

    renderKeyboard();

    // Si hay una canción/práctica activa, volver a iluminar la tecla objetivo tras re-renderizar el teclado
    if (state.songs.currentSong && state.songs.submode === 'step') {
      highlightNextSongKey();
    }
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
  //  ESTUDIO DE GRABACIÓN, REPRODUCCIÓN Y LISTADO DE GRABACIONES
  // ============================================================

  function formatTimer(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function extractNotesFromEvents(events) {
    if (!events || events.length === 0) return [];
    const notes = [];
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'start') {
        const norm = normalizeNoteName(ev.note);
        let stopTime = ev.time + 400;
        for (let j = i + 1; j < events.length; j++) {
          if (normalizeNoteName(events[j].note) === norm && events[j].type === 'stop') {
            stopTime = events[j].time;
            break;
          }
        }
        const durationMs = Math.max(120, stopTime - ev.time);
        const info = getNoteInfo(norm);
        notes.push({
          note: norm,
          label: info.solfege,
          pcKey: info.pcKey,
          color: info.color,
          timeMs: ev.time,
          durationMs,
          duration: Math.max(0.25, Math.min(4.0, +(durationMs / 500).toFixed(2)))
        });
      }
    }
    return notes;
  }

  function startRecording() {
    audio.init();
    if (state.recording.isPlaying) {
      stopPlayback();
    }
    if (state.songs.currentSong) {
      exitSongMode();
    }

    state.recording.isRecording = true;
    state.recording.startTime = Date.now();
    state.recording.events = [];
    state.recording.currentNotes = [];
    state.recording.currentDurationSec = 0;
    state.recording.currentInstrument = audio.instrument;
    state.recording.currentKeyboardType = state.keyboardType;
    state.recording.currentRecName = null;

    clearInterval(state.recording.timerInterval);
    if (dom.recTimerDisplay) dom.recTimerDisplay.textContent = '00:00';
    state.recording.timerInterval = setInterval(() => {
      if (!state.recording.isRecording) return;
      const elapsed = Date.now() - state.recording.startTime;
      if (dom.recTimerDisplay) dom.recTimerDisplay.textContent = formatTimer(elapsed);
    }, 200);

    updateRecorderStudioUI();
    renderCurrentRecordingStrip();
    updateLiveNoteMonitor(null);
    if (dom.liveNoteModeTag) dom.liveNoteModeTag.textContent = '🔴 GRABANDO... ¡TOCA EL PIANO!';
    if (dom.liveNoteNameText) dom.liveNoteNameText.textContent = 'Esperando primera nota...';
    if (dom.liveNoteSubText) dom.liveNoteSubText.textContent = 'Cada nota que toques quedará guardada';
  }

  function stopRecording() {
    if (!state.recording.isRecording) return;
    state.recording.isRecording = false;
    clearInterval(state.recording.timerInterval);

    const rawElapsedMs = Date.now() - state.recording.startTime;

    // Cerrar cualquier nota que haya quedado abierta al pulsar Parar
    state.recording.currentNotes.forEach(item => {
      if (item._open) {
        item._open = false;
        item.durationMs = Math.max(150, rawElapsedMs - item.timeMs);
        item.duration = Math.max(0.25, Math.min(4.0, +(item.durationMs / 500).toFixed(2)));
        state.recording.events.push({
          note: item.note,
          type: 'stop',
          time: rawElapsedMs
        });
      }
      delete item._open;
    });

    // Normalizar silencio inicial largo para que al reproducir empiece sin demora
    if (state.recording.currentNotes.length > 0) {
      const firstNoteTime = state.recording.currentNotes[0].timeMs;
      const offset = firstNoteTime > 250 ? firstNoteTime - 150 : 0;
      if (offset > 0) {
        state.recording.currentNotes.forEach(n => {
          n.timeMs = Math.max(0, n.timeMs - offset);
        });
        state.recording.events.forEach(ev => {
          ev.time = Math.max(0, ev.time - offset);
        });
      }

      // Calcular duraciones relativas entre notas para los modos Ritmo y Cascada
      for (let i = 0; i < state.recording.currentNotes.length; i++) {
        const cur = state.recording.currentNotes[i];
        const next = state.recording.currentNotes[i + 1];
        const stepGapMs = next ? Math.max(200, next.timeMs - cur.timeMs) : Math.max(400, cur.durationMs);
        cur.duration = Math.max(0.3, Math.min(3.0, +(stepGapMs / 500).toFixed(2)));
      }

      const lastNote = state.recording.currentNotes[state.recording.currentNotes.length - 1];
      const totalMs = lastNote.timeMs + lastNote.durationMs;
      state.recording.currentDurationSec = +(totalMs / 1000).toFixed(1);
      if (dom.recTimerDisplay) dom.recTimerDisplay.textContent = formatTimer(totalMs);
    } else {
      state.recording.currentDurationSec = 0;
      if (dom.recTimerDisplay) dom.recTimerDisplay.textContent = '00:00';
    }

    updateRecorderStudioUI();
    renderCurrentRecordingStrip();
  }

  function stopPlayback() {
    state.recording.playbackTimers.forEach(id => clearTimeout(id));
    state.recording.playbackTimers = [];
    state.recording.isPlaying = false;
    state.recording.playingRecId = null;
    clearInterval(state.recording.timerInterval);

    // Liberar todas las teclas activas
    document.querySelectorAll('.piano-key.active, .piano-key.playback-active').forEach(el => {
      const note = el.dataset.note;
      if (note) audio.stopNote(note);
      el.classList.remove('active', 'playback-active');
      const tag = el.querySelector('.playback-key-tag');
      if (tag) tag.remove();
    });

    // Quitar resaltado de reproducción de las fichas de nota
    document.querySelectorAll('.rec-note-chip').forEach(chip => {
      chip.classList.remove('is-playing-now', 'is-played');
    });

    if (dom.recPlaybackStepInfo) dom.recPlaybackStepInfo.textContent = '';
    updateLiveNoteMonitor(null);
    updateRecorderStudioUI();
    renderRecordingsGallery();
  }

  function handleStopButton() {
    if (state.recording.isRecording) {
      stopRecording();
    } else if (state.recording.isPlaying) {
      stopPlayback();
    }
  }

  function playRecordingObject(recObj) {
    if (!recObj) return;
    const notes = (recObj.notes && recObj.notes.length > 0)
      ? recObj.notes
      : extractNotesFromEvents(recObj.events || []);

    if (notes.length === 0) return;

    audio.init();

    // Si estaba grabando, parar primero
    if (state.recording.isRecording) {
      stopRecording();
    }
    // Si ya estaba reproduciendo esta misma grabación, detener
    if (state.recording.isPlaying && state.recording.playingRecId === (recObj.id || 'current')) {
      stopPlayback();
      return;
    }
    if (state.recording.isPlaying) {
      stopPlayback();
    }

    // Cargar las notas de esta grabación en la barra de estudio para seguimiento visual
    state.recording.currentNotes = notes.map(n => ({ ...n }));
    state.recording.currentRecName = recObj.name || 'Grabación actual';
    state.recording.currentDurationSec = recObj.durationSec || state.recording.currentDurationSec || 1;
    state.recording.currentInstrument = recObj.instrument || audio.instrument;

    if (recObj.instrument && recObj.instrument !== audio.instrument) {
      changeInstrument(recObj.instrument, false);
    }

    // Asegurar que las teclas de la grabación estén presentes en el teclado
    ensureKeyboardCoversNotes(notes, recObj.keyboardType || state.keyboardType);

    state.recording.isPlaying = true;
    state.recording.playingRecId = recObj.id || 'current';
    state.recording.playbackTimers = [];

    renderCurrentRecordingStrip();
    updateRecorderStudioUI();
    renderRecordingsGallery();

    const playStartReal = Date.now();
    clearInterval(state.recording.timerInterval);
    state.recording.timerInterval = setInterval(() => {
      if (!state.recording.isPlaying) return;
      if (dom.recTimerDisplay) dom.recTimerDisplay.textContent = formatTimer(Date.now() - playStartReal);
    }, 200);

    let maxEndMs = 0;

    notes.forEach((item, idx) => {
      const startMs = item.timeMs !== undefined ? item.timeMs : idx * 450;
      const durMs = Math.max(140, item.durationMs || 380);
      const endMs = startMs + durMs;
      if (endMs > maxEndMs) maxEndMs = endMs;

      // Programar inicio de la nota
      const startTimer = setTimeout(() => {
        if (!state.recording.isPlaying) return;

        pressNote(item.note, true, true);

        const stepLabel = `Nota ${idx + 1} de ${notes.length}`;
        updateLiveNoteMonitor(item.note, 'playback', stepLabel);
        if (dom.recPlaybackStepInfo) {
          dom.recPlaybackStepInfo.textContent = `🔊 ${stepLabel}: ${item.label} (${item.note})`;
        }

        // Iluminar la ficha en la tira de notas principal y en la tarjeta del listado
        highlightPlayingNoteChip(idx, recObj.id);
      }, startMs);

      // Programar fin de la nota
      const stopTimer = setTimeout(() => {
        if (!state.recording.isPlaying) return;
        releaseNote(item.note, true);
        markNoteChipPlayed(idx, recObj.id);
      }, endMs);

      state.recording.playbackTimers.push(startTimer, stopTimer);
    });

    // Al finalizar toda la reproducción
    const finishTimer = setTimeout(() => {
      if (!state.recording.isPlaying) return;
      state.recording.isPlaying = false;
      state.recording.playingRecId = null;
      clearInterval(state.recording.timerInterval);
      if (dom.recPlaybackStepInfo) {
        dom.recPlaybackStepInfo.textContent = `✅ Reproducción completada (${notes.length} notas)`;
      }
      updateRecorderStudioUI();
      renderRecordingsGallery();
    }, maxEndMs + 250);

    state.recording.playbackTimers.push(finishTimer);
  }

  function highlightPlayingNoteChip(idx, recId) {
    if (dom.recNotesStrip) {
      const chips = dom.recNotesStrip.querySelectorAll('.rec-note-chip');
      chips.forEach((chip, i) => {
        chip.classList.toggle('is-playing-now', i === idx);
        if (i < idx) chip.classList.add('is-played');
      });
      const activeChip = chips[idx];
      if (activeChip && typeof activeChip.scrollIntoView === 'function') {
        activeChip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }

    if (recId && dom.recordingsListContainer) {
      const card = dom.recordingsListContainer.querySelector(`.recording-card[data-rec-id="${recId}"]`);
      if (card) {
        const cardChips = card.querySelectorAll('.rec-note-chip');
        cardChips.forEach((chip, i) => {
          chip.classList.toggle('is-playing-now', i === idx);
          if (i < idx) chip.classList.add('is-played');
        });
      }
    }
  }

  function markNoteChipPlayed(idx, recId) {
    if (dom.recNotesStrip) {
      const chips = dom.recNotesStrip.querySelectorAll('.rec-note-chip');
      if (chips[idx]) {
        chips[idx].classList.remove('is-playing-now');
        chips[idx].classList.add('is-played');
      }
    }
    if (recId && dom.recordingsListContainer) {
      const card = dom.recordingsListContainer.querySelector(`.recording-card[data-rec-id="${recId}"]`);
      if (card) {
        const cardChips = card.querySelectorAll('.rec-note-chip');
        if (cardChips[idx]) {
          cardChips[idx].classList.remove('is-playing-now');
          cardChips[idx].classList.add('is-played');
        }
      }
    }
  }

  function renderCurrentRecordingStrip() {
    if (!dom.recNotesStrip) return;
    const notes = state.recording.currentNotes;
    const recTitle = state.recording.currentRecName
      ? `"${state.recording.currentRecName}" (${notes.length} notas):`
      : `Notas de la grabación (${notes.length} ${notes.length === 1 ? 'nota' : 'notas'}):`;

    if (dom.recSequenceHeader) {
      dom.recSequenceHeader.textContent = `🎼 ${recTitle}`;
    }

    if (dom.btnClearRec) {
      dom.btnClearRec.style.display = (!state.recording.isRecording && notes.length > 0) ? 'inline-block' : 'none';
    }

    dom.recNotesStrip.innerHTML = '';

    if (notes.length === 0) {
      if (state.recording.isRecording) {
        dom.recNotesStrip.innerHTML = '<span class="rns-placeholder">🔴 <strong>Grabando...</strong> Toca las teclas del piano y verás aparecer cada nota aquí en tiempo real.</span>';
      } else {
        dom.recNotesStrip.innerHTML = '<span class="rns-placeholder">Pulsa <strong>🔴 Iniciar Grabar</strong> y toca el piano. Aquí se guardarán todas las notas para que puedas verlas, reproducirlas y practicarlas.</span>';
      }
      return;
    }

    notes.forEach((item, idx) => {
      const info = getNoteInfo(item.note);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'rec-note-chip';
      chip.dataset.noteIdx = idx;
      chip.style.setProperty('--chip-color', item.color || info.color);
      chip.title = `Nota ${idx + 1}: ${item.label || info.solfege} (${item.note}) — Haz clic para escucharla`;
      chip.innerHTML = `
        <span class="chip-idx">${idx + 1}.</span>
        <span class="chip-solfege">${item.label || info.solfege}</span>
        <span class="chip-pitch">(${item.note})</span>
      `;
      chip.addEventListener('click', () => {
        audio.init();
        pressNote(item.note, true, true);
        updateLiveNoteMonitor(item.note, 'live', `Nota ${idx + 1} de la grabación`);
        setTimeout(() => releaseNote(item.note, true), 320);
      });
      dom.recNotesStrip.appendChild(chip);
    });

    if (state.recording.isRecording) {
      dom.recNotesStrip.scrollLeft = dom.recNotesStrip.scrollWidth;
    }
  }

  function updateRecorderStudioUI() {
    const isRec = state.recording.isRecording;
    const isPlay = state.recording.isPlaying;
    const hasNotes = state.recording.currentNotes.length > 0;
    const savedCount = state.recording.savedRecordings.length;

    if (dom.recorderStudioCard) {
      dom.recorderStudioCard.classList.toggle('is-recording', isRec);
      dom.recorderStudioCard.classList.toggle('is-playing', isPlay);
    }

    if (dom.recStudioDot) {
      dom.recStudioDot.className = 'rec-dot' + (isRec ? ' recording' : isPlay ? ' playing' : '');
    }

    // Botón Iniciar Grabar
    if (dom.btnStartRec) {
      dom.btnStartRec.disabled = isRec;
      dom.btnStartRec.classList.toggle('active-rec', isRec);
      dom.btnStartRec.innerHTML = isRec
        ? '<span class="brc-icon">🔴</span><span class="brc-text">Grabando...</span>'
        : '<span class="brc-icon">🔴</span><span class="brc-text">Iniciar Grabar</span>';
    }

    // Botón Parar
    if (dom.btnStopRec) {
      dom.btnStopRec.disabled = !(isRec || isPlay);
    }

    // Botón Reproducir
    if (dom.btnPlayRec) {
      dom.btnPlayRec.disabled = isRec || !hasNotes;
      dom.btnPlayRec.innerHTML = isPlay
        ? '<span class="brc-icon">🔊</span><span class="brc-text">Reproduciendo...</span>'
        : '<span class="brc-icon">▶</span><span class="brc-text">Reproducir</span>';
    }

    // Botón Guardar
    if (dom.btnSaveRec) {
      dom.btnSaveRec.disabled = isRec || !hasNotes;
    }

    // Botón Practicar
    if (dom.btnPracticeRec) {
      dom.btnPracticeRec.disabled = isRec || !hasNotes;
    }

    // Contadores de grabaciones guardadas
    if (dom.recCountBadge) dom.recCountBadge.textContent = savedCount;
    if (dom.tabRecBadge) dom.tabRecBadge.textContent = savedCount;

    // Estado descriptivo
    let statusText = 'Listo para grabar lo que toques';
    if (isRec) {
      statusText = `🔴 Grabando... (${state.recording.currentNotes.length} notas registradas)`;
    } else if (isPlay) {
      statusText = `🔊 Reproduciendo "${state.recording.currentRecName || 'tu grabación'}"...`;
    } else if (hasNotes) {
      statusText = `✅ Grabación lista (${state.recording.currentNotes.length} notas, ${state.recording.currentDurationSec}s) · Puedes reproducirla, practicarla o guardarla`;
    }
    if (dom.recMainStatus) dom.recMainStatus.textContent = statusText;
    if (dom.recStatus) dom.recStatus.textContent = statusText;

    // Sincronizar botones secundarios del panel Instrumentos
    if (dom.btnRec) {
      dom.btnRec.disabled = isRec;
      dom.btnRec.classList.toggle('recording', isRec);
      dom.btnRec.textContent = isRec ? '🔴 Grabando...' : '🔴 Iniciar Grabar';
    }
    if (dom.btnInstStopRec) dom.btnInstStopRec.disabled = !(isRec || isPlay);
    if (dom.btnInstSaveRec) dom.btnInstSaveRec.disabled = isRec || !hasNotes;
  }

  // ============================================================
  //  GUARDAR GRABACIÓN Y PONER NOMBRE (MODAL + LOCALSTORAGE)
  // ============================================================

  function openSaveRecordingModal(existingRecId = null) {
    if (!dom.saveRecModal) return;

    if (existingRecId) {
      // Modo renombrar grabación existente
      const rec = state.recording.savedRecordings.find(r => r.id === existingRecId);
      if (!rec) return;
      state.recording.renamingRecId = existingRecId;
      if (dom.saveRecModalTitle) dom.saveRecModalTitle.textContent = '✏️ Cambiar Nombre de Grabación';
      if (dom.saveRecModalMeta) {
        dom.saveRecModalMeta.textContent = `${rec.notes.length} notas · ${rec.durationSec || 1}s · ${INSTRUMENT_NAMES[rec.instrument] || '🎹 Piano'}`;
      }
      renderModalNotesPreview(rec.notes);
      if (dom.recNameInput) {
        dom.recNameInput.value = rec.name;
      }
      if (dom.btnSaveAndPracticeRec) dom.btnSaveAndPracticeRec.style.display = 'none';
    } else {
      // Modo guardar grabación actual
      if (state.recording.currentNotes.length === 0) return;
      state.recording.renamingRecId = null;
      if (dom.saveRecModalTitle) dom.saveRecModalTitle.textContent = '💾 Guardar Grabación';
      if (dom.saveRecModalMeta) {
        dom.saveRecModalMeta.textContent = `Has tocado ${state.recording.currentNotes.length} notas (${state.recording.currentDurationSec}s) · ${INSTRUMENT_NAMES[state.recording.currentInstrument] || '🎹 Piano'}`;
      }
      renderModalNotesPreview(state.recording.currentNotes);
      const defaultName = state.recording.currentRecName || ('Mi Melodía ' + (state.recording.savedRecordings.length + 1));
      if (dom.recNameInput) {
        dom.recNameInput.value = defaultName;
      }
      if (dom.btnSaveAndPracticeRec) dom.btnSaveAndPracticeRec.style.display = 'inline-flex';
    }

    dom.saveRecModal.classList.add('active');
    setTimeout(() => {
      if (dom.recNameInput) {
        dom.recNameInput.focus();
        dom.recNameInput.select();
      }
    }, 60);
  }

  function renderModalNotesPreview(notesList) {
    if (!dom.saveRecModalNotes) return;
    dom.saveRecModalNotes.innerHTML = '';
    notesList.forEach((item, idx) => {
      const info = getNoteInfo(item.note);
      const badge = document.createElement('span');
      badge.className = 'rec-note-chip';
      badge.style.setProperty('--chip-color', item.color || info.color);
      badge.innerHTML = `<span class="chip-idx">${idx + 1}.</span><span class="chip-solfege">${item.label || info.solfege}</span><span class="chip-pitch">(${item.note})</span>`;
      dom.saveRecModalNotes.appendChild(badge);
    });
  }

  function closeSaveRecordingModal() {
    if (dom.saveRecModal) dom.saveRecModal.classList.remove('active');
    state.recording.renamingRecId = null;
  }

  function confirmSaveRecording(andPractice = false) {
    const rawName = dom.recNameInput ? dom.recNameInput.value.trim() : '';

    if (state.recording.renamingRecId) {
      const target = state.recording.savedRecordings.find(r => r.id === state.recording.renamingRecId);
      if (target) {
        target.name = rawName || target.name;
        if (state.recording.currentRecName) state.recording.currentRecName = target.name;
        persistRecordings();
        renderSavedRecordingsList();
        renderRecordingsGallery();
        renderCurrentRecordingStrip();
      }
      closeSaveRecordingModal();
      return;
    }

    if (state.recording.currentNotes.length === 0) {
      closeSaveRecordingModal();
      return;
    }

    const defaultName = 'Mi Melodía ' + (state.recording.savedRecordings.length + 1);
    const finalName = rawName || defaultName;
    const notesCopy = state.recording.currentNotes.map(n => ({ ...n }));
    const eventsCopy = state.recording.events.map(e => ({ ...e }));

    const newRec = {
      id: 'rec_' + Date.now(),
      name: finalName,
      date: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      durationSec: state.recording.currentDurationSec || +(notesCopy.length * 0.5).toFixed(1),
      instrument: state.recording.currentInstrument || audio.instrument,
      keyboardType: state.recording.currentKeyboardType || state.keyboardType,
      notes: notesCopy,
      events: eventsCopy
    };

    state.recording.savedRecordings.unshift(newRec);
    state.recording.currentRecName = finalName;
    persistRecordings();
    renderSavedRecordingsList();
    renderRecordingsGallery();
    updateRecorderStudioUI();
    renderCurrentRecordingStrip();
    closeSaveRecordingModal();

    if (dom.recMainStatus) {
      dom.recMainStatus.textContent = `💾 Guardada como "${finalName}" en tu Listado de Grabaciones`;
    }

    if (andPractice) {
      practiceRecording(newRec);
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
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          // Garantizar que grabaciones antiguas tengan también su array `notes`
          state.recording.savedRecordings = parsed.map(rec => {
            const notes = (Array.isArray(rec.notes) && rec.notes.length > 0)
              ? rec.notes
              : extractNotesFromEvents(rec.events || []);
            return {
              ...rec,
              notes,
              instrument: rec.instrument || 'grand-piano',
              durationSec: rec.durationSec || +(notes.length * 0.5).toFixed(1)
            };
          });
        }
      }
    } catch (_) {
      state.recording.savedRecordings = [];
    }
    renderSavedRecordingsList();
    renderRecordingsGallery();
    updateRecorderStudioUI();
  }

  /**
   * Renderiza el desplegable compacto en Modo Instrumentos
   */
  function renderSavedRecordingsList() {
    if (!dom.savedRecordingsList) return;
    dom.savedRecordingsList.innerHTML = '';

    if (state.recording.savedRecordings.length === 0) {
      dom.savedRecordingsList.innerHTML = '<li class="empty-rec">No tienes grabaciones guardadas todavía.</li>';
      return;
    }

    state.recording.savedRecordings.forEach(rec => {
      const li = document.createElement('li');
      li.className = 'saved-rec-item';
      li.innerHTML = `
        <span class="rec-name">🎵 ${rec.name} <small>(${rec.notes.length} notas)</small></span>
        <div class="rec-actions">
          <button class="btn btn-sm btn-play" title="Reproducir">▶</button>
          <button class="btn btn-sm btn-practice-mini" title="Practicar" style="background:#ffb300;color:#000;font-weight:700;">🎓</button>
          <button class="btn btn-sm btn-del" title="Borrar">🗑️</button>
        </div>
      `;

      li.querySelector('.btn-play').addEventListener('click', () => playRecordingObject(rec));
      li.querySelector('.btn-practice-mini').addEventListener('click', () => practiceRecording(rec));
      li.querySelector('.btn-del').addEventListener('click', () => deleteRecordingById(rec.id));

      dom.savedRecordingsList.appendChild(li);
    });
  }

  /**
   * Renderiza el Panel Completo de Listado de Grabaciones (#panelRecordings)
   */
  function renderRecordingsGallery() {
    if (!dom.recordingsListContainer) return;
    dom.recordingsListContainer.innerHTML = '';

    const list = state.recording.savedRecordings;
    if (list.length === 0) {
      const emptyBox = document.createElement('div');
      emptyBox.className = 'empty-recordings-box';
      emptyBox.innerHTML = `
        <span class="erb-icon">🎙️</span>
        <h3 class="erb-title">Aún no tienes grabaciones guardadas</h3>
        <p class="erb-desc">
          Pulsa el botón <strong>🔴 Iniciar Grabar</strong> en la barra inferior, toca cualquier melodía en el piano, pulsa <strong>⏹ Parar</strong> y luego <strong>💾 Guardar y Poner Nombre</strong>. ¡Tus grabaciones aparecerán aquí con todas sus notas para que puedas escucharlas y practicarlas!
        </p>
        <button type="button" class="btn-pill btn-record" id="btnEmptyStartRec">🔴 Empezar a Grabar Ahora</button>
      `;
      dom.recordingsListContainer.appendChild(emptyBox);
      const startBtn = emptyBox.querySelector('#btnEmptyStartRec');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          setMode(state.previousPlayMode || 'normal');
          startRecording();
        });
      }
      return;
    }

    list.forEach(rec => {
      const isPlayingThis = state.recording.isPlaying && state.recording.playingRecId === rec.id;
      const instLabel = INSTRUMENT_NAMES[rec.instrument] || '🎹 Piano';
      const notes = rec.notes || [];

      const card = document.createElement('div');
      card.className = 'recording-card' + (isPlayingThis ? ' playing-card' : '');
      card.dataset.recId = rec.id;

      const notesHtml = notes.map((n, i) => {
        const info = getNoteInfo(n.note);
        return `
          <span class="rec-note-chip" data-note-idx="${i}" data-note-val="${n.note}" style="--chip-color: ${n.color || info.color}" title="Nota ${i + 1}: ${n.label || info.solfege} (${n.note})">
            <span class="chip-idx">${i + 1}.</span>
            <span class="chip-solfege">${n.label || info.solfege}</span>
            <span class="chip-pitch">(${n.note})</span>
          </span>
        `;
      }).join('');

      card.innerHTML = `
        <div class="rc-top">
          <div class="rc-title-wrap">
            <h4 class="rc-title">🎵 ${escapeHtml(rec.name)}</h4>
            <div class="rc-meta">
              <span>📅 ${rec.date || 'Hoy'}</span>
              <span>⏱️ ${rec.durationSec || 1}s</span>
              <span>🎼 ${notes.length} ${notes.length === 1 ? 'nota' : 'notas'}</span>
            </div>
          </div>
          <span class="rc-badge">${instLabel}</span>
        </div>

        <div class="rc-notes-section">
          <span class="rc-notes-label">Notas guardadas para practicar (haz clic en cualquiera para escucharla):</span>
          <div class="rc-notes-list">${notesHtml}</div>
        </div>

        <div class="rc-actions">
          <button type="button" class="rc-btn rc-btn-play" data-action="play">
            ${isPlayingThis ? '⏹ Parar Reproducción' : '▶ Reproducir'}
          </button>
          <button type="button" class="rc-btn rc-btn-practice" data-action="practice">
            🎓 Practicar Grabación
          </button>
          <button type="button" class="rc-btn rc-btn-rename" data-action="rename" title="Cambiar nombre">
            ✏️ Nombre
          </button>
          <button type="button" class="rc-btn rc-btn-delete" data-action="delete" title="Eliminar grabación">
            🗑️ Borrar
          </button>
        </div>
      `;

      // Eventos en fichas de nota dentro de la tarjeta
      card.querySelectorAll('.rec-note-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const noteVal = chip.dataset.noteVal;
          if (noteVal) {
            audio.init();
            pressNote(noteVal, true, true);
            updateLiveNoteMonitor(noteVal, 'live', `De "${rec.name}"`);
            setTimeout(() => releaseNote(noteVal, true), 320);
          }
        });
      });

      card.querySelector('[data-action="play"]').addEventListener('click', () => {
        playRecordingObject(rec);
      });

      card.querySelector('[data-action="practice"]').addEventListener('click', () => {
        practiceRecording(rec);
      });

      card.querySelector('[data-action="rename"]').addEventListener('click', () => {
        openSaveRecordingModal(rec.id);
      });

      card.querySelector('[data-action="delete"]').addEventListener('click', e => {
        const btn = e.currentTarget;
        if (btn.dataset.confirming === 'true') {
          deleteRecordingById(rec.id);
        } else {
          btn.dataset.confirming = 'true';
          btn.textContent = '¿Seguro? Clic para borrar';
          setTimeout(() => {
            if (btn.isConnected) {
              btn.dataset.confirming = 'false';
              btn.textContent = '🗑️ Borrar';
            }
          }, 3000);
        }
      });

      dom.recordingsListContainer.appendChild(card);
    });
  }

  function deleteRecordingById(recId) {
    if (state.recording.isPlaying && state.recording.playingRecId === recId) {
      stopPlayback();
    }
    state.recording.savedRecordings = state.recording.savedRecordings.filter(r => r.id !== recId);
    persistRecordings();
    renderSavedRecordingsList();
    renderRecordingsGallery();
    updateRecorderStudioUI();
    if (state.mode === 'songs') {
      renderSongsList(state.songs.activeCategoryFilter);
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * Convierte una grabación en una canción interactiva y lanza el Modo Práctica
   */
  function practiceRecording(recObj) {
    if (!recObj) return;
    const notes = (recObj.notes && recObj.notes.length > 0)
      ? recObj.notes
      : extractNotesFromEvents(recObj.events || []);

    if (notes.length === 0) return;

    if (state.recording.isPlaying) {
      stopPlayback();
    }
    if (state.recording.isRecording) {
      stopRecording();
    }

    // Cargar las notas en la tira inferior para ver el progreso paso a paso
    state.recording.currentNotes = notes.map(n => ({ ...n }));
    state.recording.currentRecName = recObj.name || 'Mi Grabación';
    renderCurrentRecordingStrip();

    if (recObj.instrument && recObj.instrument !== audio.instrument) {
      changeInstrument(recObj.instrument, false);
    }

    const customSong = {
      id: recObj.id || ('rec_practice_' + Date.now()),
      title: `🎙️ ${recObj.name || 'Mi Grabación'}`,
      artist: `Tu Grabación (${notes.length} notas · ${INSTRUMENT_NAMES[recObj.instrument] || '🎹 Piano'})`,
      icon: '🎙️',
      category: 'Mis Grabaciones',
      difficulty: 1,
      bpm: 100,
      modeCompat: canPlayOnNormalKeyboard(notes) ? ['normal', 'completo', 'instruments', 'piano'] : ['completo', 'instruments', 'piano'],
      desc: `Practica las ${notes.length} notas que tocaste en esta grabación.`,
      isCustomRecording: true,
      keyboardType: recObj.keyboardType || state.keyboardType,
      notes: notes.map((n, idx) => {
        const info = getNoteInfo(n.note);
        return {
          note: normalizeNoteName(n.note),
          label: n.label || info.solfege,
          color: n.color || info.color,
          pcKey: n.pcKey || info.pcKey,
          timeMs: n.timeMs !== undefined ? n.timeMs : idx * 500,
          durationMs: n.durationMs || 400,
          duration: n.duration || 0.8
        };
      })
    };

    selectSong(customSong, 'step');
  }

  // ============================================================
  //  MODO ACADEMIA: CANCIONES Y PRÁCTICA DE GRABACIONES
  // ============================================================

  function getCombinedSongsList() {
    const customSongs = state.recording.savedRecordings.map(rec => ({
      id: rec.id,
      title: rec.name,
      artist: `Mi Grabación (${rec.date || 'Guardada'})`,
      icon: '🎙️',
      category: 'Mis Grabaciones',
      difficulty: 1,
      bpm: 100,
      modeCompat: canPlayOnNormalKeyboard(rec.notes) ? ['normal', 'completo', 'instruments', 'piano'] : ['completo', 'instruments', 'piano'],
      desc: `Notas: ${(rec.notes || []).slice(0, 8).map(n => n.label).join(' → ')}${(rec.notes || []).length > 8 ? '...' : ''}`,
      isCustomRecording: true,
      keyboardType: rec.keyboardType || 'normal',
      instrument: rec.instrument || 'grand-piano',
      notes: (rec.notes || []).map(n => ({
        note: normalizeNoteName(n.note),
        label: n.label || getNoteInfo(n.note).solfege,
        duration: n.duration || 0.8,
        timeMs: n.timeMs,
        durationMs: n.durationMs
      }))
    }));

    const xmasCarols = (window.LeoAdvent && window.LeoAdvent.hasReward('piano_carols_pack')) ? [
      {
        id: 'xmas-noche-de-paz',
        title: 'Noche de Paz',
        artist: '🎄 Villancico de Adviento',
        icon: '🌟',
        category: 'Villancicos · Principiantes',
        difficulty: 1,
        bpm: 84,
        modeCompat: ['normal', 'completo', 'instruments', 'piano'],
        desc: 'El villancico más mágico y tranquilo de la Navidad.',
        notes: [
          { note: 'G4', duration: 0.75, label: 'Sol' }, { note: 'A4', duration: 0.25, label: 'La' }, { note: 'G4', duration: 0.5, label: 'Sol' }, { note: 'E4', duration: 1.0, label: 'Mi' },
          { note: 'G4', duration: 0.75, label: 'Sol' }, { note: 'A4', duration: 0.25, label: 'La' }, { note: 'G4', duration: 0.5, label: 'Sol' }, { note: 'E4', duration: 1.0, label: 'Mi' },
          { note: 'D5', duration: 1.0, label: 'Re5' }, { note: 'D5', duration: 0.5, label: 'Re5' }, { note: 'B4', duration: 1.0, label: 'Si' },
          { note: 'C5', duration: 1.0, label: 'Do5' }, { note: 'C5', duration: 0.5, label: 'Do5' }, { note: 'G4', duration: 1.0, label: 'Sol' }
        ]
      },
      {
        id: 'xmas-campana',
        title: 'Campana sobre Campana',
        artist: '🎄 Villancico Tradicional',
        icon: '🔔',
        category: 'Villancicos · Principiantes',
        difficulty: 1,
        bpm: 104,
        modeCompat: ['normal', 'completo', 'instruments', 'piano'],
        desc: 'Clásico villancico alegre para tocar en familia.',
        notes: [
          { note: 'C4', duration: 0.5, label: 'Do' }, { note: 'F4', duration: 0.5, label: 'Fa' }, { note: 'F4', duration: 0.5, label: 'Fa' }, { note: 'F4', duration: 0.5, label: 'Fa' },
          { note: 'E4', duration: 0.5, label: 'Mi' }, { note: 'F4', duration: 0.5, label: 'Fa' }, { note: 'G4', duration: 1.0, label: 'Sol' },
          { note: 'E4', duration: 0.5, label: 'Mi' }, { note: 'C4', duration: 0.5, label: 'Do' }, { note: 'G4', duration: 0.5, label: 'Sol' }, { note: 'F4', duration: 0.5, label: 'Fa' },
          { note: 'E4', duration: 0.5, label: 'Mi' }, { note: 'G4', duration: 0.5, label: 'Sol' }, { note: 'F4', duration: 1.0, label: 'Fa' }
        ]
      },
      {
        id: 'xmas-merry',
        title: 'Feliz Navidad (We Wish You)',
        artist: '🎄 Especial Adviento',
        icon: '🎅',
        category: 'Villancicos · Principiantes',
        difficulty: 1,
        bpm: 112,
        modeCompat: ['normal', 'completo', 'instruments', 'piano'],
        desc: '¡Celebra la Navidad tocando esta melodía festiva!',
        notes: [
          { note: 'C4', duration: 0.5, label: 'Do' }, { note: 'F4', duration: 0.5, label: 'Fa' }, { note: 'F4', duration: 0.25, label: 'Fa' }, { note: 'G4', duration: 0.25, label: 'Sol' },
          { note: 'F4', duration: 0.25, label: 'Fa' }, { note: 'E4', duration: 0.25, label: 'Mi' }, { note: 'D4', duration: 0.5, label: 'Re' }, { note: 'D4', duration: 0.5, label: 'Re' },
          { note: 'D4', duration: 0.5, label: 'Re' }, { note: 'G4', duration: 0.5, label: 'Sol' }, { note: 'G4', duration: 0.25, label: 'Sol' }, { note: 'A4', duration: 0.25, label: 'La' },
          { note: 'G4', duration: 0.25, label: 'Sol' }, { note: 'F4', duration: 0.25, label: 'Fa' }, { note: 'E4', duration: 0.5, label: 'Mi' }, { note: 'C4', duration: 0.5, label: 'Do' }
        ]
      }
    ] : [];

    return [...customSongs, ...xmasCarols, ...(window.SONGS_DATA || [])];
  }

  function renderSongsList(filterCat = 'all') {
    state.songs.activeCategoryFilter = filterCat;
    if (!dom.songsList) return;
    dom.songsList.innerHTML = '';

    const allSongs = getCombinedSongsList();
    const list = filterCat === 'all'
      ? allSongs
      : allSongs.filter(s => (s.category || '').toLowerCase().includes(filterCat.toLowerCase()));

    if (list.length === 0) {
      dom.songsList.innerHTML = `
        <div class="empty-recordings-box">
          <span class="erb-icon">🎶</span>
          <h3 class="erb-title">No hay canciones en esta categoría todavía</h3>
          <p class="erb-desc">Si buscabas tus grabaciones, graba una melodía y guárdala con nombre para verla aquí también.</p>
        </div>
      `;
      return;
    }

    list.forEach(song => {
      const card = document.createElement('div');
      card.className = 'song-card';
      const stars = '⭐'.repeat(song.difficulty || 1);
      const isNormal = canPlayOnNormalKeyboard(song.notes);

      card.innerHTML = `
        <div class="sc-header">
          <span class="sc-icon">${song.icon}</span>
          <div class="sc-meta">
            <h4 class="sc-title">${escapeHtml(song.title)}</h4>
            <span class="sc-artist">${escapeHtml(song.artist)}</span>
          </div>
        </div>
        <p class="sc-desc">${escapeHtml(song.desc)}</p>
        <div class="sc-footer">
          <span class="sc-cat">${escapeHtml(song.category)}</span>
          <span class="sc-diff" title="Dificultad">${stars}</span>
          ${isNormal ? '<span class="sc-badge-normal">Apta Modo Normal</span>' : ''}
        </div>
      `;

      card.addEventListener('click', () => {
        selectSong(song, song.isCustomRecording ? 'step' : 'rhythm');
      });

      dom.songsList.appendChild(card);
    });
  }

  function selectSong(song, initialSubmode = 'rhythm') {
    if (state.recording.isPlaying) stopPlayback();
    if (state.recording.isRecording) stopRecording();

    state.songs.currentSong = song;
    state.songs.stepIndex = 0;
    state.songs.score = 0;
    state.songs.combo = 0;
    state.songs.maxCombo = 0;
    state.songs.notesHit = 0;
    state.songs.notesMissed = 0;

    // Ajustar el teclado para que todas las notas de la canción o grabación estén visibles
    ensureKeyboardCoversNotes(song.notes, song.keyboardType || state.keyboardType);

    // Cargar las notas en la tira de notas para que el usuario vea toda la secuencia a practicar
    state.recording.currentNotes = song.notes.map((n, idx) => {
      const info = getNoteInfo(n.note);
      return {
        note: normalizeNoteName(n.note),
        label: n.label || info.solfege,
        pcKey: info.pcKey || info.pcKey,
        color: n.color || info.color,
        timeMs: n.timeMs !== undefined ? n.timeMs : idx * 500,
        durationMs: n.durationMs || 400,
        duration: n.duration || 0.8
      };
    });
    state.recording.currentRecName = song.title.replace(/^🎙️\s*/, '');
    renderCurrentRecordingStrip();
    updateRecorderStudioUI();

    // Ocultar temporalmente las galerías grandes para que el teclado y la barra de práctica se vean juntos sin hacer scroll
    if (dom.songsGalleryWrap) dom.songsGalleryWrap.style.display = 'none';
    if (dom.panelRecordings && state.mode === 'recordings') dom.panelRecordings.style.display = 'none';

    if (dom.songPlayerWrap) dom.songPlayerWrap.style.display = 'block';
    if (dom.songPlayerBar) dom.songPlayerBar.style.display = 'flex';
    if (dom.currentSongTitle) dom.currentSongTitle.textContent = song.title;
    if (dom.currentSongArtist) dom.currentSongArtist.textContent = song.artist;

    updateSongScoreUI();
    setSongSubmode(initialSubmode);
  }

  let rhythmTimers = [];
  function clearRhythmTimers() {
    rhythmTimers.forEach(id => clearTimeout(id));
    rhythmTimers = [];
  }

  function setSongSubmode(submode) {
    state.songs.submode = submode;

    if (dom.btnSongRhythm) dom.btnSongRhythm.classList.toggle('active', submode === 'rhythm');
    if (dom.btnSongStep) dom.btnSongStep.classList.toggle('active', submode === 'step');
    if (dom.btnSongWaterfall) dom.btnSongWaterfall.classList.toggle('active', submode === 'waterfall');
    if (dom.btnSongDemo) dom.btnSongDemo.classList.toggle('active', submode === 'demo');

    cancelAnimationFrame(state.songs.waterfallAnimId);
    clearRhythmTimers();
    clearKeyHighlights();

    if (dom.waterfallWrap) {
      dom.waterfallWrap.style.display = submode === 'waterfall' ? 'block' : 'none';
      if (submode === 'waterfall') resizeWaterfallCanvas();
    }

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

  function highlightPracticeChipInStrip(stepIdx) {
    if (!dom.recNotesStrip) return;
    const chips = dom.recNotesStrip.querySelectorAll('.rec-note-chip');
    chips.forEach((chip, i) => {
      chip.classList.remove('is-playing-now');
      chip.classList.toggle('is-practice-target', i === stepIdx);
      chip.classList.toggle('is-played', i < stepIdx);
    });
    const activeChip = chips[stepIdx];
    if (activeChip && typeof activeChip.scrollIntoView === 'function') {
      activeChip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }

  // --- 1. Modo Ritmo en Vivo ---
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

    const beatMs = (60 / (song.bpm || 100)) * 1000;
    let accumulatedTime = 1000;

    if (dom.songStepHint) {
      dom.songStepHint.innerHTML = `🎵 ¡Atento al ritmo! Toca las teclas <strong>cuando se pongan brillantes</strong>...`;
    }

    song.notes.forEach((item, idx) => {
      const normNote = normalizeNoteName(item.note);
      const info = getNoteInfo(normNote);
      const noteTime = accumulatedTime;
      const noteDur = (item.duration || 0.8) * beatMs;

      const antTime = Math.max(0, noteTime - 350);
      rhythmTimers.push(setTimeout(() => {
        if (state.songs.submode !== 'rhythm' || !state.songs.currentSong) return;
        const keyEls = getKeyElementsForNote(normNote);
        keyEls.forEach(el => el.classList.add('rhythm-anticipate'));
      }, antTime));

      rhythmTimers.push(setTimeout(() => {
        if (state.songs.submode !== 'rhythm' || !state.songs.currentSong) return;
        clearKeyHighlights();
        const keyEls = getKeyElementsForNote(normNote);
        keyEls.forEach(el => {
          el.classList.remove('rhythm-anticipate');
          el.classList.add('tutorial-target');
        });

        state.songs.stepIndex = idx;
        state.songs.currentRhythmNote = { ...item, note: normNote };
        state.songs.currentRhythmHit = false;

        highlightPracticeChipInStrip(idx);
        updateLiveNoteMonitor(normNote, 'practice', `¡Toca ahora! Nota ${idx + 1}/${song.notes.length}`);

        if (dom.songStepHint) {
          dom.songStepHint.innerHTML = `✨ ¡TOCA: <strong>${item.label || info.solfege} (${normNote})</strong>! · ${idx + 1}/${song.notes.length}`;
        }

        const windowDuration = Math.min(700, Math.max(340, noteDur * 0.9));
        rhythmTimers.push(setTimeout(() => {
          if (state.songs.submode !== 'rhythm' || !state.songs.currentSong) return;
          if (!state.songs.currentRhythmHit && state.songs.stepIndex === idx) {
            state.songs.notesMissed++;
            state.songs.combo = 0;
            updateSongScoreUI();
          }
          keyEls.forEach(el => el.classList.remove('tutorial-target', 'rhythm-anticipate'));

          if (idx === song.notes.length - 1) {
            setTimeout(finishSong, 600);
          }
        }, windowDuration));

      }, noteTime));

      accumulatedTime += noteDur;
    });
  }

  // --- 2. Modo Paso a Paso (Ideal para practicar grabaciones propias y canciones) ---
  function startStepMode() {
    state.songs.stepIndex = 0;
    state.songs.notesHit = 0;
    state.songs.notesMissed = 0;
    state.songs.combo = 0;
    state.songs.score = 0;
    updateSongScoreUI();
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
    const normNote = normalizeNoteName(currentNoteObj.note);
    const info = getNoteInfo(normNote);
    const keyEls = getKeyElementsForNote(normNote);
    keyEls.forEach(el => {
      el.classList.add('tutorial-target');
    });

    highlightPracticeChipInStrip(state.songs.stepIndex);
    updateLiveNoteMonitor(normNote, 'practice', `Paso ${state.songs.stepIndex + 1} de ${song.notes.length} · Tecla ${info.pcKey || ''}`);

    if (dom.recPlaybackStepInfo) {
      dom.recPlaybackStepInfo.textContent = `🎓 Paso ${state.songs.stepIndex + 1}/${song.notes.length}: Toca ${currentNoteObj.label || info.solfege} (${normNote})`;
    }

    if (dom.songStepHint) {
      let pcKeyText = info.pcKey ? `Pulsa tecla <strong>${info.pcKey}</strong> o haz clic` : 'Haz clic en la tecla iluminada';
      const fingerText = currentNoteObj.finger ? ` · (Dedo ${currentNoteObj.finger})` : '';
      dom.songStepHint.innerHTML = `✨ Toca: <strong>${currentNoteObj.label || info.solfege} (${normNote})</strong> — ${pcKeyText}${fingerText} · [${state.songs.stepIndex + 1}/${song.notes.length}]`;
    }
  }

  function clearKeyHighlights() {
    document.querySelectorAll('.piano-key').forEach(el => {
      el.classList.remove('tutorial-target', 'rhythm-anticipate', 'playback-active');
      const tag = el.querySelector('.playback-key-tag');
      if (tag) tag.remove();
    });
  }

  function evaluateSongNote(playedNote) {
    const song = state.songs.currentSong;
    if (!song) return;
    const normPlayed = normalizeNoteName(playedNote);

    if (state.songs.submode === 'rhythm') {
      const currentObj = state.songs.currentRhythmNote;
      if (currentObj && normalizeNoteName(currentObj.note) === normPlayed && !state.songs.currentRhythmHit) {
        state.songs.currentRhythmHit = true;
        state.songs.notesHit++;
        state.songs.combo++;
        if (state.songs.combo > state.songs.maxCombo) state.songs.maxCombo = state.songs.combo;
        state.songs.score += 150 + state.songs.combo * 20;
        showFloatingHit(normPlayed, '¡PERFECTO AL RITMO! ⭐');
        updateSongScoreUI();

        const keyEls = getKeyElementsForNote(normPlayed);
        keyEls.forEach(el => {
          el.classList.remove('tutorial-target', 'rhythm-anticipate');
          el.classList.add('hit-sparkle');
          setTimeout(() => el.classList.remove('hit-sparkle'), 300);
        });
      } else {
        showFloatingHit(normPlayed, '¡A destiempo!', false);
        state.songs.combo = 0;
        updateSongScoreUI();
      }
    } else if (state.songs.submode === 'step') {
      const targetNoteObj = song.notes[state.songs.stepIndex];
      if (targetNoteObj && normalizeNoteName(targetNoteObj.note) === normPlayed) {
        state.songs.stepIndex++;
        state.songs.notesHit++;
        state.songs.combo++;
        if (state.songs.combo > state.songs.maxCombo) state.songs.maxCombo = state.songs.combo;
        state.songs.score += 100 + state.songs.combo * 10;
        showFloatingHit(normPlayed, '¡MUY BIEN!');
        updateSongScoreUI();
        highlightNextSongKey();
      } else {
        state.songs.combo = 0;
        showFloatingHit(normPlayed, '¡Casi! Toca la tecla brillante', false);
        updateSongScoreUI();
      }
    }
  }

  // --- 3. Modo Cascada (Synthesia) ---
  function startWaterfallMode() {
    clearKeyHighlights();
    const song = state.songs.currentSong;
    if (!song) return;

    resizeWaterfallCanvas();
    state.songs.songStartTime = performance.now();
    state.songs.waterfallNotes = [];

    let currentTimeBeat = 0;
    const beatDurationMs = (60 / (song.bpm || 100)) * 1000;

    song.notes.forEach((item, idx) => {
      const noteStartTime = currentTimeBeat * beatDurationMs;
      const noteLengthMs = (item.duration || 0.8) * beatDurationMs;
      state.songs.waterfallNotes.push({
        idx,
        note: normalizeNoteName(item.note),
        label: item.label || getNoteInfo(item.note).solfege,
        startTimeMs: noteStartTime,
        durationMs: noteLengthMs,
        hit: false,
        missed: false
      });
      currentTimeBeat += (item.duration || 0.8);
    });

    runWaterfallLoop();
  }

  function resizeWaterfallCanvas() {
    if (!dom.waterfallCanvas || !dom.pianoContainer) return;
    const rect = dom.pianoContainer.getBoundingClientRect();
    if (rect.width > 0) {
      dom.waterfallCanvas.width = rect.width;
      dom.waterfallCanvas.height = 180;
    }
  }

  function runWaterfallLoop() {
    const canvas = dom.waterfallCanvas;
    const ctx = dom.waterfallCtx;
    if (!canvas || !ctx || !state.songs.currentSong || state.songs.submode !== 'waterfall') return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const now = performance.now();
    const elapsed = now - state.songs.songStartTime;
    const fallSpeed = 0.22;
    const hitLineY = canvas.height - 10;

    ctx.strokeStyle = 'rgba(255, 179, 0, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, hitLineY);
    ctx.lineTo(canvas.width, hitLineY);
    ctx.stroke();

    let allDone = true;

    state.songs.waterfallNotes.forEach(fn => {
      const targetTimeY = hitLineY - (fn.startTimeMs - elapsed) * fallSpeed;
      const height = Math.max(18, fn.durationMs * fallSpeed);
      const topY = targetTimeY - height;

      if (topY < canvas.height + 40 && topY + height > -40) {
        const keyEls = getKeyElementsForNote(fn.note);
        const keyEl = keyEls[0];
        if (keyEl) {
          const keyRect = keyEl.getBoundingClientRect();
          const containerRect = dom.pianoContainer.getBoundingClientRect();
          const x = keyRect.left - containerRect.left + 4;
          const width = Math.max(16, keyRect.width - 8);

          ctx.fillStyle = fn.hit ? '#4caf50' : (keyEl.classList.contains('black-key') ? '#7c4dff' : '#00e5ff');
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 10;

          roundRect(ctx, x, topY, width, height, 6);
          ctx.fill();
          ctx.shadowBlur = 0;

          // Dibujar nombre de la nota dentro del bloque de cascada
          ctx.fillStyle = '#090510';
          ctx.font = 'bold 11px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(fn.label, x + width / 2, topY + Math.min(height - 4, 14));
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

  // --- 4. Modo Demostración / Escuchar viendo cada nota ---
  function startDemoMode() {
    clearKeyHighlights();
    clearRhythmTimers();
    const song = state.songs.currentSong;
    if (!song) return;

    if (dom.songStepHint) {
      dom.songStepHint.innerHTML = `🎧 Escuchando: <strong>${escapeHtml(song.title)}</strong>... ¡Observa cada nota que suena en tiempo real!`;
    }

    const beatMs = (60 / (song.bpm || 100)) * 1000;
    let accumulatedTime = 0;

    song.notes.forEach((item, idx) => {
      const normNote = normalizeNoteName(item.note);
      const info = getNoteInfo(normNote);
      const noteDelay = song.isCustomRecording && item.timeMs !== undefined ? item.timeMs : accumulatedTime;
      const noteDur = song.isCustomRecording && item.durationMs !== undefined ? item.durationMs : (item.duration || 0.8) * beatMs;

      rhythmTimers.push(setTimeout(() => {
        if (state.songs.submode !== 'demo' || !state.songs.currentSong) return;
        pressNote(normNote, true, true);
        highlightPracticeChipInStrip(idx);
        updateLiveNoteMonitor(normNote, 'playback', `Nota ${idx + 1} de ${song.notes.length}`);
        if (dom.songStepHint) {
          dom.songStepHint.innerHTML = `🔊 Sonando ahora: <strong>${item.label || info.solfege} (${normNote})</strong> · [${idx + 1}/${song.notes.length}]`;
        }

        rhythmTimers.push(setTimeout(() => {
          releaseNote(normNote, true);
        }, noteDur * 0.88));

        if (idx === song.notes.length - 1) {
          rhythmTimers.push(setTimeout(() => {
            if (dom.songStepHint) {
              dom.songStepHint.innerHTML = '✅ ¡Demostración completada! Pulsa <strong>🎓 Paso a Paso</strong> para practicarla tú mismo.';
            }
          }, noteDur + 400));
        }
      }, noteDelay));

      accumulatedTime += noteDur;
    });
  }

  function exitSongMode() {
    state.songs.currentSong = null;
    clearKeyHighlights();
    clearRhythmTimers();
    cancelAnimationFrame(state.songs.waterfallAnimId);
    if (dom.songPlayerWrap) dom.songPlayerWrap.style.display = 'none';
    if (dom.songPlayerBar) dom.songPlayerBar.style.display = 'none';
    if (dom.waterfallWrap) dom.waterfallWrap.style.display = 'none';
    if (dom.recPlaybackStepInfo) dom.recPlaybackStepInfo.textContent = '';

    // Restaurar galerías si estábamos en modo canciones o modo grabaciones
    if (state.mode === 'songs' && dom.songsGalleryWrap) {
      dom.songsGalleryWrap.style.display = 'block';
    } else if (state.mode === 'recordings' && dom.panelRecordings) {
      dom.panelRecordings.style.display = 'block';
      renderRecordingsGallery();
    }

    renderCurrentRecordingStrip();
    updateLiveNoteMonitor(null);
  }

  function updateSongScoreUI() {
    if (dom.songScoreVal) dom.songScoreVal.textContent = state.songs.score;
    if (dom.songComboVal) dom.songComboVal.textContent = state.songs.combo + 'x';
  }

  function showFloatingHit(noteName, text, isGood = true) {
    const keyEls = getKeyElementsForNote(noteName);
    const keyEl = keyEls[0];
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

    clearKeyHighlights();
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
    // Pestañas de modo principal
    dom.modeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        audio.init();
        if (state.songs.currentSong) exitSongMode();
        setMode(btn.dataset.mode);
      });
    });

    // Instrumentos
    if (dom.instrumentSelect) {
      dom.instrumentSelect.addEventListener('change', e => {
        changeInstrument(e.target.value, true);
      });
    }

    document.querySelectorAll('.instrument-card').forEach(card => {
      card.addEventListener('click', () => {
        const inst = card.dataset.instrument;
        if (inst) changeInstrument(inst, true);
      });
    });

    document.querySelectorAll('.qi-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const inst = btn.dataset.inst;
        if (inst) changeInstrument(inst, true);
      });
    });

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

    if (dom.reverbSelect) {
      dom.reverbSelect.addEventListener('change', e => {
        audio.setReverb(e.target.value);
      });
    }

    if (dom.chorusBtn) {
      dom.chorusBtn.addEventListener('click', () => {
        const next = !audio.chorusEnabled;
        audio.setChorus(next);
        dom.chorusBtn.classList.toggle('active', next);
      });
    }

    if (dom.delayBtn) {
      dom.delayBtn.addEventListener('click', () => {
        const next = !audio.delayEnabled;
        audio.setDelay(next);
        dom.delayBtn.classList.toggle('active', next);
      });
    }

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

    // ============================================================
    //  LISTENERS DE GRABADORA, GUARDADO, LISTADO Y PRÁCTICA
    // ============================================================

    if (dom.btnStartRec) dom.btnStartRec.addEventListener('click', startRecording);
    if (dom.btnStopRec) dom.btnStopRec.addEventListener('click', handleStopButton);
    if (dom.btnPlayRec) {
      dom.btnPlayRec.addEventListener('click', () => {
        playRecordingObject({
          id: 'current',
          name: state.recording.currentRecName || 'Toma actual',
          notes: state.recording.currentNotes,
          events: state.recording.events,
          durationSec: state.recording.currentDurationSec,
          instrument: state.recording.currentInstrument,
          keyboardType: state.recording.currentKeyboardType
        });
      });
    }
    if (dom.btnSaveRec) {
      dom.btnSaveRec.addEventListener('click', () => openSaveRecordingModal(null));
    }
    if (dom.btnPracticeRec) {
      dom.btnPracticeRec.addEventListener('click', () => {
        practiceRecording({
          id: 'current_practice',
          name: state.recording.currentRecName || 'Toma actual',
          notes: state.recording.currentNotes,
          events: state.recording.events,
          durationSec: state.recording.currentDurationSec,
          instrument: state.recording.currentInstrument,
          keyboardType: state.recording.currentKeyboardType
        });
      });
    }
    if (dom.btnListRec) {
      dom.btnListRec.addEventListener('click', () => {
        if (state.songs.currentSong) exitSongMode();
        setMode('recordings');
      });
    }
    if (dom.btnClearRec) {
      dom.btnClearRec.addEventListener('click', () => {
        if (state.recording.isPlaying) stopPlayback();
        state.recording.currentNotes = [];
        state.recording.events = [];
        state.recording.currentRecName = null;
        state.recording.currentDurationSec = 0;
        if (dom.recTimerDisplay) dom.recTimerDisplay.textContent = '00:00';
        if (dom.recPlaybackStepInfo) dom.recPlaybackStepInfo.textContent = '';
        renderCurrentRecordingStrip();
        updateRecorderStudioUI();
        updateLiveNoteMonitor(null);
      });
    }

    // Botones equivalentes en Modo Instrumentos y Panel de Grabaciones
    if (dom.btnRec) dom.btnRec.addEventListener('click', startRecording);
    if (dom.btnInstStopRec) dom.btnInstStopRec.addEventListener('click', handleStopButton);
    if (dom.btnInstSaveRec) dom.btnInstSaveRec.addEventListener('click', () => openSaveRecordingModal(null));
    if (dom.btnInstListRec) {
      dom.btnInstListRec.addEventListener('click', () => {
        if (state.songs.currentSong) exitSongMode();
        setMode('recordings');
      });
    }
    if (dom.btnNewRecFromPanel) {
      dom.btnNewRecFromPanel.addEventListener('click', () => {
        setMode(state.previousPlayMode || 'normal');
        startRecording();
      });
    }
    if (dom.btnBackFromRecordings) {
      dom.btnBackFromRecordings.addEventListener('click', () => {
        setMode(state.previousPlayMode || 'normal');
      });
    }

    // Modal Guardar Grabación y Poner Nombre
    if (dom.btnConfirmSaveRec) {
      dom.btnConfirmSaveRec.addEventListener('click', () => confirmSaveRecording(false));
    }
    if (dom.btnSaveAndPracticeRec) {
      dom.btnSaveAndPracticeRec.addEventListener('click', () => confirmSaveRecording(true));
    }
    if (dom.btnCancelSaveRec) {
      dom.btnCancelSaveRec.addEventListener('click', closeSaveRecordingModal);
    }
    if (dom.recNameInput) {
      dom.recNameInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          confirmSaveRecording(false);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeSaveRecordingModal();
        }
      });
    }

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

    // Alternar entre 8 notas y 10 notas en Modo Normal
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

    // Submodos de Canciones y Práctica
    if (dom.btnSongRhythm) dom.btnSongRhythm.addEventListener('click', () => setSongSubmode('rhythm'));
    if (dom.btnSongStep) dom.btnSongStep.addEventListener('click', () => setSongSubmode('step'));
    if (dom.btnSongWaterfall) dom.btnSongWaterfall.addEventListener('click', () => setSongSubmode('waterfall'));
    if (dom.btnSongDemo) dom.btnSongDemo.addEventListener('click', () => setSongSubmode('demo'));
    if (dom.btnSongExit) dom.btnSongExit.addEventListener('click', exitSongMode);

    // Modal de victoria
    if (dom.btnModalRetry) {
      dom.btnModalRetry.addEventListener('click', () => {
        dom.songFinishModal.classList.remove('active');
        if (state.songs.currentSong) {
          selectSong(state.songs.currentSong, state.songs.submode);
        }
      });
    }
    if (dom.btnModalNext) {
      dom.btnModalNext.addEventListener('click', () => {
        const wasCustom = state.songs.currentSong && state.songs.currentSong.isCustomRecording;
        dom.songFinishModal.classList.remove('active');
        exitSongMode();
        setMode(wasCustom ? 'recordings' : 'songs');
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

    window.addEventListener('resize', () => {
      resizeWaterfallCanvas();
    });
  }

  // ============================================================
  //  INICIALIZACIÓN
  // ============================================================

  function init() {
    if (window.LeoAdvent) {
      const chipVill = document.getElementById('chipVillancicos');
      if (chipVill && window.LeoAdvent.hasReward('piano_carols_pack')) {
        chipVill.style.display = '';
      }
      const cardSleigh = document.getElementById('cardSleighBells');
      if (cardSleigh && window.LeoAdvent.hasReward('piano_sleigh_bells')) {
        cardSleigh.style.display = '';
        const rim = document.querySelector('.wood-top-rim');
        if (rim) rim.classList.add('xmas-lights');
      }
    }
    cacheDom();
    setupListeners();
    renderKeyboard();
    loadPersistedRecordings();
    renderSongsList();
    updateRecorderStudioUI();
    renderCurrentRecordingStrip();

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
