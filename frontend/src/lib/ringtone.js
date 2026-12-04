// src/lib/ringtone.js
// زنگ تماس: پخش فایل public/sounds/phone/RingtoneNubmer.mp3 با صدای کم و فید نرم

const RINGTONE_SRC = '/sounds/phone/RingtoneNubmer.mp3';
const VOLUME = 0.35; // صدای کم‌تر و ملایم‌تر
const FADE_IN_MS = 250;
const FADE_OUT_MS = 200;
const FADE_STEP_MS = 20;

let audio = null;
let fadeTimer = null;
let playing = false;

function ensureAudio() {
  if (typeof window === 'undefined') return null;
  if (!audio) {
    audio = new Audio(RINGTONE_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
  }
  return audio;
}

function clearFade() {
  if (fadeTimer) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

function fadeTo(target, duration, done) {
  const el = audio;
  if (!el) return;

  clearFade();
  const from = el.volume;
  const delta = target - from;
  const steps = Math.max(1, Math.round(duration / FADE_STEP_MS));
  let step = 0;

  fadeTimer = setInterval(() => {
    step += 1;
    const progress = Math.min(1, step / steps);
    el.volume = Math.min(1, Math.max(0, from + delta * progress));
    if (progress >= 1) {
      clearFade();
      done?.();
    }
  }, FADE_STEP_MS);
}

export function startRingtone() {
  if (playing) return;
  const el = ensureAudio();
  if (!el) return;

  playing = true;
  el.volume = 0;
  el.currentTime = 0;

  const playPromise = el.play();
  if (playPromise?.catch) playPromise.catch(() => {});

  fadeTo(VOLUME, FADE_IN_MS);
}

export function stopRingtone() {
  if (!playing) return;
  playing = false;

  const el = audio;
  if (!el) return;

  fadeTo(0, FADE_OUT_MS, () => {
    try {
      el.pause();
      el.currentTime = 0;
    } catch {
      /* ignore */
    }
  });
}

export function isRingtonePlaying() {
  return playing;
}
