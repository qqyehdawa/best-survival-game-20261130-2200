// Ashenvale — tiny generated sounds (WebAudio oscillators, no files).
// Everything is guarded: if audio is unavailable the game just stays quiet.
export function createAudio() {
  let ctx = null;
  let enabled = true;
  const ensure = () => {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  };
  const blip = (freq, dur, type = "sine", gain = 0.08) => {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === "suspended") void ac.resume();
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(gain, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.connect(g).connect(ac.destination);
      o.start();
      o.stop(ac.currentTime + dur);
    } catch {
      // Stay quiet rather than break the game.
    }
  };
  return {
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    gather() { blip(660, 0.09, "triangle", 0.06); },
    chop() { blip(180, 0.08, "square", 0.05); },
    craft() { blip(523, 0.12, "sine", 0.07); setTimeout(() => blip(784, 0.14, "sine", 0.07), 90); },
    eat() { blip(440, 0.1, "sine", 0.06); },
    growl() {
      if (!enabled) return;
      const ac = ensure();
      if (!ac) return;
      try {
        if (ac.state === "suspended") void ac.resume();
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(70, ac.currentTime);
        o.frequency.linearRampToValueAtTime(48, ac.currentTime + 0.5);
        g.gain.setValueAtTime(0.09, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.55);
        o.connect(g).connect(ac.destination);
        o.start();
        o.stop(ac.currentTime + 0.55);
      } catch { /* quiet */ }
    },
    bite() { blip(120, 0.15, "sawtooth", 0.09); },
    kill() { blip(392, 0.1, "triangle", 0.06); setTimeout(() => blip(262, 0.16, "triangle", 0.06), 80); },
    dawn() { blip(523, 0.15, "sine", 0.05); setTimeout(() => blip(659, 0.2, "sine", 0.05), 120); },
  };
}
