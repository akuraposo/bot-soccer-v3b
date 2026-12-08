// Tiny WebAudio synth: no audio files, no network. Everything is generated.
export function createSound() {
  let ctx = null;
  function audio() {
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch { return null; }
  }
  function tone(freq, dur, type, vol, when = 0) {
    const ac = audio();
    if (!ac) return;
    try {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ac.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + when);
      o.stop(ac.currentTime + when + dur);
    } catch { /* sound is cosmetic; never break the game */ }
  }
  function noise(dur, vol) {
    const ac = audio();
    if (!ac) return;
    try {
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      const g = ac.createGain();
      src.buffer = buf; g.gain.value = vol;
      src.connect(g).connect(ac.destination);
      src.start();
    } catch { /* cosmetic */ }
  }
  return {
    click() { tone(660, 0.07, 'square', 0.06); },
    kick() { tone(150, 0.09, 'sine', 0.18); noise(0.05, 0.08); },
    pass() { tone(320, 0.06, 'sine', 0.1); },
    whistle(long = false) {
      tone(2350, long ? 0.7 : 0.22, 'square', 0.07);
      if (long) { tone(2350, 0.4, 'square', 0.07, 0.85); tone(2350, 0.6, 'square', 0.07, 1.4); }
    },
    goal() {
      tone(523, 0.16, 'triangle', 0.14);
      tone(659, 0.16, 'triangle', 0.14, 0.14);
      tone(784, 0.3, 'triangle', 0.16, 0.28);
      noise(0.9, 0.12);
    },
  };
}
