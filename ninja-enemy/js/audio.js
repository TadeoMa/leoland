// ==========================================
// SONIDO PROCEDURAL Y VIBRACIÓN
// ==========================================

class AudioManager {
  constructor() {
    this.ctx = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(spec) {
    if (!settings.sound) return;
    try {
      const ctx = this.ensureCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const vol = (settings.volume / 100) * (spec.vol !== undefined ? spec.vol : 0.12);
      osc.type = spec.type || 'square';
      const t0 = ctx.currentTime;
      osc.frequency.setValueAtTime(spec.f1, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(spec.f2, 1), t0 + spec.dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + spec.dur);
      osc.start(t0);
      osc.stop(t0 + spec.dur);
    } catch (e) { /* sin audio, sin problema */ }
  }

  play(type) {
    switch (type) {
      case 'slash': this.tone({ type: 'sawtooth', f1: 950, f2: 220, dur: 0.09, vol: 0.15 }); break;
      case 'blade': this.tone({ type: 'sawtooth', f1: 1300, f2: 300, dur: 0.07, vol: 0.16 }); break;
      case 'punch': this.tone({ type: 'square', f1: 180, f2: 90, dur: 0.06, vol: 0.13 }); break;
      case 'punchhit': this.tone({ type: 'sawtooth', f1: 260, f2: 50, dur: 0.16, vol: 0.16 }); break;
      case 'land': this.tone({ type: 'sine', f1: 150, f2: 40, dur: 0.12, vol: 0.1 }); break;
      case 'shuriken': this.tone({ type: 'triangle', f1: 700, f2: 1400, dur: 0.1, vol: 0.1 }); break;
      case 'shurikenhit': this.tone({ type: 'square', f1: 500, f2: 150, dur: 0.08, vol: 0.1 }); break;
      case 'kill': this.tone({ type: 'sawtooth', f1: 320, f2: 90, dur: 0.16 }); break;
      case 'coin': this.tone({ type: 'square', f1: 988, f2: 1500, dur: 0.12 }); break;
      case 'crate': this.tone({ type: 'triangle', f1: 220, f2: 90, dur: 0.1 }); break;
      case 'hit': this.tone({ type: 'sine', f1: 400, f2: 60, dur: 0.4 }); break;
      case 'gateopen': this.tone({ type: 'square', f1: 500, f2: 900, dur: 0.3, vol: 0.13 }); break;
      case 'click': this.tone({ type: 'square', f1: 500, f2: 650, dur: 0.06, vol: 0.08 }); break;
      case 'bossroar': this.tone({ type: 'sawtooth', f1: 140, f2: 60, dur: 0.5, vol: 0.16 }); break;
      case 'bossattack': this.tone({ type: 'square', f1: 200, f2: 700, dur: 0.2, vol: 0.14 }); break;
      case 'bossphase': [0, 0.1].forEach((t, i) => setTimeout(() => this.tone({ type: 'sawtooth', f1: 300 - i * 100, f2: 500 - i * 100, dur: 0.18 }), t * 1000)); break;
      case 'levelcomplete':
        [0, 0.1, 0.2].forEach((t, i) => setTimeout(() => this.tone({ type: 'square', f1: 500 + i * 200, f2: 500 + i * 200, dur: 0.15 }), t * 1000));
        break;
      case 'victory':
        [0, 0.12, 0.24, 0.36].forEach((t, i) => setTimeout(() => this.tone({ type: 'square', f1: 400 + i * 160, f2: 400 + i * 160, dur: 0.2 }), t * 1000));
        break;
      case 'gameover': this.tone({ type: 'sine', f1: 300, f2: 40, dur: 0.6 }); break;
    }
  }

  vibrate(pattern) {
    if (!settings.vibration) return;
    try { navigator.vibrate && navigator.vibrate(pattern); } catch (e) { /* no-op */ }
  }
}
