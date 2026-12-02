import type { AmbientSoundId } from '../types';

let audioCtx: AudioContext | null = null;
let ambientNodes: { stop: () => void } | null = null;
let currentAmbient: AmbientSoundId = 'none';

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playCelebrationSound(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  const now = ctx.currentTime;

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.08);
    gain.gain.setValueAtTime(0.001, now + i * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.14, now + i * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.08);
    osc.stop(now + i * 0.08 + 0.35);
  });
}

export function playWarningSound(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(150, now + 0.25);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.3);
}

export function stopAmbientSound(): void {
  if (ambientNodes) {
    ambientNodes.stop();
    ambientNodes = null;
  }
  currentAmbient = 'none';
}

export function setAmbientSound(sound: AmbientSoundId, muted: boolean): void {
  if (muted || sound === 'none') {
    stopAmbientSound();
    return;
  }
  if (currentAmbient === sound && ambientNodes) {
    return;
  }
  stopAmbientSound();

  const ctx = getCtx();
  if (!ctx) return;

  const bufferSize = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    // Brown/pinkish noise for rain/cafe warmth
    data[i] = (lastOut + 0.04 * white) / 1.04;
    lastOut = data[i];
    data[i] *= 2.5;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = sound === 'rain' ? 'bandpass' : 'lowpass';
  filter.frequency.value = sound === 'rain' ? 900 : sound === 'cafe' ? 500 : 340;

  const gain = ctx.createGain();
  gain.gain.value = sound === 'lofi' ? 0.05 : 0.07;

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();

  // Add gentle warm chord pulse for lofi
  let lofiInterval: number | null = null;
  if (sound === 'lofi') {
    const chords = [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ];
    let step = 0;
    const playChord = () => {
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const chord = chords[step % chords.length];
      step++;
      chord.forEach((freq) => {
        const osc = audioCtx!.createOscillator();
        const g = audioCtx!.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.025, now + 0.4);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
        osc.connect(g);
        g.connect(audioCtx!.destination);
        osc.start(now);
        osc.stop(now + 2.7);
      });
    };
    playChord();
    lofiInterval = window.setInterval(playChord, 2800);
  }

  currentAmbient = sound;
  ambientNodes = {
    stop: () => {
      try {
        noise.stop();
      } catch {
        // ignore
      }
      if (lofiInterval !== null) {
        clearInterval(lofiInterval);
      }
    },
  };
}
