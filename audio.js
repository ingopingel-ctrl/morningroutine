let audioCtx = null;

function ensureContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  try {
    const ctx = ensureContext();
    if (!ctx) return;
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore audio unlock errors on restricted environments
  }
}

function playTone({ freq, endFreq = null, duration = 0.5, gain = 0.16, type = 'sine', delay = 0 }) {
  try {
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore Web Audio errors gracefully
  }
}

export function playStartGong(enabled) {
  if (!enabled) return;
  // Warm resonant morning bell (396 Hz + soft fifth harmonic)
  playTone({ freq: 396, duration: 1.05, gain: 0.18, type: 'sine' });
  playTone({ freq: 594, duration: 0.75, gain: 0.07, type: 'sine', delay: 0.01 });
}

export function playCountdownTick(enabled, secondsLeft) {
  if (!enabled) return;
  const freq = secondsLeft === 1 ? 660 : 520;
  playTone({ freq, duration: 0.11, gain: 0.09, type: 'triangle' });
}

export function playRestChime(enabled) {
  if (!enabled) return;
  // Calm downward two-tone transition chime
  playTone({ freq: 528, duration: 0.32, gain: 0.12, type: 'sine', delay: 0 });
  playTone({ freq: 396, duration: 0.45, gain: 0.12, type: 'sine', delay: 0.12 });
}

export function playCompleteFanfare(enabled) {
  if (!enabled) return;
  // Warm rising triad (C5 - E5 - G5 - C6)
  playTone({ freq: 523.25, duration: 0.45, gain: 0.14, type: 'sine', delay: 0 });
  playTone({ freq: 659.25, duration: 0.45, gain: 0.14, type: 'sine', delay: 0.13 });
  playTone({ freq: 783.99, duration: 0.55, gain: 0.14, type: 'sine', delay: 0.26 });
  playTone({ freq: 1046.5, duration: 0.9, gain: 0.13, type: 'sine', delay: 0.4 });
}

export function speak(text, enabled) {
  if (!enabled || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'de-DE';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis failures
  }
}

export function stopSpeech() {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
