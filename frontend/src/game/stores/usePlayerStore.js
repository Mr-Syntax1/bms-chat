import { create } from 'zustand';
import { SPAWN, SEAT_SPOTS, CAMP_RADIUS, BOUNDS } from '../sceneLayout';
import { DEFAULT_CHARACTER } from '../models/characterConfig';
import { DEFAULT_WARDROBE, normalizeWardrobe } from '../models/wardrobeConfig';
import { findNearbyRestSpot } from '../interactionRegistry';
import { beginEating, EAT_DURATION } from '../eatData';
import { emitFloatText } from '../floatText';
import { NPC_QUESTS, npcQuestValue } from '../questSteps';
import {
  dayKey,
  loadDailyState,
  saveDailyState,
  emptyDailyProgress,
  challengeProgress,
  DAILY_BY_ID,
} from '../dailyChallenges';

// ---------------------------------------------------------------------------
// state های mutable: در هر فریم آپدیت می‌شوند و باعث re-render نمی‌شوند
// ---------------------------------------------------------------------------
const local = {
  x: SPAWN.x,
  y: 0,
  z: SPAWN.z,
  rot: 0,
  seat: null,
  rest: null,
  moving: false,
  emote: null,
  action: null,
};

// نگاشت بازیکنان ریموت: id → { target, current, rot, seat, emote, action, character, ... }
export const remoteMap = new Map();

// حباب چت بالای سر: کلید (نام کاربر) → { text, until } — بیرون از React
export const chatBubbleMap = new Map();
export const CHAT_BUBBLE_MS = 5000;

export function showChatBubble(key, text, ms = CHAT_BUBBLE_MS) {
  if (!key || !text) return;
  chatBubbleMap.set(key, { text: String(text).slice(0, 160), until: Date.now() + ms });
}

// پرچم‌های UI که دوربین/ورودی باید ببینند (بدون re-render)
export const uiFlags = { emoteWheelOpen: false };

// حس زنده‌بودن کمپ: ضریب گروه (۱ = عادی، ۱.۵ = شلوغ) — بیرون React برای فریم‌لوپ
export const campMood = { crowdFactor: 0, fireBoost: 1 };
export function setCampCrowd(peerCount) {
  const crowded = peerCount >= 3;
  campMood.crowdFactor = crowded ? 1 : 0;
  campMood.fireBoost = crowded ? 1.3 : 1;
}

// لیسنرهای Spatial Audio (LiveKit): مختصات همه‌ی بازیکنان
const spatialListeners = new Set();

export function subscribeSpatial(callback) {
  spatialListeners.add(callback);
  return () => spatialListeners.delete(callback);
}

export function getSpatialSnapshot() {
  const players = [
    {
      id: 'local',
      x: local.x,
      y: local.y,
      z: local.z,
      seated: local.seat !== null,
      emote: local.emote,
      action: local.action,
    },
  ];
  for (const [id, entry] of remoteMap) {
    players.push({
      id,
      x: entry.current.x,
      y: 0,
      z: entry.current.z,
      seated: entry.seat !== null,
      emote: entry.emote,
      action: entry.action,
    });
  }
  return players;
}

export function emitSpatialFrame() {
  if (spatialListeners.size === 0) return;
  const snapshot = getSpatialSnapshot();
  for (const listener of spatialListeners) listener(snapshot);
}

export const newActionId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

// پیشرفت کل مأموریت (برای «پرش شادی» کاراکتر) — جمع مراحل انجام‌شده
export function totalQuestProgress(quests) {
  if (!quests) return 0;
  return (
    (quests.parchments || 0) +
    (quests.lanterns || 0) +
    (quests.shells || 0) +
    (quests.signsRead || 0) +
    (quests.hasKey ? 1 : 0) +
    (quests.chestOpened ? 1 : 0)
  );
}

// ---------------------------------------------------------------------------
// وضعیت اولیه‌ی مأموریت‌ها
// ---------------------------------------------------------------------------
const initialQuests = {
  parchments: 0, // ۰..۳
  lanterns: 0, // ۰..۵
  hasKey: false,
  chestOpened: false,
  shells: 0, // ۰..۱۰
  signsRead: 0,
};

let toastSeq = 0;

export const usePlayerStore = create((set, get) => ({
  local,
  seated: false,
  seatIndex: null,
  rest: null,
  nearFire: false,
  hovered: null,
  headlights: false,
  campRadius: CAMP_RADIUS,
  bounds: BOUNDS,
  remoteIds: [],
  peerCount: 0,
  syncStatus: 'idle',

  // کاراکتر اختصاص‌یافته از بک‌اند
  character: DEFAULT_CHARACTER,
  characterUrl: null,
  characterLoading: false,
  characterError: null,

  // کمد لباس محلی (کلاه/عینک/پیراهن/اکسسوری) — از localStorage بازیابی می‌شود
  wardrobe: { ...DEFAULT_WARDROBE },

  // اکشن‌ها و ایموت‌های محلی
  action: null,
  actionStartedAt: 0,
  marshmallow: null,
  emote: null,
  emoteUntil: 0,

  // سیری (۰..۱۰۰) — با خوردن غذا پر می‌شود، آرام خالی می‌شود
  hunger: 80,

  // میکروفن
  micEnabled: true,
  // وضعیت واقعی LiveKit (جدا از وضعیت سینک Ably)
  voiceReady: false,
  // توکن LiveKit گرفته شده؟ (مستقل از اتصال به اتاق — برای پیشرفت لودینگ)
  voiceTokenReady: false,
  voiceError: null,
  // شناسه کاربر جاری + فهرست کسانی که واقعاً در حال صحبت‌اند (LiveKit)
  selfId: null,
  username: null,
  speakingIds: [],

  // مأموریت‌ها و اینونتوری
  quests: { ...initialQuests },
  collected: { parchments: [], lanterns: [], shells: [] },
  // اینونتوری پخت: شمارش مواد اولیه + غذاهای پخته‌شده (Phase 3a)
  ingredients: { raw_meat: 3, egg: 3, potato: 2, carrot: 2, corn: 2, flour: 2, milk: 2, mushroom: 2 },
  foods: [],
  // ایستگاه پخت باز — null = بسته
  cookingStation: null,
  // تابلوی نقشه‌ی چوبی — باز/بسته (پنل نقشه‌ی کل کمپ)
  mapOpen: false,  // اینونتوری ماهی صیدشده + وضعیت گسسته‌ی ماهیگیری (Phase 3b)
  fishCaught: [],
  fishingState: { isCasting: false, isWaiting: false, isReeling: false, spotIndex: -1 },
  // اینونتوری حشرات گرفته‌شده (Phase 3c)
  bugsCaught: [],
  nearBug: false,
  // گیاهان چیده‌شده (Phase 3d)
  forageItems: [],
  nearForage: null,
  // دکوراسیون کمپ (Phase 3f) — موقعیت‌های ثابت پس از جای‌گذاری
  decorations: [],
  decorMode: false,
  selectedDecor: null,
  // NPC و دیالوگ (Phase 4) — وضعیت هر NPC جداگانه ذخیره می‌شود
  npcInteractions: {}, // { [npcId]: { accepted, completed, giftGiven, storyHeard, xp } }
  activeDialogue: null, // { npcId, nodeKey, text, choices } | null
  npcBark: null, // { npcId, text, until } | null — حباب گفتار محیطی NPC
  friendshipLevels: {}, // { [npcId]: 1..5 }
  // چالش‌های روزانه (Phase 4.5) — ۲ چالش قطعی بر اساس تاریخ
  dailyDate: null,
  dailyChallenges: [], // [id, id]
  dailyProgress: emptyDailyProgress(),
  dailyCompleted: [], // idهای کامل‌شده‌ی امروز
  dailyXp: 0,
  // کلکسیون‌های پنهان (Phase 4)
  goldenAcorns: [], // ایندکس بلوط‌های طلایی جمع‌شده
  nightFireflies: 0, // کرم شب‌تاب جمع‌شده در شب (برای کوئست جادوگر)
  dialogueNode: null, // گره‌ی جاری دیالوگ (برای ادامه‌ی شاخه‌ها)
  unlockedItems: { hat: [], face: [], accessory: [], recipe: [], decor: [] }, // آیتم‌های بازشده با کوئست NPC
  toasts: [],
  nearInteractable: null, // { key, label }
  // لاگ کوچک چت گوشه‌ی صفحه (آخرین ۳ پیام)
  chatLog: [],
  // فاصله‌ی بازیکن تا هدف مرحله‌ی فعال (متر، گردشده) — برای راهنمای مسیر
  questDistance: null,
  // دیباگ جهت کاراکتر (Ctrl+Shift+F) — null یعنی خاموش
  facingDebug: null,
  // ورودی مجازی موبایل
  virtualInput: { forward: false, backward: false, left: false, right: false, run: false },

  setVirtualInput: (patch) => {
    Object.assign(get().virtualInput, patch);
  },

  setCharacter: (character, url) => set({ character, characterUrl: url, characterLoading: false }),
  setCharacterLoading: (loading) => set({ characterLoading: loading }),
  setCharacterError: (error) => set({ characterError: error, characterLoading: false }),

  // کمد: کل شیء wardrobe در store؛ ذخیره‌سازی localStorage در لایه‌ی UI انجام می‌شود
  setWardrobe: (wardrobe) => set({ wardrobe: normalizeWardrobe(wardrobe) }),

  setMicEnabled: (on) => set({ micEnabled: on }),
  setVoiceReady: (ready) => set({ voiceReady: Boolean(ready) }),
  setVoiceTokenReady: (ready) => set({ voiceTokenReady: Boolean(ready) }),
  setVoiceError: (error) => set({ voiceError: error, voiceReady: false, voiceTokenReady: false }),
  setSelfId: (id) => set({ selfId: id != null ? String(id) : null }),
  setUsername: (name) => set({ username: name ? String(name) : null }),
  setSpeaking: (ids) => {
    const next = Array.isArray(ids) ? ids.map(String) : [];
    const current = get().speakingIds;
    // مقایسه‌ی مجموعه‌ای تا set بی‌مورد (و re-render) رخ ندهد
    if (current.length === next.length && current.every((id, i) => id === next[i])) return;
    set({ speakingIds: next });
  },

  setLocalTransform: (x, z, rot, moving) => {
    local.x = x;
    local.z = z;
    local.rot = rot;
    local.moving = moving;
  },

  teleport: (x, z) => {
    local.x = x;
    local.z = z;
  },

  setSeat: (index, rest = 'sit') => {
    local.seat = index;
    local.rest = index !== null ? rest : null;
    set({ seated: index !== null, seatIndex: index, rest: index !== null ? rest : null });
  },

  sitAuto: () => {
    const state = get();
    if (state.seated) {
      state.setSeat(null);
      return;
    }
    // اول نزدیک‌ترین نقطه‌ی استراحت ثبت‌شده (هاموک/کیسه‌خواب/کنده/میز)
    const taken = new Set();
    for (const entry of remoteMap.values()) {
      if (entry.seat !== null && entry.seat !== undefined) taken.add(entry.seat);
    }
    const restSpot = findNearbyRestSpot(local.x, local.z, taken);
    if (restSpot) {
      state.setSeat(restSpot.seatIndex, restSpot.rest || 'sit');
      return;
    }
    if (!state.nearFire) return;
    const index = state.findFreeSeat(local.x, local.z);
    if (index !== null) state.setSeat(index, SEAT_SPOTS[index]?.rest || 'sit');
  },

  setNearFire: (near) => {
    if (get().nearFire !== near) set({ nearFire: near });
  },

  setHovered: (key) => {
    if (get().hovered !== key) set({ hovered: key });
  },

  setNearInteractable: (value) => {
    const current = get().nearInteractable;
    // مقایسه‌ی key و locked تا تغییر وضعیت قفل هم در HUD منعکس شود
    if (current?.key === value?.key && Boolean(current?.locked) === Boolean(value?.locked)) return;
    set({ nearInteractable: value });
  },

  // فقط وقتی مقدار گردشده عوض شود set می‌شود تا re-render بی‌مورد نباشد
  setQuestDistance: (distance) => {
    if (get().questDistance === distance) return;
    set({ questDistance: distance });
  },

  setHeadlights: (on) => set({ headlights: on }),
  setSyncStatus: (status) => set({ syncStatus: status }),
  setPeerCount: (count) => {
    setCampCrowd(count);
    set({ peerCount: count });
  },
  setFacingDebug: (value) => set({ facingDebug: value }),

  // -------------------------------------------------------------------------
  // Toast
  // -------------------------------------------------------------------------
  pushToast: (text, kind = 'info') => {
    toastSeq += 1;
    const id = toastSeq;
    set((s) => ({ toasts: [...s.toasts, { id, text, kind }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  // آخرین ۳ پیام برای لاگ گوشه (بدون تکرار)
  pushChatLog: (entry) => {
    if (!entry?.text) return;
    set((s) => {
      if (s.chatLog.some((m) => m.id === entry.id)) return s;
      return { chatLog: [...s.chatLog, entry].slice(-3) };
    });
  },

  // -------------------------------------------------------------------------
  // اکشن‌های تعاملی
  // -------------------------------------------------------------------------
  startAction: (type) => {
    local.action = type;
    set({ action: type, actionStartedAt: Date.now() });
  },

  endAction: () => {
    local.action = null;
    set({ action: null, actionStartedAt: 0, marshmallow: null });
  },

  setMarshmallow: (stage) => set({ marshmallow: stage }),

  startEmote: (emote, duration = 3200) => {
    local.emote = emote;
    set({ emote, emoteUntil: Date.now() + duration });
  },

  endEmote: () => {
    local.emote = null;
    set({ emote: null, emoteUntil: 0 });
  },

  // -------------------------------------------------------------------------
  // پخت (Phase 3a)
  // -------------------------------------------------------------------------
  openCooking: (stationId) => set({ cookingStation: stationId }),
  closeCooking: () => set({ cookingStation: null }),

  // -------------------------------------------------------------------------
  // تابلوی نقشه‌ی چوبی (Issue 3)
  // -------------------------------------------------------------------------
  openMap: () => set({ mapOpen: true }),
  closeMap: () => set({ mapOpen: false }),

  addIngredient: (id, count = 1) => {
    if (!id) return;
    set((s) => ({ ingredients: { ...s.ingredients, [id]: (s.ingredients[id] || 0) + count } }));
  },

  // برداشتن مواد برای پخت؛ اگر یکی کم بود هیچ‌کدام کم نمی‌شود
  consumeIngredients: (ids) => {
    if (!Array.isArray(ids) || ids.length === 0) return false;
    const state = get();
    const counts = {};
    for (const id of ids) counts[id] = (counts[id] || 0) + 1;
    for (const [id, need] of Object.entries(counts)) {
      if ((state.ingredients[id] || 0) < need) return false;
    }
    const next = { ...state.ingredients };
    for (const [id, need] of Object.entries(counts)) next[id] -= need;
    set({ ingredients: next });
    return true;
  },

  addFood: (dish) => {
    if (!dish?.id) return;
    set((s) => ({ foods: [...s.foods.slice(-29), dish] }));
    get().trackDaily('cook');
  },

  eatFood: (uid) => {
    const { foods } = get();
    const dish = foods.find((f) => f.uid === uid);
    if (!dish) return null;
    // فقط آیتم‌های غذایی واقعی خورده می‌شوند؛ آیتم نامعتبر از سینی حذف نمی‌شود
    if (dish.type !== 'food' && dish.edible !== true) {
      get().pushToast(`${dish.name || 'این آیتم'} خوردنی نیست`, 'warn');
      return null;
    }
    const restore = Math.max(0, Number(dish.hungerRestore ?? dish.hunger) || 0);
    set({ foods: foods.filter((f) => f.uid !== uid) });
    // انیمیشن خوردن + صداها (داده‌ی زنده بیرون React است)
    if (beginEating(local)) {
      get().startAction('eating');
      setTimeout(() => {
        if (get().action === 'eating') get().endAction();
      }, EAT_DURATION);
    }
    if (restore > 0) {
      get().addHunger(restore);
      get().pushToast(`${dish.name} خورده شد (+${restore} سیری)`, 'success');
      // متن شناور بالای صفحه: «+۲۰ سیری»
      emitFloatText(`+${restore} سیری`, '#65F5A0');
    } else {
      get().pushToast(`${dish.name} سوخته بود… سیری نداد`, 'warn');
    }
    return dish;
  },

  // سیری: افزودن/کاهش با محدوده‌ی ۰..۱۰۰
  addHunger: (amount) => {
    const value = Math.max(0, Math.min(100, (Number(get().hunger) || 0) + Number(amount || 0)));
    set({ hunger: value });
    return value;
  },

  setHunger: (amount) => set({ hunger: Math.max(0, Math.min(100, Number(amount) || 0)) }),

  // -------------------------------------------------------------------------
  // ماهیگیری (Phase 3b)
  // -------------------------------------------------------------------------
  setFishingState: (patch) => set((s) => ({ fishingState: { ...s.fishingState, ...patch } })),

  addFish: (fish) => {
    if (!fish?.id) return;
    set((s) => ({ fishCaught: [...s.fishCaught.slice(-39), fish] }));
    const label = fish.junk ? fish.name : `${fish.name} (${fish.weight} کیلو)`;
    get().pushToast(`صید شد: ${label}`, fish.junk ? 'warn' : 'success');
    if (!fish.junk) get().trackDaily('fish');
  },

  // -------------------------------------------------------------------------
  // حشرات (Phase 3c)
  // -------------------------------------------------------------------------
  setNearBug: (near) => {
    if (get().nearBug !== near) set({ nearBug: near });
  },

  addBug: (bug) => {
    if (!bug?.id) return;
    set((s) => ({ bugsCaught: [...s.bugsCaught.slice(-39), bug] }));
    get().pushToast(`گرفتی: ${bug.name}`, 'success');
    get().trackDaily('bug');
  },

  // -------------------------------------------------------------------------
  // گیاهان (Phase 3d)
  // -------------------------------------------------------------------------
  setNearForage: (item) => {
    const current = get().nearForage;
    if (current?.index === item?.index) return;
    set({ nearForage: item });
  },

  addForageItem: (item) => {
    if (!item?.id) return;
    set((s) => ({
      forageItems: [...s.forageItems.slice(-59), item],
      ingredients: { ...s.ingredients, [item.id]: (s.ingredients[item.id] || 0) + 1 },
    }));
    get().pushToast(`چیدی: ${item.name}`, 'success');
    get().trackDaily('forage');
    if (item.id === 'mushroom' || item.id === 'laetiporus') get().trackDaily('mushroom');
  },

  // -------------------------------------------------------------------------
  // دکوراسیون کمپ (Phase 3f)
  // -------------------------------------------------------------------------
  setDecorMode: (on) => set({ decorMode: Boolean(on) }),

  setSelectedDecor: (id) => set({ selectedDecor: id }),

  setDecorations: (list) => set({ decorations: Array.isArray(list) ? list : [] }),

  addDecoration: (entry) => {
    if (!entry?.uid) return;
    set((s) => {
      if (s.decorations.some((d) => d.uid === entry.uid)) return s;
      return { decorations: [...s.decorations, entry] };
    });
  },

  updateDecoration: (uid, patch) => {
    if (!uid) return;
    set((s) => ({
      decorations: s.decorations.map((d) => (d.uid === uid ? { ...d, ...patch } : d)),
    }));
  },

  removeDecoration: (uid) => {
    if (!uid) return;
    set((s) => ({ decorations: s.decorations.filter((d) => d.uid !== uid) }));
  },

  mergeDecorations: (list) => {
    if (!Array.isArray(list) || list.length === 0) return;
    set((s) => {
      const byUid = new Map(s.decorations.map((d) => [d.uid, d]));
      for (const entry of list) {
        if (entry?.uid) byUid.set(entry.uid, { ...(byUid.get(entry.uid) || {}), ...entry });
      }
      return { decorations: Array.from(byUid.values()) };
    });
  },

  // -------------------------------------------------------------------------
  // چالش‌های روزانه (Phase 4.5)
  // -------------------------------------------------------------------------
  initDailyChallenges: () => {
    const key = dayKey();
    if (get().dailyDate === key) return;
    const daily = loadDailyState(key);
    set({
      dailyDate: key,
      dailyChallenges: daily.challenges,
      dailyProgress: daily.progress,
      dailyCompleted: daily.completed,
      dailyXp: 0,
    });
  },

  // شمارنده‌ی روزانه: type یکی از cook/fish/forage/mushroom/pet/bug/acorn/firefly/talk
  trackDaily: (type, amount = 1, extra = null) => {
    const state = get();
    if (state.dailyDate !== dayKey()) state.initDailyChallenges();
    const current = get();
    const progress = { ...current.dailyProgress };
    if (type === 'talk') {
      if (!extra) return;
      progress.talk = Array.from(new Set([...(progress.talk || []), String(extra)]));
    } else {
      progress[type] = (Number(progress[type]) || 0) + amount;
    }
    set({ dailyProgress: progress });
    get().evaluateDailyChallenges();
    get().saveDailyChallenges();
  },

  // بررسی تکمیل چالش‌ها و ثبت پاداش XP (فقط یک‌بار)
  evaluateDailyChallenges: () => {
    const { dailyChallenges, dailyCompleted, dailyProgress, dailyXp } = get();
    const completed = [...dailyCompleted];
    let xp = dailyXp;
    for (const id of dailyChallenges) {
      if (completed.includes(id)) continue;
      const challenge = DAILY_BY_ID[id];
      if (!challenge) continue;
      if (challengeProgress(challenge, dailyProgress) >= challenge.target) {
        completed.push(id);
        xp += challenge.reward?.xp || 0;
        get().pushToast(`چالش روزانه کامل شد: ${challenge.description}`, 'success');
      }
    }
    if (completed.length !== dailyCompleted.length) {
      set({ dailyCompleted: completed, dailyXp: xp });
    }
  },

  saveDailyChallenges: () => {
    const { dailyDate, dailyChallenges, dailyProgress, dailyCompleted } = get();
    if (!dailyDate) return;
    saveDailyState({ date: dailyDate, challenges: dailyChallenges, completed: dailyCompleted, progress: dailyProgress });
  },

  // -------------------------------------------------------------------------
  // ذخیره/بازیابی پیشرفت محلی (Phase 4.5)
  // -------------------------------------------------------------------------
  hydrateProgress: (saved) => {
    if (!saved) return;
    const npcInteractions = {};
    for (const npcId of Object.keys(saved.friendship || {})) {
      const completed = (saved.completedQuests || []).includes(npcId);
      npcInteractions[npcId] = {
        xp: Number(saved.npcXp?.[npcId]) || 0,
        accepted: completed || Number(saved.npcXp?.[npcId]) > 0,
        completed,
      };
    }
    set({
      npcInteractions,
      friendshipLevels: { ...(saved.friendship || {}) },
      goldenAcorns: Array.isArray(saved.acorns) ? saved.acorns : [],
      nightFireflies: Number(saved.nightFireflies) || 0,
      unlockedItems: saved.unlockedItems || get().unlockedItems,
    });
  },

  // -------------------------------------------------------------------------
  // NPC / دوستی / دیالوگ (Phase 4)
  // -------------------------------------------------------------------------
  setActiveDialogue: (dialogue) => {
    set({ activeDialogue: dialogue });
    if (dialogue?.npcId) get().trackDaily('talk', 1, dialogue.npcId);
  },

  // حباب گفتار محیطی NPC (bark) — فقط یک bark فعال در هر لحظه
  showNpcBark: (npcId, text, ms = 4500) => {
    if (!npcId || !text) return;
    set({ npcBark: { npcId, text, until: Date.now() + ms } });
  },
  clearNpcBark: () => {
    if (get().npcBark) set({ npcBark: null });
  },
  setDialogueNode: (node) => set({ dialogueNode: node }),

  // پذیرفتن کوئست NPC (از دیالوگ)
  acceptNpcQuest: (npcId) => {
    if (!npcId) return;
    set((s) => ({
      npcInteractions: {
        ...s.npcInteractions,
        [npcId]: { ...(s.npcInteractions[npcId] || {}), accepted: true },
      },
    }));
  },

  // افزایش XP دوستی؛ سطح = ۱ + floor(xp/40)، حداکثر ۵
  addFriendshipXp: (npcId, xp = 0) => {
    if (!npcId || xp <= 0) return;
    set((s) => {
      const prev = s.npcInteractions[npcId] || {};
      const totalXp = (prev.xp || 0) + xp;
      const level = Math.min(5, 1 + Math.floor(totalXp / 40));
      return {
        npcInteractions: { ...s.npcInteractions, [npcId]: { ...prev, xp: totalXp } },
        friendshipLevels: { ...s.friendshipLevels, [npcId]: level },
      };
    });
  },

  markGiftGiven: (npcId) => {
    if (!npcId) return;
    set((s) => ({
      npcInteractions: {
        ...s.npcInteractions,
        [npcId]: { ...(s.npcInteractions[npcId] || {}), giftGiven: true },
      },
    }));
  },

  markStoryHeard: (npcId) => {
    if (!npcId) return;
    set((s) => ({
      npcInteractions: {
        ...s.npcInteractions,
        [npcId]: { ...(s.npcInteractions[npcId] || {}), storyHeard: true },
      },
    }));
  },

  // -------------------------------------------------------------------------
  // کلکسیون پنهان (Phase 4)
  // -------------------------------------------------------------------------
  collectGoldenAcorn: (index) => {
    const { goldenAcorns } = get();
    if (goldenAcorns.includes(index)) return false;
    const next = [...goldenAcorns, index];
    set({ goldenAcorns: next });
    get().pushToast(`بلوط طلایی: ${next.length} از ۶`, 'success');
    get().trackDaily('acorn');
    return true;
  },

  addNightFirefly: () => {
    set((s) => ({ nightFireflies: (s.nightFireflies || 0) + 1 }));
    get().trackDaily('firefly');
  },

  // تحویل کوئست NPC: مصرف مواد (در صورت وجود) + ثبت تکمیل + پاداش + XP دوستی
  completeNpcQuest: (npcId) => {
    const quest = NPC_QUESTS[npcId];
    if (!quest) return false;
    const state = get();
    if (state.npcInteractions[npcId]?.completed) return false;
    if (npcQuestValue(npcId, state) < quest.max) return false;

    // کسر مواد برای کوئست‌های تحویل‌دادنی
    if (quest.consume) {
      const ingredients = { ...state.ingredients };
      for (const [id, need] of Object.entries(quest.consume)) {
        ingredients[id] = Math.max(0, (ingredients[id] || 0) - need);
      }
      set({ ingredients });
    }

    const prev = get().npcInteractions[npcId] || {};
    const totalXp = (prev.xp || 0) + (quest.friendshipXp || 0);
    const level = Math.min(5, 1 + Math.floor(totalXp / 40));

    set((s) => ({
      npcInteractions: {
        ...s.npcInteractions,
        [npcId]: { ...prev, accepted: true, completed: true, xp: totalXp },
      },
      friendshipLevels: { ...s.friendshipLevels, [npcId]: level },
    }));

    if (quest.reward) {
      const r = quest.reward;
      if (r.kind === 'hat') get().unlockWardrobeItem('hat', r.id);
      else if (r.kind === 'recipe') get().unlockWardrobeItem('recipe', r.id);
      else if (r.kind === 'decor') get().unlockWardrobeItem('decor', r.id);
      get().pushToast(`مأموریت ${quest.title} کامل شد — ${r.label} باز شد!`, 'success');
    }
    return true;
  },

  // باز کردن آیتم کمد بدون تغییر انتخاب فعلی (unlock واقعی از quests خوانده می‌شود)
  unlockWardrobeItem: (slot, id) => {
    if (!slot || !id) return;
    set((s) => ({
      unlockedItems: {
        ...(s.unlockedItems || {}),
        [slot]: Array.from(new Set([...(s.unlockedItems?.[slot] || []), id])),
      },
    }));
  },

  // -------------------------------------------------------------------------
  // مأموریت‌ها
  // -------------------------------------------------------------------------
  addParchment: (index) => {
    const { quests, collected } = get();
    if (collected.parchments.includes(index)) return false;
    const parchments = [...collected.parchments, index];
    const count = parchments.length;
    set({
      collected: { ...collected, parchments },
      quests: { ...quests, parchments: count },
    });
    if (count >= 3) {
      get().pushToast('نقشه کامل شد! حالا فانوس‌ها را پیدا کن!', 'success');
    } else {
      get().pushToast(`تکه نقشه ${count}/3 پیدا شد`, 'success');
    }
    return true;
  },

  lightLantern: (index) => {
    const { quests, collected } = get();
    if (collected.lanterns.includes(index)) return false;
    // ترتیب اجباری: اول باید هر ۳ تکه نقشه پیدا شود
    if (quests.parchments < 3) {
      get().pushToast('اول باید ۳ تکه نقشه را پیدا کنی!', 'warn');
      return false;
    }
    const lanterns = [...collected.lanterns, index];
    const count = lanterns.length;
    set({
      collected: { ...collected, lanterns },
      quests: { ...quests, lanterns: count },
    });
    if (count >= 5) {
      get().pushToast('مسیر به سمت ساحل باز شد!', 'success');
    } else {
      get().pushToast(`فانوس روشن شد: ${count}/5`, 'success');
    }
    return true;
  },

  giveKey: () => {
    const { quests } = get();
    if (quests.hasKey) return false;
    // ترتیب اجباری: بعد از روشن شدن ۵ فانوس
    if (quests.lanterns < 5) {
      get().pushToast('اول باید ۵ فانوس را روشن کنی!', 'warn');
      return false;
    }
    set({ quests: { ...quests, hasKey: true } });
    get().pushToast('کلید زنگ‌زده از آب بیرون آمد!', 'success');
    return true;
  },

  openChest: () => {
    const { quests } = get();
    if (quests.chestOpened) return false;
    if (!quests.hasKey) {
      get().pushToast('صندوقچه قفل است. کلید را پیدا کن!', 'warn');
      return false;
    }
    set({ quests: { ...quests, chestOpened: true } });
    get().pushToast('گنج دزدان دریایی پیدا شد! کاپیتان پامپکین خوشحال است', 'success');
    return true;
  },
  collectShell: (index) => {
    const { quests, collected } = get();
    if (collected.shells.includes(index)) return false;
    const shells = [...collected.shells, index];
    const count = shells.length;
    set({ collected: { ...collected, shells }, quests: { ...quests, shells: count } });
    get().pushToast(`صدف/ستاره: ${count}/10`, 'info');
    return true;
  },

  readSign: (index) => {
    const { quests } = get();
    if (get().collected.signs?.includes(index)) return false;
    const signs = [...(get().collected.signs || []), index];
    set({
      collected: { ...get().collected, signs },
      quests: { ...quests, signsRead: signs.length },
    });
    return true;
  },

  // -------------------------------------------------------------------------
  // بازیکنان ریموت
  // -------------------------------------------------------------------------
  upsertRemote: (id, payload) => {
    const existing = remoteMap.get(id);
    if (existing) {
      const usernameChanged = Boolean(payload.username) && payload.username !== existing.username;
      const characterChanged = Boolean(payload.character) && payload.character !== existing.character;
      if (Number.isFinite(payload.x)) existing.target.x = payload.x;
      if (Number.isFinite(payload.z)) existing.target.z = payload.z;
      if (Number.isFinite(payload.rot)) existing.targetRot = payload.rot;
      // اگر seat در payload باشد حتماً اعمال می‌شود (null = بلند شدن از صندلی)
      if ('seat' in payload) existing.seat = payload.seat ?? null;
      existing.username = payload.username || existing.username;
      if (payload.character) existing.character = payload.character;
      if ('emote' in payload) existing.emote = payload.emote ?? null;
      if ('action' in payload) existing.action = payload.action ?? null;
      if ('marshmallowStage' in payload) existing.marshmallowStage = payload.marshmallowStage ?? null;
      if (payload.wardrobe) existing.wardrobe = payload.wardrobe;
      existing.lastSeen = performance.now();
      if (usernameChanged || characterChanged) set({ remoteIds: Array.from(remoteMap.keys()) });
      return;
    }

    const startX = Number.isFinite(payload.x) ? payload.x : 0;
    const startZ = Number.isFinite(payload.z) ? payload.z : 0;
    const startRot = Number.isFinite(payload.rot) ? payload.rot : 0;

    remoteMap.set(id, {
      id,
      target: { x: startX, z: startZ },
      current: { x: startX, z: startZ },
      targetRot: startRot,
      rot: startRot,
      seat: payload.seat ?? null,
      username: payload.username || 'مهمان',
      character: payload.character || DEFAULT_CHARACTER,
      emote: payload.emote ?? null,
      emoteUntil: 0,
      action: payload.action ?? null,
      actionUntil: 0,
      marshmallowStage: payload.marshmallowStage ?? null,
      wardrobe: payload.wardrobe ?? null,
      lastSeen: performance.now(),
    });

    set({ remoteIds: Array.from(remoteMap.keys()) });
  },

  patchRemote: (id, patch) => {
    const entry = remoteMap.get(id);
    if (!entry) return;
    Object.assign(entry, patch);
    entry.lastSeen = performance.now();
  },

  removeRemote: (id) => {
    if (!remoteMap.has(id)) return;
    remoteMap.delete(id);
    set({ remoteIds: Array.from(remoteMap.keys()) });
  },

  clearRemotes: () => {
    if (remoteMap.size === 0) return;
    remoteMap.clear();
    set({ remoteIds: [] });
  },

  findFreeSeat: (fromX, fromZ) => {
    const taken = new Set();
    for (const entry of remoteMap.values()) {
      if (entry.seat !== null) taken.add(entry.seat);
    }
    let best = null;
    let bestDist = Infinity;
    SEAT_SPOTS.forEach((spot, index) => {
      if (taken.has(index)) return;
      const dist = Math.hypot(spot.x - fromX, spot.z - fromZ);
      if (dist < bestDist) {
        bestDist = dist;
        best = index;
      }
    });
    return best;
  },
}));
