// ============================================================================
// SINTETIZADOR DE AUDIO 16-BIT SNES (Música Chiptune FM + Efectos Marciales)
// ============================================================================

const GameAudio = (() => {
  let ctx = null;
  let muted = false;
  let masterVol = 0.7;
  let musicInterval = null;
  let step = 0;
  let bossTrack = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setVolume(percent) {
    masterVol = Math.max(0, Math.min(1, percent / 100));
  }

  function setMuted(flag) {
    muted = !!flag;
    if (muted) stopMusic();
  }

  function toggleMute() {
    muted = !muted;
    if (muted) stopMusic();
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function playTone(freq, dur, wave = 'square', gainVal = 0.14, slideTo = null, delay = 0) {
    if (muted || masterVol <= 0) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(22, slideTo), t0 + dur);
    }
    const peak = gainVal * masterVol;
    gain.gain.setValueAtTime(0.0008, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.015);
  }

  function playNoise(dur, gainVal = 0.18, centerFreq = 1000, q = 1.1) {
    if (muted || masterVol <= 0) return;
    const ac = ensure();
    if (!ac) return;
    const samples = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, samples, ac.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < samples; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples, 1.45);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerFreq;
    filter.Q.value = q;
    const gain = ac.createGain();
    gain.gain.value = gainVal * masterVol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  const sfx = {
    whiff() {
      playNoise(0.055, 0.09, 1750, 2.0);
      playTone(340, 0.05, 'triangle', 0.07, 150);
    },
    punchHit() {
      playNoise(0.075, 0.22, 950, 0.9);
      playTone(175, 0.075, 'sawtooth', 0.16, 65);
    },
    kickHeavy() {
      playNoise(0.14, 0.28, 620, 0.75);
      playTone(145, 0.15, 'sawtooth', 0.22, 38);
      playTone(290, 0.08, 'square', 0.11, 85, 0.015);
    },
    jump() {
      playTone(215, 0.11, 'square', 0.09, 540);
    },
    special() {
      playNoise(0.28, 0.22, 1250, 0.85);
      [330, 440, 554, 659, 880].forEach((f, i) => {
        playTone(f, 0.1, 'sawtooth', 0.11, f * 1.12, i * 0.042);
      });
    },
    throwScreen() {
      playTone(230, 0.25, 'sawtooth', 0.15, 790);
    },
    glassCrash() {
      playNoise(0.26, 0.32, 2300, 0.7);
      playTone(115, 0.22, 'square', 0.22, 36);
    },
    pickup() {
      [523, 659, 784, 1046].forEach((f, i) => {
        playTone(f, 0.085, 'square', 0.12, null, i * 0.055);
      });
    },
    coin() {
      playTone(988, 0.055, 'square', 0.11, null, 0);
      playTone(1319, 0.13, 'square', 0.12, null, 0.05);
    },
    goBell() {
      playTone(587, 0.09, 'square', 0.12, null, 0);
      playTone(880, 0.15, 'square', 0.14, null, 0.09);
    },
    hurt() {
      playNoise(0.11, 0.22, 480, 1.0);
      playTone(155, 0.14, 'sawtooth', 0.16, 58);
    },
    explosion() {
      playNoise(0.34, 0.34, 320, 0.6);
      playTone(92, 0.28, 'sawtooth', 0.24, 28);
    },
    victory() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      const durs = [0.11, 0.11, 0.11, 0.22, 0.11, 0.4];
      let t = 0;
      notes.forEach((n, i) => {
        playTone(n, durs[i], 'square', 0.14, null, t);
        playTone(n * 0.5, durs[i], 'triangle', 0.1, null, t);
        t += durs[i] + 0.02;
      });
    }
  };

  const streetBass = [110, 110, 130.8, 146.8, 110, 110, 164.8, 146.8, 98, 98, 130.8, 146.8, 164.8, 146.8, 130.8, 98];
  const streetLead = [440, 0, 523.2, 587.3, 659.2, 0, 587.3, 523.2, 392, 0, 440, 523.2, 587.3, 659.2, 523.2, 0];
  const bossBass   = [82.4, 82.4, 98, 82.4, 110, 82.4, 116.5, 110, 82.4, 82.4, 98, 82.4, 123.5, 116.5, 98, 87.3];
  const bossLead   = [329.6, 392, 466.2, 440, 329.6, 0, 466.2, 440, 329.6, 392, 523.2, 493.9, 466.2, 440, 392, 0];

  // Escala pentatónica japonesa Hirajōshi (La - Si - Do - Mi - Fa) para Koto y Shakuhachi en la casa japonesa
  const kotoNotes  = [220, 261.6, 329.6, 440, 349.2, 329.6, 246.9, 220, 261.6, 329.6, 523.2, 493.9, 440, 329.6, 261.6, 0];
  const fluteNotes = [0, 0, 659.2, 0, 0, 0, 523.2, 0, 0, 0, 587.3, 0, 0, 0, 440, 0];
  let currentMode = 'none'; // 'none' | 'title' | 'stage'

  function startTitleMusic() {
    ensure();
    if (musicInterval && currentMode === 'title') return;
    stopMusic();
    currentMode = 'title';
    step = 0;
    musicInterval = setInterval(() => {
      if (muted || masterVol <= 0 || !ctx || ctx.state !== 'running') return;
      const i = step % 16;
      const k = kotoNotes[i];
      if (k > 0) {
        // Cuerda pulsada de Koto japonés
        playTone(k, 0.36, 'triangle', 0.065, k * 0.996);
        playTone(k * 2, 0.14, 'sine', 0.025);
      }
      const fl = fluteNotes[i];
      if (fl > 0) {
        // Soplo suave estilo flauta Shakuhachi
        playTone(fl * 0.985, 0.62, 'sine', 0.04, fl, 0.02);
        playNoise(0.08, 0.015, 2200, 3.5);
      }
      if (i === 0) {
        playTone(110, 0.75, 'sine', 0.045);
      }
      step++;
    }, 280);
  }

  function startMusic(isBoss = false) {
    bossTrack = isBoss;
    ensure();
    if (musicInterval && currentMode === 'stage') return;
    stopMusic();
    currentMode = 'stage';
    step = 0;
    musicInterval = setInterval(() => {
      if (muted || masterVol <= 0 || !ctx || ctx.state !== 'running') return;
      const i = step % 16;
      const bArr = bossTrack ? bossBass : streetBass;
      const lArr = bossTrack ? bossLead : streetLead;

      playTone(bArr[i], 0.13, 'sawtooth', 0.06, bArr[i] * 0.98);
      if (lArr[i] > 0) playTone(lArr[i], 0.13, 'square', 0.045);

      if (i % 4 === 0) playTone(115, 0.07, 'sine', 0.12, 36);
      if (i % 8 === 4) playNoise(0.065, 0.07, 1400, 0.9);
      else if (i % 2 === 1) playNoise(0.022, 0.025, 4500, 3.0);
      step++;
    }, 135);
  }

  function setBossMode(flag) {
    bossTrack = !!flag;
  }

  function stopMusic() {
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
    currentMode = 'none';
  }

  return { ensure, setVolume, setMuted, toggleMute, isMuted, sfx, startTitleMusic, startMusic, setBossMode, stopMusic };
})();
