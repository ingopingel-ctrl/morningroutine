import {
  EXERCISES,
  DEFAULT_SETTINGS,
  VOICE_CLIPS,
  getExerciseAudioUrl,
  getCompleteAudioUrl,
} from './exercises.js';
import {
  unlockAudio,
  playStartGong,
  playCountdownTick,
  playRestChime,
  playCompleteFanfare,
  preloadVoiceClips,
  playVoiceCue,
  stopVoice,
} from './audio.js';

const STORAGE_SETTINGS_KEY = 'morningRoutine.settings.v1';
const STORAGE_HISTORY_KEY = 'morningRoutine.history.v1';
const RING_RADIUS = 98;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const WEEK_LABELS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const el = {
  app: document.getElementById('app'),
  viewHome: document.getElementById('view-home'),
  viewWorkout: document.getElementById('view-workout'),
  viewComplete: document.getElementById('view-complete'),

  homeStreakText: document.getElementById('home-streak-text'),
  homeStreakSub: document.getElementById('home-streak-sub'),
  homeTotalSessions: document.getElementById('home-total-sessions'),
  homeWeekDots: document.getElementById('home-week-dots'),
  homeTotalDuration: document.getElementById('home-total-duration'),
  homeTimingSummary: document.getElementById('home-timing-summary'),
  exerciseList: document.getElementById('exercise-list'),
  btnStartRoutine: document.getElementById('btn-start-routine'),
  btnOpenSettings: document.getElementById('btn-open-settings'),

  segmentBar: document.getElementById('segment-bar'),
  workoutStepLabel: document.getElementById('workout-step-label'),
  workoutPhaseBadge: document.getElementById('workout-phase-badge'),
  workoutTitle: document.getElementById('workout-title'),
  workoutCue: document.getElementById('workout-cue'),
  visualStage: document.getElementById('visual-stage'),
  timerRingProgress: document.getElementById('timer-ring-progress'),
  timerValue: document.getElementById('timer-value'),
  timerUnit: document.getElementById('timer-unit'),
  btnQuickSound: document.getElementById('btn-quick-sound'),
  iconSoundOn: document.getElementById('icon-sound-on'),
  iconSoundOff: document.getElementById('icon-sound-off'),
  btnExitWorkout: document.getElementById('btn-exit-workout'),
  btnPrev: document.getElementById('btn-prev'),
  btnToggle: document.getElementById('btn-toggle'),
  iconPause: document.getElementById('icon-pause'),
  iconPlay: document.getElementById('icon-play'),
  btnNext: document.getElementById('btn-next'),

  completeSummary: document.getElementById('complete-summary'),
  completeStreakText: document.getElementById('complete-streak-text'),
  completeWeekDots: document.getElementById('complete-week-dots'),
  btnCompleteHome: document.getElementById('btn-complete-home'),
  btnCompleteAgain: document.getElementById('btn-complete-again'),

  settingsModal: document.getElementById('settings-modal'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  btnSaveSettings: document.getElementById('btn-save-settings'),
  workOptions: document.getElementById('work-options'),
  restOptions: document.getElementById('rest-options'),
  toggleSound: document.getElementById('toggle-sound'),
  toggleVoice: document.getElementById('toggle-voice'),
  voiceModeLabel: document.getElementById('voice-mode-label'),
  btnTestVoice: document.getElementById('btn-test-voice'),
  appVersionLabel: document.getElementById('app-version-label'),
  btnForceUpdate: document.getElementById('btn-force-update'),
};

const state = {
  settings: loadSettings(),
  history: loadHistory(),
  screen: 'home', // 'home' | 'workout' | 'complete'
  phase: 'home', // 'home' | 'work' | 'rest'
  isPaused: false,
  pendingUpdateReload: false,
  currentIndex: 0,
  phaseDurationMs: 60000,
  phaseEndTime: 0,
  remainingMs: 60000,
  lastTickSecond: null,
  rafId: null,
  intervalId: null,
  wakeLock: null,
  segmentFills: [],
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      workSeconds: Number(parsed.workSeconds) || DEFAULT_SETTINGS.workSeconds,
      restSeconds:
        parsed.restSeconds !== undefined
          ? Number(parsed.restSeconds)
          : DEFAULT_SETTINGS.restSeconds,
      soundEnabled:
        parsed.soundEnabled !== undefined
          ? Boolean(parsed.soundEnabled)
          : DEFAULT_SETTINGS.soundEnabled,
      voiceEnabled:
        parsed.voiceEnabled !== undefined
          ? Boolean(parsed.voiceEnabled)
          : DEFAULT_SETTINGS.voiceEnabled,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(state.settings));
  } catch {
    // Ignore storage quota errors
  }
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return { dates: [], totalSessions: 0 };
    const parsed = JSON.parse(raw);
    return {
      dates: Array.isArray(parsed.dates) ? parsed.dates : [],
      totalSessions: Number(parsed.totalSessions) || 0,
    };
  } catch {
    return { dates: [], totalSessions: 0 };
  }
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(state.history));
  } catch {
    // Ignore storage quota errors
  }
}

function toLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(date, delta) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + delta);
  return copy;
}

function computeStreak(dates) {
  const set = new Set(dates);
  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const yesterdayKey = toLocalDateKey(addDays(today, -1));

  let cursor = null;
  if (set.has(todayKey)) {
    cursor = today;
  } else if (set.has(yesterdayKey)) {
    cursor = addDays(today, -1);
  } else {
    return 0;
  }

  let streak = 0;
  while (set.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function recordCompletedWorkout() {
  const todayKey = toLocalDateKey(new Date());
  if (!state.history.dates.includes(todayKey)) {
    state.history.dates.push(todayKey);
  }
  state.history.totalSessions += 1;
  saveHistory();
}

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function getTotalRoutineSeconds() {
  const count = EXERCISES.length;
  return (
    count * state.settings.workSeconds +
    Math.max(0, count - 1) * state.settings.restSeconds
  );
}

function renderWeekDots(container) {
  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const dayOfWeek = (today.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const monday = addDays(today, -dayOfWeek);
  const dateSet = new Set(state.history.dates);

  container.innerHTML = '';
  for (let i = 0; i < 7; i += 1) {
    const d = addDays(monday, i);
    const key = toLocalDateKey(d);
    const isDone = dateSet.has(key);
    const isToday = key === todayKey;

    const item = document.createElement('div');
    item.className = 'week-day';
    if (isDone) item.classList.add('is-done');
    if (isToday) item.classList.add('is-today');

    const dot = document.createElement('div');
    dot.className = 'week-dot';
    dot.textContent = isDone ? '✓' : '';

    const label = document.createElement('span');
    label.textContent = WEEK_LABELS[i];

    item.appendChild(dot);
    item.appendChild(label);
    container.appendChild(item);
  }
}

function renderHome() {
  const streak = computeStreak(state.history.dates);
  const streakLabel = streak === 1 ? '1 Tag Serie' : `${streak} Tage Serie`;
  const doneToday = state.history.dates.includes(toLocalDateKey(new Date()));

  el.homeStreakText.textContent = streakLabel;
  el.homeStreakSub.textContent = doneToday
    ? 'Heute schon erledigt – stark!'
    : streak > 0
      ? 'Heute noch dranbleiben'
      : 'Starte heute deine erste Einheit';
  el.homeTotalSessions.textContent = `${state.history.totalSessions}× gesamt`;

  renderWeekDots(el.homeWeekDots);

  const totalSec = getTotalRoutineSeconds();
  el.homeTotalDuration.textContent = formatDuration(totalSec);
  el.homeTimingSummary.textContent =
    state.settings.restSeconds > 0
      ? `${state.settings.workSeconds}s Übung · ${state.settings.restSeconds}s Pause`
      : `${state.settings.workSeconds}s Übung · ohne Pause`;

  el.exerciseList.innerHTML = '';
  EXERCISES.forEach((exercise, idx) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'exercise-item';
    btn.setAttribute('aria-label', `${exercise.name} ab hier starten`);

    btn.innerHTML = `
      <div class="exercise-thumb">
        <img class="exercise-thumb-img" src="${exercise.image}" alt="" loading="lazy" decoding="async" />
      </div>
      <div class="exercise-info">
        <div class="exercise-name-row">
          <span class="exercise-num">${idx + 1}.</span>
          <span class="exercise-name">${exercise.name}</span>
        </div>
        <div class="exercise-cue">${exercise.cue}</div>
      </div>
      <span class="exercise-play-hint">${state.settings.workSeconds}s ›</span>
    `;

    btn.addEventListener('click', () => startWorkout(idx));
    li.appendChild(btn);
    el.exerciseList.appendChild(li);
  });
}

function buildSegmentBar() {
  el.segmentBar.innerHTML = '';
  state.segmentFills = [];
  for (let i = 0; i < EXERCISES.length; i += 1) {
    const seg = document.createElement('div');
    seg.className = 'segment';
    const fill = document.createElement('div');
    fill.className = 'segment-fill';
    seg.appendChild(fill);
    el.segmentBar.appendChild(seg);
    state.segmentFills.push(fill);
  }
}

function updateSegmentBar(currentProgress = 0) {
  state.segmentFills.forEach((fill, idx) => {
    if (idx < state.currentIndex) {
      fill.style.width = '100%';
    } else if (idx === state.currentIndex) {
      const pct =
        state.phase === 'rest'
          ? 0
          : Math.max(0, Math.min(100, currentProgress * 100));
      fill.style.width = `${pct}%`;
    } else {
      fill.style.width = '0%';
    }
  });
}

function setScreen(screenName) {
  state.screen = screenName;
  el.viewHome.hidden = screenName !== 'home';
  el.viewWorkout.hidden = screenName !== 'workout';
  el.viewComplete.hidden = screenName !== 'complete';

  el.viewHome.classList.toggle('is-active', screenName === 'home');
  el.viewWorkout.classList.toggle('is-active', screenName === 'workout');
  el.viewComplete.classList.toggle('is-active', screenName === 'complete');

  if (screenName !== 'workout') {
    el.app.setAttribute('data-phase', 'home');
  }
}

function renderIllustration(exercise) {
  const frame = document.createElement('div');
  frame.className = 'illustration-frame';

  const img = document.createElement('img');
  img.className = 'exercise-illustration';
  img.src = exercise.image;
  img.alt = exercise.name;
  img.decoding = 'async';
  frame.appendChild(img);

  const track = document.createElement('div');
  track.className = exercise.isometric
    ? 'rhythm-track is-isometric'
    : 'rhythm-track';
  const pulse = document.createElement('div');
  pulse.className = 'rhythm-pulse';
  track.appendChild(pulse);
  frame.appendChild(track);

  el.visualStage.innerHTML = '';
  el.visualStage.appendChild(frame);
}

function renderVisualStage(exercise) {
  if (exercise.video) {
    el.visualStage.innerHTML = '';
    const video = document.createElement('video');
    video.src = exercise.video;
    video.poster = exercise.image;
    video.autoplay = true;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-label', exercise.name);
    video.addEventListener(
      'error',
      () => {
        renderIllustration(exercise);
      },
      { once: true }
    );
    el.visualStage.appendChild(video);
  } else {
    renderIllustration(exercise);
  }
}

function updateSoundIcon() {
  const on = state.settings.soundEnabled;
  el.iconSoundOn.hidden = !on;
  el.iconSoundOff.hidden = on;
}

function updatePauseUI() {
  el.iconPause.hidden = state.isPaused;
  el.iconPlay.hidden = !state.isPaused;
  el.btnToggle.setAttribute(
    'aria-label',
    state.isPaused ? 'Fortsetzen' : 'Pausieren'
  );
  el.visualStage.classList.toggle('is-paused', state.isPaused);
  const video = el.visualStage.querySelector('video');
  if (video) {
    if (state.isPaused) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }
}

function updateTimerDisplay(remainingMs) {
  const clampedMs = Math.max(0, remainingMs);
  const secondsLeft = Math.ceil(clampedMs / 1000);
  const progress =
    state.phaseDurationMs > 0
      ? 1 - clampedMs / state.phaseDurationMs
      : 1;

  el.timerValue.textContent = String(secondsLeft);
  el.timerUnit.textContent = secondsLeft === 1 ? 'Sekunde' : 'Sekunden';

  const offset = RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, progress)));
  el.timerRingProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
  el.timerRingProgress.style.strokeDashoffset = `${offset}`;

  updateSegmentBar(progress);

  if (
    secondsLeft !== state.lastTickSecond &&
    secondsLeft >= 1 &&
    secondsLeft <= 3 &&
    state.phaseDurationMs >= secondsLeft * 1000
  ) {
    state.lastTickSecond = secondsLeft;
    playCountdownTick(state.settings.soundEnabled, secondsLeft);
  }
}

async function acquireWakeLock() {
  if (!('wakeLock' in navigator)) return;
  try {
    if (!state.wakeLock) {
      state.wakeLock = await navigator.wakeLock.request('screen');
      state.wakeLock.addEventListener('release', () => {
        state.wakeLock = null;
      });
    }
  } catch {
    // Wake Lock can fail on low power mode or unsupported browsers
  }
}

async function releaseWakeLock() {
  if (!state.wakeLock) return;
  try {
    await state.wakeLock.release();
  } catch {
    // Ignore
  } finally {
    state.wakeLock = null;
  }
}

function stopTimerLoop() {
  if (state.rafId !== null) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
  if (state.intervalId !== null) {
    clearInterval(state.intervalId);
    state.intervalId = null;
  }
}

function tick() {
  if (state.screen !== 'workout' || state.isPaused) return;
  const remainingMs = state.phaseEndTime - Date.now();
  if (remainingMs <= 0) {
    updateTimerDisplay(0);
    handlePhaseFinished();
    return;
  }
  updateTimerDisplay(remainingMs);
  state.rafId = requestAnimationFrame(tick);
}

function startTimerLoop() {
  stopTimerLoop();
  state.rafId = requestAnimationFrame(tick);
  // Backup interval so phase completion still triggers if rAF is throttled
  state.intervalId = setInterval(() => {
    if (state.screen === 'workout' && !state.isPaused) {
      const remainingMs = state.phaseEndTime - Date.now();
      if (remainingMs <= 0) {
        updateTimerDisplay(0);
        handlePhaseFinished();
      }
    }
  }, 250);
}

function enterWorkPhase(index, { playGong = true, announce = false } = {}) {
  state.currentIndex = index;
  state.phase = 'work';
  state.isPaused = false;
  state.phaseDurationMs = state.settings.workSeconds * 1000;
  state.remainingMs = state.phaseDurationMs;
  state.phaseEndTime = Date.now() + state.phaseDurationMs;
  state.lastTickSecond = null;

  const exercise = EXERCISES[index];
  el.app.setAttribute('data-phase', 'work');
  el.workoutStepLabel.textContent = `Übung ${index + 1} / ${EXERCISES.length}`;
  el.workoutPhaseBadge.textContent = 'Jetzt';
  el.workoutTitle.textContent = exercise.name;
  el.workoutCue.textContent = exercise.cue;

  renderVisualStage(exercise);
  updatePauseUI();
  updateTimerDisplay(state.phaseDurationMs);

  if (playGong) {
    playStartGong(state.settings.soundEnabled);
  }
  if (announce) {
    playVoiceCue({
      clipUrl: getExerciseAudioUrl(exercise),
      fallbackText: exercise.name,
      enabled: state.settings.voiceEnabled,
    });
  }

  startTimerLoop();
}

function enterRestPhase(nextIndex) {
  state.currentIndex = nextIndex;
  state.phase = 'rest';
  state.isPaused = false;
  state.phaseDurationMs = state.settings.restSeconds * 1000;
  state.remainingMs = state.phaseDurationMs;
  state.phaseEndTime = Date.now() + state.phaseDurationMs;
  state.lastTickSecond = null;

  const nextExercise = EXERCISES[nextIndex];
  el.app.setAttribute('data-phase', 'rest');
  el.workoutStepLabel.textContent = `Wechsel · Gleich ${nextIndex + 1} / ${EXERCISES.length}`;
  el.workoutPhaseBadge.textContent = 'Wechselpause';
  el.workoutTitle.textContent = `Gleich: ${nextExercise.name}`;
  el.workoutCue.textContent = nextExercise.cue;

  renderVisualStage(nextExercise);
  updatePauseUI();
  updateTimerDisplay(state.phaseDurationMs);

  playRestChime(state.settings.soundEnabled);
  playVoiceCue({
    clipUrl: getExerciseAudioUrl(nextExercise),
    fallbackText: `Next: ${nextExercise.name}`,
    enabled: state.settings.voiceEnabled,
  });

  startTimerLoop();
}

function handlePhaseFinished() {
  stopTimerLoop();
  if (state.phase === 'work') {
    if (state.currentIndex >= EXERCISES.length - 1) {
      finishWorkout();
      return;
    }
    const nextIndex = state.currentIndex + 1;
    if (state.settings.restSeconds > 0) {
      enterRestPhase(nextIndex);
    } else {
      enterWorkPhase(nextIndex, { playGong: true, announce: true });
    }
  } else if (state.phase === 'rest') {
    enterWorkPhase(state.currentIndex, { playGong: true, announce: false });
  }
}

function startWorkout(startIndex = 0) {
  unlockAudio();
  stopVoice();
  if (VOICE_CLIPS.enabled) {
    preloadVoiceClips([
      ...EXERCISES.map(getExerciseAudioUrl),
      getCompleteAudioUrl(),
    ]);
  }
  setScreen('workout');
  updateSoundIcon();
  acquireWakeLock();
  enterWorkPhase(startIndex, { playGong: true, announce: true });
}

function finishWorkout() {
  stopTimerLoop();
  stopVoice();
  releaseWakeLock();
  recordCompletedWorkout();
  playCompleteFanfare(state.settings.soundEnabled);
  playVoiceCue({
    clipUrl: getCompleteAudioUrl(),
    fallbackText: 'Well done.',
    enabled: state.settings.voiceEnabled,
    delayMs: 550,
  });

  const totalSec = getTotalRoutineSeconds();
  el.completeSummary.textContent = `${EXERCISES.length} Übungen in ${formatDuration(totalSec)} Min absolviert. Starker Start in den Tag.`;

  const streak = computeStreak(state.history.dates);
  el.completeStreakText.textContent =
    streak === 1 ? '1 Tag Serie' : `${streak} Tage Serie`;
  renderWeekDots(el.completeWeekDots);

  setScreen('complete');
}

function exitWorkout() {
  stopTimerLoop();
  stopVoice();
  releaseWakeLock();
  if (state.pendingUpdateReload) {
    window.location.reload();
    return;
  }
  state.phase = 'home';
  state.isPaused = false;
  renderHome();
  setScreen('home');
}

function togglePause() {
  if (state.screen !== 'workout') return;
  if (state.isPaused) {
    unlockAudio();
    state.isPaused = false;
    state.phaseEndTime = Date.now() + state.remainingMs;
    updatePauseUI();
    startTimerLoop();
  } else {
    state.remainingMs = Math.max(0, state.phaseEndTime - Date.now());
    state.isPaused = true;
    stopTimerLoop();
    stopVoice();
    updatePauseUI();
  }
}

function handlePrev() {
  if (state.screen !== 'workout') return;
  unlockAudio();
  stopVoice();
  if (state.phase === 'rest') {
    enterWorkPhase(Math.max(0, state.currentIndex - 1), {
      playGong: true,
      announce: false,
    });
    return;
  }
  const elapsedMs = state.phaseDurationMs - (state.isPaused ? state.remainingMs : state.phaseEndTime - Date.now());
  if (elapsedMs > 3000 || state.currentIndex === 0) {
    enterWorkPhase(state.currentIndex, { playGong: true, announce: false });
  } else {
    enterWorkPhase(state.currentIndex - 1, { playGong: true, announce: false });
  }
}

function handleNext() {
  if (state.screen !== 'workout') return;
  unlockAudio();
  stopVoice();
  if (state.phase === 'rest') {
    enterWorkPhase(state.currentIndex, { playGong: true, announce: false });
    return;
  }
  if (state.currentIndex >= EXERCISES.length - 1) {
    finishWorkout();
  } else {
    enterWorkPhase(state.currentIndex + 1, { playGong: true, announce: true });
  }
}

function syncSettingsUI() {
  el.workOptions.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle(
      'is-selected',
      Number(btn.dataset.work) === state.settings.workSeconds
    );
  });
  el.restOptions.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle(
      'is-selected',
      Number(btn.dataset.rest) === state.settings.restSeconds
    );
  });
  el.toggleSound.checked = state.settings.soundEnabled;
  el.toggleVoice.checked = state.settings.voiceEnabled;
  if (el.voiceModeLabel) {
    el.voiceModeLabel.textContent = VOICE_CLIPS.enabled
      ? `Eigene Audio-Clips aktiv (.${VOICE_CLIPS.format.toUpperCase()})`
      : 'Englische System-Stimme · eigene Clips in /audio möglich';
  }
}

function openSettings() {
  syncSettingsUI();
  el.settingsModal.hidden = false;
}

function closeSettings() {
  el.settingsModal.hidden = true;
  renderHome();
}

function bindEvents() {
  el.btnStartRoutine.addEventListener('click', () => startWorkout(0));
  el.btnOpenSettings.addEventListener('click', openSettings);
  el.btnCloseSettings.addEventListener('click', closeSettings);
  el.btnSaveSettings.addEventListener('click', closeSettings);

  el.settingsModal.addEventListener('click', (event) => {
    if (event.target === el.settingsModal) {
      closeSettings();
    }
  });

  el.workOptions.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-work]');
    if (!btn) return;
    state.settings.workSeconds = Number(btn.dataset.work);
    saveSettings();
    syncSettingsUI();
  });

  el.restOptions.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-rest]');
    if (!btn) return;
    state.settings.restSeconds = Number(btn.dataset.rest);
    saveSettings();
    syncSettingsUI();
  });

  el.toggleSound.addEventListener('change', () => {
    state.settings.soundEnabled = el.toggleSound.checked;
    saveSettings();
    updateSoundIcon();
  });

  el.toggleVoice.addEventListener('change', () => {
    state.settings.voiceEnabled = el.toggleVoice.checked;
    saveSettings();
  });

  if (el.btnTestVoice) {
    el.btnTestVoice.addEventListener('click', () => {
      unlockAudio();
      playVoiceCue({
        clipUrl: getExerciseAudioUrl(EXERCISES[0]),
        fallbackText: `Next: ${EXERCISES[0].name}`,
        enabled: true,
      });
    });
  }

  if (el.btnForceUpdate) {
    el.btnForceUpdate.addEventListener('click', forceAppUpdate);
  }

  el.btnQuickSound.addEventListener('click', () => {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    saveSettings();
    updateSoundIcon();
  });

  el.btnExitWorkout.addEventListener('click', exitWorkout);
  el.btnToggle.addEventListener('click', togglePause);
  el.btnPrev.addEventListener('click', handlePrev);
  el.btnNext.addEventListener('click', handleNext);

  el.btnCompleteHome.addEventListener('click', () => {
    if (state.pendingUpdateReload) {
      window.location.reload();
      return;
    }
    renderHome();
    setScreen('home');
  });

  el.btnCompleteAgain.addEventListener('click', () => startWorkout(0));

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.screen === 'workout') {
      acquireWakeLock();
      if (!state.isPaused) {
        const remainingMs = state.phaseEndTime - Date.now();
        if (remainingMs <= 0) {
          updateTimerDisplay(0);
          handlePhaseFinished();
        } else {
          updateTimerDisplay(remainingMs);
        }
      }
    }
  });

  document.addEventListener('keydown', (event) => {
    if (!el.settingsModal.hidden) {
      if (event.key === 'Escape') closeSettings();
      return;
    }
    if (state.screen !== 'workout') return;
    if (event.key === ' ') {
      event.preventDefault();
      togglePause();
    } else if (event.key === 'ArrowRight') {
      handleNext();
    } else if (event.key === 'ArrowLeft') {
      handlePrev();
    } else if (event.key === 'Escape') {
      exitWorkout();
    }
  });
}

async function forceAppUpdate() {
  if (el.btnForceUpdate) {
    el.btnForceUpdate.disabled = true;
    el.btnForceUpdate.textContent = 'Aktualisiere …';
  }
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch {
    // Ignore cleanup errors and force reload
  }
  window.location.reload();
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let isReloading = false;
  let lastUpdateCheck = 0;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || isReloading) return;
    if (state.screen === 'workout') {
      state.pendingUpdateReload = true;
      return;
    }
    isReloading = true;
    window.location.reload();
  });

  const doRegister = () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((registration) => {
        lastUpdateCheck = Date.now();
        registration.update().catch(() => {});

        document.addEventListener('visibilitychange', () => {
          if (
            document.visibilityState === 'visible' &&
            Date.now() - lastUpdateCheck > 15000
          ) {
            lastUpdateCheck = Date.now();
            registration.update().catch(() => {});
          }
        });
      })
      .catch(() => {
        // Service worker registration failed silently
      });
  };

  if (document.readyState === 'complete') {
    doRegister();
  } else {
    window.addEventListener('load', doRegister, { once: true });
  }
}

function init() {
  el.timerRingProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
  buildSegmentBar();
  renderHome();
  bindEvents();
  registerServiceWorker();
}

init();
