let audioCtx = null;
const clipCache = new Map();
const pendingLoads = new Map();
let currentVoiceSource = null;
let voicePlaybackToken = 0;
let cachedEnglishVoice = null;
let voicesListenerBound = false;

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
  playTone({ freq: 528, duration: 0.32, gain: 0.12, type: 'sine', delay: 0 });
  playTone({ freq: 396, duration: 0.45, gain: 0.12, type: 'sine', delay: 0.12 });
}

export function playCompleteFanfare(enabled) {
  if (!enabled) return;
  playTone({ freq: 523.25, duration: 0.45, gain: 0.14, type: 'sine', delay: 0 });
  playTone({ freq: 659.25, duration: 0.45, gain: 0.14, type: 'sine', delay: 0.13 });
  playTone({ freq: 783.99, duration: 0.55, gain: 0.14, type: 'sine', delay: 0.26 });
  playTone({ freq: 1046.5, duration: 0.9, gain: 0.13, type: 'sine', delay: 0.4 });
}

async function loadVoiceBuffer(url) {
  if (!url) return null;
  if (clipCache.has(url)) return clipCache.get(url);
  if (pendingLoads.has(url)) return pendingLoads.get(url);

  const task = (async () => {
    try {
      const ctx = ensureContext();
      if (!ctx) return null;
      const res = await fetch(url);
      if (!res.ok) return null;
      const arrayBuffer = await res.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      clipCache.set(url, audioBuffer);
      return audioBuffer;
    } catch {
      return null;
    } finally {
      pendingLoads.delete(url);
    }
  })();

  pendingLoads.set(url, task);
  return task;
}

export function preloadVoiceClips(urls) {
  if (!Array.isArray(urls)) return;
  urls.filter(Boolean).forEach((url) => {
    loadVoiceBuffer(url);
  });
}

function selectBestEnglishVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  if (!voicesListenerBound && typeof window.speechSynthesis.addEventListener === 'function') {
    voicesListenerBound = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      cachedEnglishVoice = null;
    });
  }

  if (cachedEnglishVoice) return cachedEnglishVoice;

  const enVoices = voices.filter((v) =>
    /^en([-_]|$)/i.test(v.lang || '')
  );
  if (enVoices.length === 0) return null;

  const preferredKeywords = [
    'premium',
    'enhanced',
    'siri',
    'serena',
    'daniel',
    'samantha',
    'karen',
    'moira',
  ];

  let bestVoice = null;
  let bestScore = -1;

  for (const voice of enVoices) {
    const nameLower = (voice.name || '').toLowerCase();
    const langLower = (voice.lang || '').toLowerCase();
    let score = 0;

    if (langLower === 'en-gb' || langLower === 'en_gb') score += 4;
    if (langLower === 'en-us' || langLower === 'en_us') score += 3;
    if (voice.localService) score += 2;

    preferredKeywords.forEach((kw, idx) => {
      if (nameLower.includes(kw)) {
        score += 20 - idx;
      }
    });

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  cachedEnglishVoice = bestVoice || enVoices[0];
  return cachedEnglishVoice;
}

export function speak(text, enabled) {
  if (!enabled || !text || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = selectBestEnglishVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-GB';
    }
    utterance.rate = 0.92;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis failures
  }
}

function stopActiveVoicePlayback() {
  if (currentVoiceSource) {
    try {
      currentVoiceSource.stop();
    } catch {
      // Ignore already-stopped source
    }
    currentVoiceSource = null;
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function stopVoice() {
  voicePlaybackToken += 1;
  stopActiveVoicePlayback();
}

export function stopSpeech() {
  stopVoice();
}

export async function playVoiceCue({ clipUrl = null, fallbackText = '', enabled = true, delayMs = 0 }) {
  if (!enabled) return;
  const token = ++voicePlaybackToken;
  stopActiveVoicePlayback();

  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    if (token !== voicePlaybackToken) return;
  }

  if (clipUrl) {
    const buffer = await loadVoiceBuffer(clipUrl);
    if (token !== voicePlaybackToken) return;
    if (buffer) {
      try {
        const ctx = ensureContext();
        if (ctx) {
          const source = ctx.createBufferSource();
          const gainNode = ctx.createGain();
          gainNode.gain.value = 0.95;
          source.buffer = buffer;
          source.connect(gainNode);
          gainNode.connect(ctx.destination);
          currentVoiceSource = source;
          source.addEventListener(
            'ended',
            () => {
              if (currentVoiceSource === source) {
                currentVoiceSource = null;
              }
            },
            { once: true }
          );
          source.start(0);
          return;
        }
      } catch {
        currentVoiceSource = null;
      }
    }
  }

  if (token === voicePlaybackToken && fallbackText) {
    speak(fallbackText, true);
  }
}
