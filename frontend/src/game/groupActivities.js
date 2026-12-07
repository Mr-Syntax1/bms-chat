// ---------------------------------------------------------------------------
// groupActivities.js — پنج فعالیت گروهی کمپ (فاز ۳)
//
//  ۱) hide-seek   : قایم‌باشک — میزبان شکارچی است، بقیه پنهان می‌شوند
//  ۲) fishing     : ماهیگیری گروهی — مجموع صید اتاق شمرده می‌شود
//  ۳) cook        : آشپزی اشتراکی — تعداد غذاهای پخته‌شده در طول فعالیت
//  ۴) campfire    : دورهمی آتش — ماندن در شعاع آتش امتیاز گرمی می‌دهد
//  ۵) volleyball  : والیبال ساحلی — هر ضربه به توپ یک امتیاز
//
//  • وضعیت بیرون React است (activity)؛ UI فقط روی رویدادهای گسسته رندر می‌شود.
//  • شبکه از همان کانال Ably اتاق استفاده می‌کند: player-action با type = activity-*.
//  • ناشر از بیرون تزریق می‌شود تا وابستگی حلقه‌ای به useGameSync نباشد.
// ---------------------------------------------------------------------------
import { usePlayerStore } from './stores/usePlayerStore';
import { SEAT_RADIUS } from './sceneLayout';

export const ACTIVITIES = [
  {
    id: 'hide-seek',
    name: 'قایم‌باشک',
    icon: 'person',
    duration: 150,
    minPlayers: 2,
    hint: 'میزبان شکارچی است؛ بقیه ۳۰ ثانیه وقت پنهان‌شدن دارند.',
  },
  {
    id: 'fishing',
    name: 'ماهیگیری گروهی',
    icon: 'fish',
    duration: 180,
    minPlayers: 1,
    hint: 'هر ماهی که صید شود به سبد مشترک اضافه می‌شود.',
  },
  {
    id: 'cook',
    name: 'آشپزی اشتراکی',
    icon: 'pot',
    duration: 150,
    minPlayers: 1,
    hint: 'هر غذایی که بپزید در دیگ مشترک شمرده می‌شود.',
  },
  {
    id: 'campfire',
    name: 'دورهمی آتش',
    icon: 'flame',
    duration: 120,
    minPlayers: 2,
    hint: 'کنار آتش بمانید تا امتیاز گرمی بگیرید.',
  },
  {
    id: 'volleyball',
    name: 'والیبال ساحلی',
    icon: 'star',
    duration: 180,
    minPlayers: 2,
    hint: 'به توپ روی ساحل ضربه بزنید (E) و امتیاز بگیرید.',
  },
];

export const ACTIVITY_BY_ID = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));

// موقعیت توپ والیبال روی ساحل (ثابت برای همه‌ی کلاینت‌ها)
export const VOLLEYBALL_SPOT = { x: 56, z: 12 };
// شعاع ضربه‌ی توپ
export const VOLLEYBALL_RANGE = 2.4;
// شعاع «کنار آتش» برای دورهمی (کمی بزرگ‌تر از حلقه‌ی صندلی‌ها)
export const CAMPFIRE_RADIUS = SEAT_RADIUS + 2.2;
// طول فاز پنهان‌شدن قایم‌باشک
const HIDE_PHASE = 30;

// ---------------------------------------------------------------------------
// وضعیت زنده
// ---------------------------------------------------------------------------
export const activity = {
  id: null,
  phase: 'idle', // idle | running | ended
  hostId: null,
  startedAt: 0,
  duration: 0,
  participants: new Map(), // userId → { id, username, score, joinedAt }
  meta: {},
  result: null,
};

const listeners = new Set();

export function subscribeActivity(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function emit(type) {
  for (const cb of listeners) cb(type);
}

let publisher = null;

export function setActivityPublisher(fn) {
  publisher = fn;
}

function publish(type, extra) {
  if (!publisher) return;
  publisher(type, extra);
}

function selfId() {
  const id = usePlayerStore.getState().selfId;
  return id != null ? String(id) : 'local';
}

function selfName() {
  return usePlayerStore.getState().playerName || usePlayerStore.getState().username || 'مهمان';
}

// ---------------------------------------------------------------------------
// شروع/پیوستن/امتیاز/پایان
// ---------------------------------------------------------------------------
export function startGroupActivity(id, opts = {}) {
  const def = ACTIVITY_BY_ID[id];
  if (!def) return false;
  if (activity.phase === 'running') return false;

  activity.id = id;
  activity.phase = 'running';
  activity.hostId = opts.hostId != null ? String(opts.hostId) : selfId();
  activity.startedAt = Date.now();
  activity.duration = def.duration;
  activity.participants = new Map();
  activity.meta =
    id === 'hide-seek'
      ? { seekerId: activity.hostId, hideLeft: HIDE_PHASE * 1000 }
      : id === 'volleyball'
        ? { lastHitBy: null }
        : {};
  activity.result = null;

  addParticipant(activity.hostId, opts.hostName || selfName());
  emit('start');
  publish('activity-start', {
    activityId: id,
    hostId: activity.hostId,
    hostName: opts.hostName || selfName(),
    duration: def.duration,
  });
  usePlayerStore
    .getState()
    .pushToast(`فعالیت «${def.name}» شروع شد! برای پیوستن دکمه‌ی پیوستن را بزنید.`, 'success');
  return true;
}

export function addParticipant(userId, username) {
  const id = String(userId);
  if (!activity.participants.has(id)) {
    activity.participants.set(id, {
      id,
      username: username || 'مهمان',
      score: 0,
      joinedAt: Date.now(),
    });
  }
  return activity.participants.get(id);
}

export function joinGroupActivity(userId = selfId(), username = selfName()) {
  if (activity.phase !== 'running' || !activity.id) return false;
  addParticipant(userId, username);
  emit('join');
  publish('activity-join', { activityId: activity.id });
  return true;
}

export function leaveGroupActivity(userId = selfId()) {
  if (!activity.id) return;
  activity.participants.delete(String(userId));
  emit('leave');
  publish('activity-leave', { activityId: activity.id });
}

export function reportScore(points = 1) {
  if (activity.phase !== 'running' || !activity.id) return;
  const id = selfId();
  const entry = activity.participants.get(id);
  if (entry) entry.score += points;
  else addParticipant(id, selfName()).score += points;
  emit('score');
  publish('activity-score', { activityId: activity.id, points });
}

export function endGroupActivity(reason = 'ended') {
  if (!activity.id || activity.phase === 'idle') return;
  const def = ACTIVITY_BY_ID[activity.id];
  activity.phase = 'ended';
  activity.result = {
    id: activity.id,
    reason,
    scores: Array.from(activity.participants.values())
      .sort((a, b) => b.score - a.score)
      .map((p) => ({ id: p.id, username: p.username, score: p.score })),
  };
  emit('end');
  publish('activity-end', { activityId: activity.id, reason });
  if (def) {
    const top = activity.result.scores[0];
    usePlayerStore
      .getState()
      .pushToast(
        top
          ? `پایان «${def.name}» — برنده: ${top.username} با ${top.score} امتیاز`
          : `پایان «${def.name}»`,
        'info'
      );
  }
  // حالت پایان چند ثانیه‌ای نمایش داده شود، بعد به idle برگردد
  setTimeout(() => resetActivity(), 6000);
}

export function resetActivity() {
  activity.id = null;
  activity.phase = 'idle';
  activity.hostId = null;
  activity.startedAt = 0;
  activity.duration = 0;
  activity.participants = new Map();
  activity.meta = {};
  activity.result = null;
  emit('reset');
}

// ---------------------------------------------------------------------------
// تیک زمان: پایان خودکار + فاز پنهان‌شدن قایم‌باشک
// ---------------------------------------------------------------------------
export function activityTick() {
  if (activity.phase !== 'running' || !activity.id) return;
  const elapsed = (Date.now() - activity.startedAt) / 1000;
  if (activity.id === 'hide-seek' && activity.meta.hideLeft > 0) {
    activity.meta.hideLeft -= 1000;
    if (activity.meta.hideLeft <= 0) {
      activity.meta.hideLeft = 0;
      emit('phase');
      usePlayerStore.getState().pushToast('وقت شکار! پنهان‌شده‌ها را پیدا کن.', 'info');
    }
  }
  if (elapsed >= activity.duration) {
    // آشپزی/ماهیگیری: پاداش نهایی بر اساس مشارکت
    endGroupActivity('time');
  }
}

// ---------------------------------------------------------------------------
// پیام‌های دریافتی از بازیکنان دیگر (فراخوانی از useGameSync)
// ---------------------------------------------------------------------------
export function applyActivityMessage(data) {
  if (!data || typeof data !== 'object') return;
  const type = data.type;

  if (type === 'activity-start') {
    const def = ACTIVITY_BY_ID[data.activityId];
    if (!def) return;
    // اگر خودمان شروع کرده‌ایم، پیام خودمان را نادیده بگیر
    if (activity.phase === 'running' && activity.hostId === String(data.userId)) return;
    activity.id = data.activityId;
    activity.phase = 'running';
    activity.hostId = String(data.hostId ?? data.userId);
    activity.startedAt = Date.now();
    activity.duration = Number(data.duration) || def.duration;
    activity.participants = new Map();
    activity.meta = data.activityId === 'hide-seek' ? { seekerId: activity.hostId, hideLeft: HIDE_PHASE * 1000 } : {};
    activity.result = null;
    addParticipant(activity.hostId, data.hostName);
    emit('start');
    usePlayerStore
      .getState()
      .pushToast(`${data.hostName || 'یک بازیکن'} فعالیت «${def.name}» را شروع کرد.`, 'info');
    return;
  }

  if (!activity.id || data.activityId !== activity.id) return;

  if (type === 'activity-join') {
    addParticipant(String(data.userId), data.username);
    emit('join');
    return;
  }
  if (type === 'activity-leave') {
    activity.participants.delete(String(data.userId));
    emit('leave');
    return;
  }
  if (type === 'activity-score') {
    const entry = addParticipant(String(data.userId), data.username);
    entry.score += Number(data.points) || 0;
    emit('score');
    return;
  }
  if (type === 'activity-end') {
    const def = ACTIVITY_BY_ID[activity.id];
    activity.phase = 'ended';
    activity.result = {
      id: activity.id,
      reason: data.reason,
      scores: Array.from(activity.participants.values())
        .sort((a, b) => b.score - a.score)
        .map((p) => ({ id: p.id, username: p.username, score: p.score })),
    };
    emit('end');
    if (def) usePlayerStore.getState().pushToast(`فعالیت «${def.name}» تمام شد.`, 'info');
    setTimeout(() => {
      if (activity.phase === 'ended') resetActivity();
    }, 6000);
  }
}

export function isActivityEvent(type) {
  return (
    type === 'activity-start' ||
    type === 'activity-join' ||
    type === 'activity-leave' ||
    type === 'activity-score' ||
    type === 'activity-end'
  );
}

// ---------------------------------------------------------------------------
// هوک‌های اتصال به سیستم‌های موجود (صید/پخت/آتش/توپ)
// ---------------------------------------------------------------------------
export function noteFishCaught() {
  if (activity.phase === 'running' && activity.id === 'fishing') reportScore(1);
}

export function noteDishCooked() {
  if (activity.phase === 'running' && activity.id === 'cook') reportScore(1);
}

export function noteCampfireWarmth() {
  if (activity.phase === 'running' && activity.id === 'campfire') reportScore(1);
}

export function noteVolleyballHit() {
  if (activity.phase !== 'running' || activity.id !== 'volleyball') return false;
  reportScore(1);
  return true;
}
