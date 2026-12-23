// Tiny WebAudio synth: engine hum, pickups, boost, hits, fanfare.
'use strict';
const Sfx = (() => {
  let ctx = null, engine = null, engineGain = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 60;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(filt).connect(engineGain).connect(ctx.destination);
      engine.start();
    } catch (e) { ctx = null; }
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    ensure,
    engine(speed01, on) {
      if (!ctx || !engine) return;
      engine.frequency.value = 55 + speed01 * 165;
      engineGain.gain.value = on ? 0.035 + speed01 * 0.03 : 0;
    },
    pickup() { tone(880, 0.12, 'square', 0.1, 1320); },
    boost() { tone(300, 0.45, 'sawtooth', 0.12, 980); },
    shell() { tone(1200, 0.25, 'square', 0.09, 500); },
    hit() { tone(220, 0.35, 'triangle', 0.18, 70); },
    count(final) { tone(final ? 1046 : 523, final ? 0.5 : 0.18, 'square', 0.14); },
    lap() { tone(784, 0.15, 'square', 0.12); setTimeout(() => tone(1046, 0.25, 'square', 0.12), 130); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'square', 0.13), i * 160)); }
  };
})();
