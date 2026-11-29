// All sound is synthesised with WebAudio: short oscillator blips and filtered
// noise bursts, no audio files and no network. The context is created lazily
// on the first user gesture (browsers block audio before one) and every call
// is guarded so a silent environment never breaks the game.

let context = null;
let noiseBuffer = null;

function ensureContext() {
  if (context) return context;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  try {
    context = new AudioContext();
    const length = Math.floor(context.sampleRate * 0.5);
    noiseBuffer = context.createBuffer(1, length, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  } catch {
    context = null;
  }
  return context;
}

/** Call from any real user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function tone(freqFrom, freqTo, seconds, type, gainValue, when = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(1, freqFrom), start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), start + seconds);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noise(seconds, filterFreq, gainValue, when = 0) {
  const ctx = ensureContext();
  if (!ctx || !noiseBuffer) return;
  const start = ctx.currentTime + when;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterFreq * 0.25), start + seconds);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(start);
  source.stop(start + seconds + 0.02);
}

/** Play one named effect. Unknown names are ignored. */
export function playSound(name) {
  switch (name) {
    case 'punch':
      noise(0.09, 900, 0.5);
      tone(180, 70, 0.1, 'sine', 0.5);
      break;
    case 'kick':
      noise(0.14, 600, 0.55);
      tone(130, 45, 0.16, 'sine', 0.6);
      break;
    case 'block':
      tone(1400, 900, 0.05, 'square', 0.14);
      noise(0.04, 3200, 0.18);
      break;
    case 'special':
      noise(0.35, 2400, 0.35);
      tone(300, 900, 0.3, 'sawtooth', 0.16);
      break;
    case 'hit':
      noise(0.07, 1200, 0.4);
      break;
    case 'jump':
      tone(280, 520, 0.12, 'sine', 0.12);
      break;
    case 'bell':
      tone(880, 880, 0.5, 'sine', 0.3);
      tone(1320, 1320, 0.45, 'sine', 0.18, 0.02);
      break;
    case 'ko':
      noise(0.5, 400, 0.7);
      tone(220, 40, 0.55, 'sawtooth', 0.4);
      tone(110, 30, 0.7, 'sine', 0.5, 0.05);
      break;
    case 'round':
      tone(660, 660, 0.16, 'square', 0.16);
      tone(990, 990, 0.22, 'square', 0.16, 0.18);
      break;
    case 'click':
      tone(700, 500, 0.06, 'sine', 0.2);
      break;
    default:
      break;
  }
}
