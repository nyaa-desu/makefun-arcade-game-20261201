// Harbour Lights — every sound is synthesized with WebAudio at play time.
// No audio files, no network: a tiny oscillator blip per event, and a low
// harbour hum (two detuned sines) that starts on the first input.
export function createAudio() {
  let context = null;
  let hum = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function blip(freqFrom, freqTo, seconds, type, volume) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here never stops the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (!hum) {
        try {
          hum = ctx.createOscillator();
          const humGain = ctx.createGain();
          hum.type = 'sine';
          hum.frequency.value = 55;
          humGain.gain.value = 0.03;
          hum.connect(humGain).connect(ctx.destination);
          hum.start();
        } catch {
          hum = null;
        }
      }
    },
    shoot() { blip(880, 320, 0.09, 'square', 0.05); },
    hit() { blip(520, 180, 0.12, 'triangle', 0.09); },
    sink() { blip(300, 60, 0.25, 'sawtooth', 0.1); },
    nearMiss() { blip(1200, 1800, 0.08, 'sine', 0.07); },
    lampLost() { blip(220, 55, 0.5, 'sawtooth', 0.12); },
    waveClear() { blip(523, 523, 0.1, 'triangle', 0.08); blip(659, 659, 0.12, 'triangle', 0.08); blip(784, 784, 0.18, 'triangle', 0.09); },
    gameOver() { blip(392, 98, 0.8, 'triangle', 0.1); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
