/**
 * Tu Piano — Motor de Audio Web Audio API
 * Soporte polifónico completo, modelado físico de armónicos de piano,
 * presets de piano eléctrico (FM), órgano, cuerdas, retro y campana,
 * pedal de sustain, reverberación convolutiva procedural, chorus y delay.
 */
class PianoAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.dryGain = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.delayGain = null;

    // Estado de configuración
    this.instrument = 'grand-piano'; // 'grand-piano' | 'rhodes' | 'organ' | 'strings' | 'retro' | 'musicbox'
    this.volume = 0.85;
    this.sustainPedal = false;
    this.reverbType = 'hall'; // 'off' | 'room' | 'hall' | 'cathedral'
    this.chorusEnabled = false;
    this.delayEnabled = false;
    this.octaveShift = 0; // -2 a +2
    this.soundEnabled = true;

    // Voces activas: noteName -> { nodes, note, release }
    this.activeVoices = new Map();
    // Voces retenidas por pedal de sustain
    this.sustainedVoices = new Set();

    // Cache de impulsos para reverb
    this.reverbBuffers = {};
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      console.warn('Web Audio API no está disponible en este navegador.');
      return;
    }

    this.ctx = new AudioContextClass();

    // Limitador / Compresor Maestro (evita distorsión al tocar acordes complejos)
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
    this.compressor.knee.setValueAtTime(30, this.ctx.currentTime);
    this.compressor.ratio.setValueAtTime(12, this.ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

    // Ganancia Maestra
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);

    // Convolucionador de Reverberación
    this.reverbNode = this.ctx.createConvolver();
    this.reverbGain = this.ctx.createGain();
    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
    this.reverbGain.gain.setValueAtTime(0.35, this.ctx.currentTime);

    // Delay / Eco
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.setValueAtTime(0.32, this.ctx.currentTime);
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.setValueAtTime(0.35, this.ctx.currentTime);
    this.delayGain = this.ctx.createGain();
    this.delayGain.gain.setValueAtTime(0.0, this.ctx.currentTime);

    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayNode.connect(this.delayGain);
    this.delayGain.connect(this.compressor);

    // Conexiones de salida
    this.dryGain.connect(this.compressor);
    this.reverbNode.connect(this.reverbGain);
    this.reverbGain.connect(this.compressor);
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Pre-generar buffers de reverb procedural
    this.reverbBuffers['room'] = this.createImpulseResponse(1.2, 2.5);
    this.reverbBuffers['hall'] = this.createImpulseResponse(2.4, 2.0);
    this.reverbBuffers['cathedral'] = this.createImpulseResponse(4.2, 1.5);
    this.setReverb(this.reverbType);
  }

  /**
   * Genera una respuesta impulsiva estéreo sintética y orgánica para la reverberación
   */
  createImpulseResponse(duration, decay) {
    if (!this.ctx) return null;
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = this.ctx.createBuffer(2, length, rate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = i / length;
      // Curva de decaimiento exponencial natural
      const env = Math.pow(1 - n, decay);
      left[i] = (Math.random() * 2 - 1) * env;
      right[i] = (Math.random() * 2 - 1) * env;
    }
    return impulse;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setInstrument(type) {
    this.instrument = type;
  }

  setSustain(enabled) {
    this.sustainPedal = !!enabled;
    if (!this.sustainPedal) {
      // Liberar todas las notas que estaban esperando el pedal
      this.sustainedVoices.forEach(voice => {
        voice.stop(0.12);
      });
      this.sustainedVoices.clear();
    }
  }

  setReverb(type) {
    this.reverbType = type;
    if (!this.reverbGain || !this.ctx) return;

    if (type === 'off') {
      this.reverbGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    } else {
      const buffer = this.reverbBuffers[type] || this.reverbBuffers['hall'];
      if (buffer) {
        this.reverbNode.buffer = buffer;
        const level = type === 'room' ? 0.25 : type === 'hall' ? 0.45 : 0.65;
        this.reverbGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.05);
      }
    }
  }

  setChorus(enabled) {
    this.chorusEnabled = !!enabled;
  }

  setDelay(enabled) {
    this.delayEnabled = !!enabled;
    if (this.delayGain && this.ctx) {
      this.delayGain.gain.setTargetAtTime(this.delayEnabled ? 0.35 : 0.0, this.ctx.currentTime, 0.05);
    }
  }

  setOctaveShift(shift) {
    this.octaveShift = Math.max(-2, Math.min(2, shift));
  }

  // Conversor de nombre de nota (ej: 'C4', 'F#5') a frecuencia en Hz
  noteToFreq(noteName) {
    const noteMap = {
      'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
      'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8,
      'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
    };

    const match = noteName.match(/^([A-Ga-g][#b]?)(-?\d+)$/);
    if (!match) return 440;

    const pitch = match[1].charAt(0).toUpperCase() + match[1].slice(1);
    let octave = parseInt(match[2], 10) + this.octaveShift;

    const semitone = noteMap[pitch];
    if (semitone === undefined) return 440;

    // MIDI: C4 = 60, A4 = 69 = 440 Hz
    const midi = (octave + 1) * 12 + semitone;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /**
   * Toca una nota con el instrumento seleccionado
   * @param {string} noteName - Ej: 'C4', 'E4', 'G#4'
   * @param {number} [velocity=1] - Velocidad / fuerza de pulsación (0 a 1)
   */
  startNote(noteName, velocity = 1) {
    if (!this.soundEnabled) return;
    this.init();
    if (!this.ctx) return;

    // Si la voz ya está sonando, apagarla suavemente para evitar colisiones
    if (this.activeVoices.has(noteName)) {
      const oldVoice = this.activeVoices.get(noteName);
      oldVoice.stop(0.04);
      this.activeVoices.delete(noteName);
      this.sustainedVoices.delete(oldVoice);
    }

    const freq = this.noteToFreq(noteName);
    const now = this.ctx.currentTime;

    // Modo Batería: mapear notas de teclado a sonidos de percusión reales
    if (this.instrument === 'drums') {
      const drumMap = {
        'C4': 'kick',
        'C#4': 'cowbell',
        'D4': 'snare',
        'D#4': 'clap',
        'E4': 'hihat-closed',
        'F4': 'hihat-open',
        'F#4': 'tom-low',
        'G4': 'tom-low',
        'G#4': 'tom-high',
        'A4': 'tom-high',
        'A#4': 'crash',
        'B4': 'crash',
        'C5': 'kick',
        'C#5': 'cowbell',
        'D5': 'snare',
        'D#5': 'clap',
        'E5': 'hihat-closed',
        'F5': 'hihat-open',
        'G5': 'tom-high',
        'A5': 'crash',
        'B5': 'cowbell'
      };
      const drumType = drumMap[noteName] || 'kick';
      this.playDrumSound(drumType, velocity);
      const voice = {
        note: noteName,
        gainNode: null,
        oscillators: [],
        stop: () => {}
      };
      this.activeVoices.set(noteName, voice);
      return voice;
    }

    const voiceGain = this.ctx.createGain();

    // Conectar voz al bus principal y efectos
    voiceGain.connect(this.dryGain);
    if (this.reverbType !== 'off') {
      voiceGain.connect(this.reverbNode);
    }
    if (this.delayEnabled) {
      voiceGain.connect(this.delayNode);
    }

    const oscillators = [];
    let stopFn = null;

    switch (this.instrument) {
      case 'flute': // Flauta dulce con aire y vibrato
        stopFn = this.synthesizeFlute(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'guitar': // Guitarra acústica punteada con resonancia de madera
        stopFn = this.synthesizeGuitar(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'trumpet': // Trompeta brillante y enérgica
        stopFn = this.synthesizeTrumpet(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'rhodes': // Piano Eléctrico FM cálido
        stopFn = this.synthesizeRhodes(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'organ': // Órgano con armónicos drawbar
        stopFn = this.synthesizeOrgan(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'strings': // Cuerdas orquestales etéreas
        stopFn = this.synthesizeStrings(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'retro': // 8-bit Chiptune nostálgico
        stopFn = this.synthesizeRetro(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'musicbox': // Campana / Marimba brillante
        stopFn = this.synthesizeMusicBox(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'sleigh-bells': // Cascabeles Mágicos y Celesta de Navidad
        stopFn = this.synthesizeSleighBells(freq, velocity, now, voiceGain, oscillators);
        break;
      case 'grand-piano':
      default: // Piano de cola acústico con resonancia de armónicos
        stopFn = this.synthesizeGrandPiano(freq, velocity, now, voiceGain, oscillators);
        break;
    }

    const voice = {
      note: noteName,
      gainNode: voiceGain,
      oscillators,
      stop: (relTime = 0.15) => {
        stopFn(relTime);
      }
    };

    this.activeVoices.set(noteName, voice);
    return voice;
  }

  /**
   * Libera una nota (tecla levantada)
   */
  stopNote(noteName) {
    const voice = this.activeVoices.get(noteName);
    if (!voice) return;

    if (this.sustainPedal) {
      // Si el pedal está pisado, la voz sigue sonando hasta que se levante el pedal
      this.sustainedVoices.add(voice);
      this.activeVoices.delete(noteName);
    } else {
      voice.stop(0.14);
      this.activeVoices.delete(noteName);
    }
  }

  /**
   * Toca una nota con duración fija (para canciones, tutoriales y demos)
   */
  playNoteDuration(noteName, duration = 0.5, velocity = 1) {
    const voice = this.startNote(noteName, velocity);
    if (voice) {
      setTimeout(() => {
        this.stopNote(noteName);
      }, duration * 1000);
    }
  }

  // ============================================================
  //  SÍNTESIS DE INSTRUMENTOS
  // ============================================================

  /**
   * Piano Acústico de Cola:
   * Multi-oscilador armónico con ataque percusivo de martillo de fieltro,
   * dispersión de cuerdas y decaimiento dependiente del registro.
   */
  synthesizeGrandPiano(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    // Frecuencias más altas decaen mucho más rápido (como en un piano real)
    const decayDuration = Math.max(1.2, 5.0 - Math.log2(freq / 55) * 0.7);

    // Amplitud base según velocidad
    const baseAmp = 0.65 * velocity;

    // Ataque percusivo del martillo (golpe mecánico breve)
    const hammer = ctx.createBufferSource();
    const hammerLen = Math.floor(ctx.sampleRate * 0.015);
    const hammerBuffer = ctx.createBuffer(1, hammerLen, ctx.sampleRate);
    const hammerData = hammerBuffer.getChannelData(0);
    for (let i = 0; i < hammerLen; i++) {
      hammerData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (hammerLen * 0.25));
    }
    hammer.buffer = hammerBuffer;

    const hammerFilter = ctx.createBiquadFilter();
    hammerFilter.type = 'bandpass';
    hammerFilter.frequency.setValueAtTime(freq * 2.5, now);
    hammerFilter.Q.setValueAtTime(3.0, now);

    const hammerGain = ctx.createGain();
    hammerGain.gain.setValueAtTime(baseAmp * 0.45, now);
    hammerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

    hammer.connect(hammerFilter);
    hammerFilter.connect(hammerGain);
    hammerGain.connect(outputGain);
    hammer.start(now);
    hammer.stop(now + 0.03);

    // Armónicos del piano: Fundamental + Armónicos 2, 3, 4, 5, 6
    const harmonics = [
      { mult: 1.0,  amp: 1.0,  decayMul: 1.0,  detune: -1.2 },
      { mult: 1.0,  amp: 0.9,  decayMul: 1.0,  detune: 1.2 },
      { mult: 2.0,  amp: 0.55, decayMul: 0.75, detune: -0.6 },
      { mult: 3.01, amp: 0.28, decayMul: 0.55, detune: 0.8 },
      { mult: 4.02, amp: 0.15, decayMul: 0.40, detune: -1.0 },
      { mult: 5.04, amp: 0.08, decayMul: 0.28, detune: 1.5 }
    ];

    const hGains = [];
    harmonics.forEach(h => {
      const osc = ctx.createOscillator();
      const hGain = ctx.createGain();

      osc.type = h.mult === 1.0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * h.mult, now);
      osc.detune.setValueAtTime(h.detune + (this.chorusEnabled ? Math.sin(freq) * 7 : 0), now);

      const peakAmp = baseAmp * h.amp;
      hGain.gain.setValueAtTime(0.0001, now);
      // Ataque instantáneo de martillo (2-3 ms)
      hGain.gain.linearRampToValueAtTime(peakAmp, now + 0.003);
      // Caída natural exponencial
      const decayTime = decayDuration * h.decayMul;
      hGain.gain.exponentialRampToValueAtTime(0.0001, now + decayTime);

      osc.connect(hGain);
      hGain.connect(outputGain);
      osc.start(now);
      oscillators.push(osc);
      hGains.push({ gainNode: hGain, peakAmp });
    });

    return (relTime = 0.12) => {
      const stopNow = ctx.currentTime;
      hGains.forEach(({ gainNode }) => {
        gainNode.gain.cancelScheduledValues(stopNow);
        gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), stopNow);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      });
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
      }, relTime * 1000 + 40);
    };
  }

  /**
   * Piano Eléctrico (Rhodes):
   * Síntesis FM con campana cristalina metálica en el ataque
   * y tono cálido aterciopelado.
   */
  synthesizeRhodes(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseAmp = 0.55 * velocity;

    // Portadora (Carrier)
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);

    // Modulador (Modulator)
    const modulator = ctx.createOscillator();
    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(freq * 2.0, now); // Armónico 2x para campana típica de tine

    const modGain = ctx.createGain();
    const modDepth = freq * 1.8 * velocity;
    modGain.gain.setValueAtTime(modDepth, now);
    modGain.gain.exponentialRampToValueAtTime(modDepth * 0.08, now + 0.28);
    modGain.gain.exponentialRampToValueAtTime(0.01, now + 2.0);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    // Segundo armónico cálido
    const warmSub = ctx.createOscillator();
    warmSub.type = 'triangle';
    warmSub.frequency.setValueAtTime(freq, now);
    warmSub.detune.setValueAtTime(this.chorusEnabled ? 8 : 2, now);

    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, now);
    mainGain.gain.linearRampToValueAtTime(baseAmp, now + 0.005);
    mainGain.gain.exponentialRampToValueAtTime(baseAmp * 0.5, now + 0.4);
    mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);

    carrier.connect(mainGain);
    warmSub.connect(mainGain);
    mainGain.connect(outputGain);

    carrier.start(now);
    modulator.start(now);
    warmSub.start(now);
    oscillators.push(carrier, modulator, warmSub);

    return (relTime = 0.16) => {
      const stopNow = ctx.currentTime;
      mainGain.gain.cancelScheduledValues(stopNow);
      mainGain.gain.setValueAtTime(Math.max(0.0001, mainGain.gain.value), stopNow);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
      }, relTime * 1000 + 40);
    };
  }

  /**
   * Órgano (Organ):
   * Sonido sostenido con timbres de drawbars (16', 8', 4', 2' y 5 1/3')
   */
  synthesizeOrgan(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseAmp = 0.45 * velocity;

    const drawbars = [
      { mult: 0.5, amp: 0.6 },
      { mult: 1.0, amp: 1.0 },
      { mult: 1.5, amp: 0.4 },
      { mult: 2.0, amp: 0.5 },
      { mult: 4.0, amp: 0.25 }
    ];

    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, now);
    mainGain.gain.linearRampToValueAtTime(baseAmp, now + 0.008);

    drawbars.forEach(d => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * d.mult, now);
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(d.amp, now);
      osc.connect(subGain);
      subGain.connect(mainGain);
      osc.start(now);
      oscillators.push(osc);
    });

    mainGain.connect(outputGain);

    return (relTime = 0.08) => {
      const stopNow = ctx.currentTime;
      mainGain.gain.cancelScheduledValues(stopNow);
      mainGain.gain.setValueAtTime(Math.max(0.0001, mainGain.gain.value), stopNow);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
      }, relTime * 1000 + 40);
    };
  }

  /**
   * Cuerdas Orquestales Sintetizadas (Synth Strings / Pad):
   * Ataque suave y envolvente orquestal etérea
   */
  synthesizeStrings(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseAmp = 0.48 * velocity;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 3.5, now);
    filter.Q.setValueAtTime(2.0, now);

    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, now);
    mainGain.gain.linearRampToValueAtTime(baseAmp, now + 0.12); // Ataque suave

    // Doblado estéreo con desafinación
    [-9, 0, 9].forEach(det => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(det, now);
      osc.connect(filter);
      osc.start(now);
      oscillators.push(osc);
    });

    filter.connect(mainGain);
    mainGain.connect(outputGain);

    return (relTime = 0.35) => {
      const stopNow = ctx.currentTime;
      mainGain.gain.cancelScheduledValues(stopNow);
      mainGain.gain.setValueAtTime(Math.max(0.0001, mainGain.gain.value), stopNow);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
      }, relTime * 1000 + 40);
    };
  }

  /**
   * 8-Bit / Retro Chiptune:
   * Sonido clásico de consola arcade vintage con onda cuadrada
   */
  synthesizeRetro(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseAmp = 0.4 * velocity;

    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);

    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, now);
    mainGain.gain.linearRampToValueAtTime(baseAmp, now + 0.002);
    mainGain.gain.exponentialRampToValueAtTime(baseAmp * 0.7, now + 0.15);
    mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    osc.connect(mainGain);
    mainGain.connect(outputGain);

    osc.start(now);
    oscillators.push(osc);

    return (relTime = 0.05) => {
      const stopNow = ctx.currentTime;
      mainGain.gain.cancelScheduledValues(stopNow);
      mainGain.gain.setValueAtTime(Math.max(0.0001, mainGain.gain.value), stopNow);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
      }, relTime * 1000 + 40);
    };
  }

  /**
   * Caja de Música / Campana / Marimba:
   * Timbre cristalino con ataque percusivo y armónicos altos
   */
  synthesizeMusicBox(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseAmp = 0.5 * velocity;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 3.0, now); // Armónico brillante

    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, now);
    mainGain.gain.linearRampToValueAtTime(baseAmp, now + 0.002);
    mainGain.gain.exponentialRampToValueAtTime(baseAmp * 0.25, now + 0.18);
    mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.35, now);

    osc1.connect(mainGain);
    osc2.connect(gain2);
    gain2.connect(mainGain);
    mainGain.connect(outputGain);

    osc1.start(now);
    osc2.start(now);
    oscillators.push(osc1, osc2);

    return (relTime = 0.12) => {
      const stopNow = ctx.currentTime;
      mainGain.gain.cancelScheduledValues(stopNow);
      mainGain.gain.setValueAtTime(Math.max(0.0001, mainGain.gain.value), stopNow);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
      }, relTime * 1000 + 40);
    };
  }

  /**
   * Flauta Dulce:
   * Timbre puro senoidal con armónico cálido, componente de aliento/aire (breath noise)
   * y vibrato expresivo suave.
   */
  synthesizeFlute(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseAmp = 0.52 * velocity;

    // Oscilador senoidal puro (fundamental de flauta)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Oscilador triangular sutil (segundo armónico para calidez de madera)
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.14, now);

    // LFO para vibrato natural de aliento humano
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(5.2, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.0001, now);
    lfoGain.gain.setValueAtTime(0.0001, now + 0.12);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.018, now + 0.45);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);
    lfo.start(now);
    oscillators.push(lfo);

    // Ruido de aliento (respiración / viento en el bisel)
    const breathLen = Math.floor(ctx.sampleRate * 0.35);
    const breathBuf = ctx.createBuffer(1, breathLen, ctx.sampleRate);
    const bData = breathBuf.getChannelData(0);
    for (let i = 0; i < breathLen; i++) {
      bData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (breathLen * 0.28));
    }
    const breath = ctx.createBufferSource();
    breath.buffer = breathBuf;
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.setValueAtTime(Math.min(freq * 2.2, 4200), now);
    breathFilter.Q.setValueAtTime(3.8, now);
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, now);
    breathGain.gain.linearRampToValueAtTime(baseAmp * 0.16, now + 0.02);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    breath.connect(breathFilter);
    breathFilter.connect(breathGain);
    breathGain.connect(outputGain);
    breath.start(now);

    // Envolvente principal con ataque dulce de viento (~35ms)
    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, now);
    mainGain.gain.linearRampToValueAtTime(baseAmp, now + 0.038);
    mainGain.gain.setValueAtTime(baseAmp, now + 0.1);

    osc1.connect(mainGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(mainGain);
    mainGain.connect(outputGain);

    osc1.start(now);
    osc2.start(now);
    oscillators.push(osc1, osc2);

    return (relTime = 0.1) => {
      const stopNow = ctx.currentTime;
      mainGain.gain.cancelScheduledValues(stopNow);
      mainGain.gain.setValueAtTime(Math.max(0.0001, mainGain.gain.value), stopNow);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
        try { breath.stop(); breath.disconnect(); } catch (_) {}
      }, relTime * 1000 + 40);
    };
  }

  /**
   * Guitarra Acústica:
   * Punteo de púa (pick transient), resonancia de caja de resonancia de madera
   * y armónicos de cuerda con amortiguación rápida de agudos.
   */
  synthesizeGuitar(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseAmp = 0.65 * velocity;

    // Transitorio percusivo de púa / pulsación
    const pickLen = Math.floor(ctx.sampleRate * 0.022);
    const pickBuf = ctx.createBuffer(1, pickLen, ctx.sampleRate);
    const pData = pickBuf.getChannelData(0);
    for (let i = 0; i < pickLen; i++) {
      pData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (pickLen * 0.2));
    }
    const pick = ctx.createBufferSource();
    pick.buffer = pickBuf;
    const pickFilter = ctx.createBiquadFilter();
    pickFilter.type = 'bandpass';
    pickFilter.frequency.setValueAtTime(Math.min(3600, freq * 3.2), now);
    pickFilter.Q.setValueAtTime(2.2, now);
    const pickGain = ctx.createGain();
    pickGain.gain.setValueAtTime(baseAmp * 0.38, now);
    pickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    pick.connect(pickFilter);
    pickFilter.connect(pickGain);
    pickGain.connect(outputGain);
    pick.start(now);

    // Filtro de cuerpo de madera acústica (barrido dinámico)
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(Math.min(5200, freq * 4.8), now);
    bodyFilter.frequency.exponentialRampToValueAtTime(Math.max(140, freq * 1.3), now + 0.75);

    // Resonancia de cavidad de caja de guitarra (180 Hz)
    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.setValueAtTime(180, now);
    bodyPeak.gain.setValueAtTime(4.2, now);
    bodyPeak.Q.setValueAtTime(1.6, now);

    // Osciladores de cuerda
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq, now);

    const strGain = ctx.createGain();
    strGain.gain.setValueAtTime(0.0001, now);
    strGain.gain.linearRampToValueAtTime(baseAmp, now + 0.003); // Golpe rápido de púa
    const stringDecay = Math.max(1.3, 3.8 - Math.log2(freq / 82) * 0.55);
    strGain.gain.exponentialRampToValueAtTime(0.0001, now + stringDecay);

    const g1 = ctx.createGain(); g1.gain.setValueAtTime(0.42, now);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.35, now);
    const g3 = ctx.createGain(); g3.gain.setValueAtTime(0.55, now);

    osc1.connect(g1); g1.connect(bodyFilter);
    osc2.connect(g2); g2.connect(bodyFilter);
    osc3.connect(g3); g3.connect(bodyFilter);

    bodyFilter.connect(bodyPeak);
    bodyPeak.connect(strGain);
    strGain.connect(outputGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    oscillators.push(osc1, osc2, osc3);

    return (relTime = 0.12) => {
      const stopNow = ctx.currentTime;
      strGain.gain.cancelScheduledValues(stopNow);
      strGain.gain.setValueAtTime(Math.max(0.0001, strGain.gain.value), stopNow);
      strGain.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
      }, relTime * 1000 + 40);
    };
  }

  /**
   * Trompeta / Viento Metal:
   * Timbre brillante y enérgico con filtro formante y ataque con punch metálico.
   */
  synthesizeTrumpet(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseAmp = 0.52 * velocity;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(freq, now);
    osc2.detune.setValueAtTime(3.5, now);

    const brassFilter = ctx.createBiquadFilter();
    brassFilter.type = 'lowpass';
    brassFilter.frequency.setValueAtTime(freq * 1.6, now);
    brassFilter.frequency.linearRampToValueAtTime(Math.min(4800, freq * 4.0), now + 0.055);
    brassFilter.Q.setValueAtTime(2.4, now);

    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.0001, now);
    mainGain.gain.linearRampToValueAtTime(baseAmp, now + 0.025);

    const g1 = ctx.createGain(); g1.gain.setValueAtTime(0.72, now);
    const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.28, now);

    osc1.connect(g1); g1.connect(brassFilter);
    osc2.connect(g2); g2.connect(brassFilter);
    brassFilter.connect(mainGain);
    mainGain.connect(outputGain);

    osc1.start(now);
    osc2.start(now);
    oscillators.push(osc1, osc2);

    return (relTime = 0.1) => {
      const stopNow = ctx.currentTime;
      mainGain.gain.cancelScheduledValues(stopNow);
      mainGain.gain.setValueAtTime(Math.max(0.0001, mainGain.gain.value), stopNow);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, stopNow + relTime);
      setTimeout(() => {
        oscillators.forEach(o => { try { o.stop(); o.disconnect(); } catch (_) {} });
      }, relTime * 1000 + 40);
    };
  }

  /**
   * Reproductor de Sonidos de Batería Procedurales (Web Audio API)
   * @param {string} drumType - 'kick' | 'snare' | 'hihat-closed' | 'hihat-open' | 'tom-low' | 'tom-high' | 'crash' | 'clap' | 'cowbell'
   * @param {number} velocity - 0 a 1
   */
  playDrumSound(drumType, velocity = 1) {
    if (!this.soundEnabled) return;
    this.init();
    if (!this.ctx) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this.dryGain;

    switch (drumType) {
      case 'kick': {
        // Bombo: caída de tono sub-grave + transitorio de pegada (punch)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(155, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.08);

        gain.gain.setValueAtTime(0.95 * velocity, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

        // Click inicial de pegada
        const clickOsc = ctx.createOscillator();
        const clickGain = ctx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(450, now);
        clickOsc.frequency.exponentialRampToValueAtTime(60, now + 0.015);
        clickGain.gain.setValueAtTime(0.6 * velocity, now);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

        clickOsc.connect(clickGain);
        clickGain.connect(out);
        clickOsc.start(now);
        clickOsc.stop(now + 0.02);

        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.4);
        break;
      }

      case 'snare': {
        // Caja / Redoblante: parche tonal + ruido blanco arenoso con corte agudo
        const toneOsc = ctx.createOscillator();
        const toneGain = ctx.createGain();
        toneOsc.type = 'triangle';
        toneOsc.frequency.setValueAtTime(190, now);
        toneOsc.frequency.exponentialRampToValueAtTime(110, now + 0.05);
        toneGain.gain.setValueAtTime(0.6 * velocity, now);
        toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

        const noiseLen = Math.floor(ctx.sampleRate * 0.22);
        const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
        const nData = noiseBuf.getChannelData(0);
        for (let i = 0; i < noiseLen; i++) {
          nData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (noiseLen * 0.28));
        }
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuf;

        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.setValueAtTime(850, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.85 * velocity, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

        toneOsc.connect(toneGain);
        toneGain.connect(out);
        toneOsc.start(now);
        toneOsc.stop(now + 0.18);

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(out);
        if (this.reverbType !== 'off') noiseGain.connect(this.reverbNode);
        noise.start(now);
        break;
      }

      case 'hihat-closed': {
        // Charles / Hi-Hat Cerrado: ruido metálico ultra nítido y rápido
        const len = Math.floor(ctx.sampleRate * 0.055);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
        }
        const source = ctx.createBufferSource();
        source.buffer = buf;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(7500, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.7 * velocity, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

        source.connect(hp);
        hp.connect(g);
        g.connect(out);
        source.start(now);
        break;
      }

      case 'hihat-open': {
        // Hi-Hat Abierto: cola metálica brillante que chisporrotea
        const len = Math.floor(ctx.sampleRate * 0.42);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.4));
        }
        const source = ctx.createBufferSource();
        source.buffer = buf;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(6500, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.65 * velocity, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

        source.connect(hp);
        hp.connect(g);
        g.connect(out);
        if (this.reverbType !== 'off') g.connect(this.reverbNode);
        source.start(now);
        break;
      }

      case 'tom-low': {
        // Tom Grave
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125, now);
        osc.frequency.exponentialRampToValueAtTime(62, now + 0.28);
        g.gain.setValueAtTime(0.85 * velocity, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.34);
        break;
      }

      case 'tom-high': {
        // Tom Agudo
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(215, now);
        osc.frequency.exponentialRampToValueAtTime(118, now + 0.22);
        g.gain.setValueAtTime(0.85 * velocity, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.28);
        break;
      }

      case 'crash': {
        // Platillo Crash: explosión metálica brillante con largo decaimiento
        const len = Math.floor(ctx.sampleRate * 1.3);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.42));
        }
        const source = ctx.createBufferSource();
        source.buffer = buf;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(3200, now);

        const bp = ctx.createBiquadFilter();
        bp.type = 'peaking';
        bp.frequency.setValueAtTime(6500, now);
        bp.gain.setValueAtTime(6.0, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.8 * velocity, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

        source.connect(hp);
        hp.connect(bp);
        bp.connect(g);
        g.connect(out);
        if (this.reverbType !== 'off') g.connect(this.reverbNode);
        source.start(now);
        break;
      }

      case 'clap': {
        // Palmas: ráfaga de tres micro-impulsos
        const clapTimes = [0, 0.012, 0.024];
        clapTimes.forEach((delay, idx) => {
          const isFinal = idx === clapTimes.length - 1;
          const len = Math.floor(ctx.sampleRate * (isFinal ? 0.22 : 0.02));
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
          }
          const source = ctx.createBufferSource();
          source.buffer = buf;

          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(1100, now + delay);
          bp.Q.setValueAtTime(2.2, now + delay);

          const g = ctx.createGain();
          g.gain.setValueAtTime(0.75 * velocity, now + delay);
          g.gain.exponentialRampToValueAtTime(0.0001, now + delay + (isFinal ? 0.2 : 0.02));

          source.connect(bp);
          bp.connect(g);
          g.connect(out);
          if (isFinal && this.reverbType !== 'off') g.connect(this.reverbNode);
          source.start(now + delay);
        });
        break;
      }

      case 'cowbell': {
        // Cencerro 808 clásico
        const f1 = 587;
        const f2 = 845;
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        oscA.type = 'square';
        oscB.type = 'square';
        oscA.frequency.setValueAtTime(f1, now);
        oscB.frequency.setValueAtTime(f2, now);

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(800, now);
        bp.Q.setValueAtTime(3.8, now);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.7 * velocity, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

        oscA.connect(bp);
        oscB.connect(bp);
        bp.connect(g);
        g.connect(out);

        oscA.start(now);
        oscB.start(now);
        oscA.stop(now + 0.38);
        oscB.stop(now + 0.38);
        break;
      }

      default:
        break;
    }
  }

  /**
   * Vista previa auditiva inmediata del instrumento seleccionado
   */
  previewInstrument(type) {
    this.init();
    if (type === 'drums') {
      this.playDrumSound('kick', 1);
      setTimeout(() => this.playDrumSound('hihat-closed', 0.8), 120);
      setTimeout(() => this.playDrumSound('snare', 0.9), 240);
      setTimeout(() => this.playDrumSound('crash', 0.8), 380);
    } else {
      const prevInst = this.instrument;
      this.setInstrument(type);
      this.playNoteDuration('C4', 0.22);
      setTimeout(() => this.playNoteDuration('E4', 0.22), 120);
      setTimeout(() => this.playNoteDuration('G4', 0.25), 240);
      setTimeout(() => this.playNoteDuration('C5', 0.45), 360);
    }
  }

  /**
   * Clic sonoro de metrónomo (tiempo fuerte vs débil)
   */
  playMetronomeTick(isAccent = false) {
    if (!this.soundEnabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isAccent ? 1200 : 800, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.035);

    gain.gain.setValueAtTime(isAccent ? 0.6 : 0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  /**
   * Cascabeles Mágicos y Celesta (Recompensa Día 16 del Calendario de Adviento)
   */
  synthesizeSleighBells(freq, velocity, now, outputGain, oscillators) {
    const ctx = this.ctx;
    const baseFn = this.synthesizeMusicBox(freq, velocity, now, outputGain, oscillators);

    // Brillo de octava alta estilo celesta + pulso de cascabel
    const shimmer = ctx.createOscillator();
    const shGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(freq * 3, now);
    shGain.gain.setValueAtTime(0.14 * velocity, now);
    shGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    shimmer.connect(shGain);
    shGain.connect(outputGain);
    shimmer.start(now);
    shimmer.stop(now + 0.48);
    oscillators.push(shimmer);

    // Tintineo metálico suave de cascabeles
    [0, 0.055].forEach(delay => {
      const bell = ctx.createOscillator();
      const bg = ctx.createGain();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(3400 + (freq % 500), now + delay);
      bg.gain.setValueAtTime(0.045 * velocity, now + delay);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.07);
      bell.connect(bg);
      bg.connect(outputGain);
      bell.start(now + delay);
      bell.stop(now + delay + 0.08);
      oscillators.push(bell);
    });

    return baseFn;
  }
}

// Exportar instancia global
window.PianoAudioEngine = PianoAudioEngine;
