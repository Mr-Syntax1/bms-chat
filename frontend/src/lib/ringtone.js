// src/lib/ringtone.js
// زنگ تماس مدرن و ملایم: دو نت هماهنگ (E5 + G#5) با پوش ملایم و فیلتر پایین‌گذر

const NOTES = [659.25, 830.61]; // E5 + G#5 — فاصله‌ی سوم بزرگ
const VOLUME = 0.25;
const LOWPASS_HZ = 2000;

const RING_ON = 0.4; // مدت هر زنگ
const RING_GAP = 0.2; // سکوت بین دو زنگ
const RING_PAUSE = 2.5; // سکوت بعد از دو زنگ
const CYCLE = RING_ON * 2 + RING_GAP + RING_PAUSE; // 3.5s

const ATTACK = 0.06;
const RELEASE = 0.12;
const START_DELAY = 0.05;
const FADE_OUT = 0.08;

let audioCtx = null;
let masterGain = null;
let filter = null;
let schedulerTimer = null;
let playing = false;
let liveOscillators = [];

function ensureContext() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;

  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new AC();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = VOLUME;

    filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = LOWPASS_HZ;
    filter.Q.value = 0.7;

    masterGain.connect(filter);
    filter.connect(audioCtx.destination);
    liveOscillators = [];
  }

  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

// یک «زنگ» کامل: دو نت هماهنگ با فید نرم
function ringAt(startTime) {
  const ctx = audioCtx;
  if (!ctx || !masterGain) return;

  const peak = 1 / NOTES.length;

  NOTES.forEach((freq) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;

    const on = startTime;
    const off = startTime + RING_ON;

    gain.gain.setValueAtTime(0.0001, on);
    gain.gain.exponentialRampToValueAtTime(peak, on + ATTACK);
    gain.gain.setValueAtTime(peak, Math.max(on + ATTACK, off - RELEASE));
    gain.gain.exponentialRampToValueAtTime(0.0001, off);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(on);
    osc.stop(off + 0.02);

    liveOscillators.push(osc);
    osc.onended = () => {
      liveOscillators = liveOscillators.filter((o) => o !== osc);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        /* ignore */
      }
    };
  });
}

function scheduleCycle() {
  if (!playing || !audioCtx) return;
  const t0 = audioCtx.currentTime + START_DELAY;

  ringAt(t0); // زنگ اول
  ringAt(t0 + RING_ON + RING_GAP); // زنگ دوم

  schedulerTimer = setTimeout(scheduleCycle, CYCLE * 1000);
}

export function startRingtone() {
  if (playing) return;
  const ctx = ensureContext();
  if (!ctx) return;

  playing = true;

  try {
    masterGain.gain.cancelScheduledValues(ctx.currentTime);
    masterGain.gain.setValueAtTime(VOLUME, ctx.currentTime);
  } catch {
    /* ignore */
  }

  scheduleCycle();
}

export function stopRingtone() {
  if (!playing) return;
  playing = false;

  clearTimeout(schedulerTimer);
  schedulerTimer = null;

  const ctx = audioCtx;
  if (!ctx) return;

  const now = ctx.currentTime;
  try {
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + FADE_OUT);
  } catch {
    /* ignore */
  }

  const nodes = liveOscillators.slice();
  liveOscillators = [];

  setTimeout(() => {
    nodes.forEach((osc) => {
      try {
        osc.stop();
      } catch {
        /* ignore */
      }
    });
    try {
      if (audioCtx && audioCtx.state !== 'closed') {
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
        masterGain.gain.setValueAtTime(VOLUME, audioCtx.currentTime);
      }
    } catch {
      /* ignore */
    }
  }, FADE_OUT * 1000 + 20);
}

export function isRingtonePlaying() {
  return playing;
}
