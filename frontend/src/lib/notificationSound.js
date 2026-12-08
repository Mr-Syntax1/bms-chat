import { loadUiPrefs } from './uiPrefs';

let audioCtx;

// زنگ کوتاه و ملایم «دو نُت» برای پیام جدید؛ بدون فایل صوتی و بدون تأخیر لود.
export function playNotificationSound() {
  try {
    const prefs = loadUiPrefs();
    if (prefs.sound === false) return;

    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const t0 = audioCtx.currentTime;
    const notes = [
      { freq: 740, start: 0, dur: 0.16 },
      { freq: 988, start: 0.1, dur: 0.22 },
    ];

    for (const note of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const t = t0 + note.start;

      osc.type = 'sine';
      osc.frequency.value = note.freq;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.12, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + note.dur);

      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + note.dur + 0.02);
    }
  } catch {
    // سیاست Autoplay مرورگر اجازه نداد؛ بی‌صدا رد شو
  }
}
