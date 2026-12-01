// Synthesised sound effects (Web Audio, no audio files): short oscillators and
// filtered noise bursts. The context is created on the first user gesture; until
// then every call is a no-op, so the title screen stays silent.
let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* audio is garnish; never break the game */ }
}

function noise(dur, gain, freq) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t);
  } catch { /* audio is garnish */ }
}

export function createAudio() {
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plant() { tone(520, 0.12, 'sine', 0.18, 340); tone(780, 0.1, 'sine', 0.1, 900); },
    water() { noise(0.28, 0.16, 2400); tone(300, 0.2, 'sine', 0.05, 180); },
    harvest() { tone(660, 0.09, 'triangle', 0.2, 880); tone(990, 0.12, 'triangle', 0.16, 1320); },
    coin() { tone(1320, 0.08, 'sine', 0.14); tone(1760, 0.14, 'sine', 0.12); },
    error() { tone(160, 0.16, 'square', 0.08, 110); },
    shoo() { noise(0.12, 0.14, 900); tone(440, 0.08, 'sine', 0.1, 660); },
    season() { tone(523, 0.14, 'sine', 0.14); tone(659, 0.14, 'sine', 0.14); tone(784, 0.22, 'sine', 0.14); },
    dayEnd() { tone(392, 0.12, 'triangle', 0.12); tone(523, 0.18, 'triangle', 0.12); },
    over() { tone(392, 0.2, 'triangle', 0.16); tone(330, 0.2, 'triangle', 0.16); tone(262, 0.34, 'triangle', 0.16); },
  };
}
