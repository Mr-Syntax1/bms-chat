import { useEffect, useRef } from 'react';
import { ably, getChannel } from '../../lib/ably';
import { sanitizeRoomName } from '../../lib/roomName';
import { getCachedTurnIceServers, primeIceServers } from '../../lib/iceServers';
import { usePlayerStore, emitSpatialFrame, remoteMap } from '../stores/usePlayerStore';
import { playPositionalOneShot } from '../audio';
import { GUITAR_SOUNDS, YUM_SOUND } from '../sounds';
import GameMeshNetwork from '../webrtc/GameMeshNetwork';
import {
  setDecorContext,
  setDecorPublisher,
  initDecor,
  applyDecorMessage,
  isDecorEvent,
  syncDecorToPeers,
} from '../decorSync';
import {
  setActivityPublisher,
  applyActivityMessage,
  isActivityEvent,
  activityTick,
  noteCampfireWarmth,
  activity,
  CAMPFIRE_RADIUS,
} from '../groupActivities';

// نرخ ارسال موقعیت P2P: ۱۰ بار در ثانیه (۱۰۰ میلی‌ثانیه)
const P2P_INTERVAL = 100;
// در حالت fallback هر دو تیک (۲۰۰ms) یک‌بار روی Ably می‌رود
const PRUNE_INTERVAL = 2000;
const PRUNE_TIMEOUT = 9000;
// آستانه‌ی حرکت: جابه‌جایی کمتر از این مقدار (واحد) ارسال نمی‌شود
const THRESHOLD = 0.05;
// آستانه‌ی چرخش (رادیان)
const ROT_THRESHOLD = 0.1;
// ضربان اطمینان: حتی بدون حرکت، هر ۵۰۰ms یک‌بار موقعیت می‌رود
const HEARTBEAT_MS = 500;
// فهرست STUN پایه؛ TURN از /api/turn-credentials اضافه می‌شود
const BASE_ICE_SERVERS = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

function buildIceServers() {
  return [...BASE_ICE_SERVERS, ...getCachedTurnIceServers()];
}

// نام کانال سینک بازی از همان نام امنِ اتاق ساخته می‌شود تا هر دو بازیکن
// (حتی با نامی مثل «special bms») قطعاً به یک کانال برسند. قبلاً از
// encodeChannelPart استفاده می‌شد؛ نتیجه یکسان بود اما با نام LiveKit
// هم‌راستا نبود و دیباگ را سخت می‌کرد.
export function getGameChannelName(roomId) {
  return `game-state-${sanitizeRoomName(roomId)}`;
}

// کانال حضور بازی: فقط برای اینکه افرادِ داخل چت بفهمند چه کسانی در حال
// بازی هستند (بنر «X نفر در حال بازی»). از نام امن اتاق ساخته می‌شود تا با
// اتاق‌های دیگر قاطی نشود و دقیقاً با کانال سینک هم‌راستا باشد.
export function getGamePresenceChannelName(roomId) {
  return `game-presence-${sanitizeRoomName(roomId)}`;
}

const round2 = (n) => Math.round(n * 100) / 100;

// «دورهمی آتش»: اگر فعالیت فعال است و بازیکن نزدیک آتش می‌ماند، هر ثانیه
// یک امتیاز گرمی می‌گیرد (حداکثر هر ۱ ثانیه یک‌بار).
let lastWarmthAt = 0;
function noteCampfireWarmthIfNear() {
  if (activity.phase !== 'running' || activity.id !== 'campfire') return;
  const now = Date.now();
  if (now - lastWarmthAt < 1000) return;
  const { local } = usePlayerStore.getState();
  if (Math.hypot(local.x, local.z) <= CAMPFIRE_RADIUS) {
    lastWarmthAt = now;
    noteCampfireWarmth();
  }
}

// در StrictMode افکت دو بار اجرا می‌شود؛ با توکن نشست مطمئن می‌شویم
// cleanup قدیمی، کانال نشست جدید را detach/release نکند
const sessions = new Map();
let sessionSeq = 0;

export function useGameSync({ roomId, user, enabled = true, mode = 'auto' }) {
  const lastSentRef = useRef({ x: null, z: null, rot: null, seat: null, at: 0 });
  const disposedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !roomId || !user?.id) return undefined;

    disposedRef.current = false;
    lastSentRef.current = { x: null, z: null, rot: null, seat: null, at: 0 };

    const channelName = getGameChannelName(roomId);
    const channel = getChannel(channelName);
    const presenceChannel = getChannel(getGamePresenceChannelName(roomId));
    const store = usePlayerStore.getState();
    store.setSyncStatus('connecting');

    // P2P فقط در حالت p2p/auto فعال است؛ در سریع‌ترین حالت TURN را از قبل آماده کن
    const wantsP2P = mode !== 'ably-fallback';
    let mesh = null;
    if (wantsP2P) {
      primeIceServers().catch(() => {});
      mesh = new GameMeshNetwork({
        selfId: user.id,
        channel,
        iceServers: buildIceServers,
        onPosition: (peerId, data) => {
          if (String(peerId) === String(user.id)) return;
          const entry = remoteMap.get(String(peerId));
          if (!entry) {
            usePlayerStore.getState().upsertRemote(String(peerId), {
              x: data.x,
              z: data.z,
              rot: data.rot,
            });
            return;
          }
          entry.target.x = data.x;
          entry.target.z = data.z;
          if (Number.isFinite(data.rot)) entry.targetRot = data.rot;
          entry.lastSeen = performance.now();
        },
        onStatus: (status) => {
          if (!disposedRef.current) usePlayerStore.getState().setSyncStatus(status);
        },
      });
    }

    // دکوراسیون: زمینه‌ی اتاق/مالک + بارگذاری از localStorage + تزریق ناشر
    setDecorContext(roomId, user.id);
    initDecor(roomId);
    setDecorPublisher((type, extra) => publishPlayerAction(roomId, user, type, extra));
    // ناشر فعالیت‌های گروهی: همان کانال player-action اتاق
    setActivityPublisher((type, extra) => publishPlayerAction(roomId, user, type, extra));

    const sessionToken = ++sessionSeq;
    sessions.set(channelName, sessionToken);
    const isStale = () => sessions.get(channelName) !== sessionToken;

    let intervalId = null;
    let ready = false;
    let onConnectionReady = null;
    let fallbackTick = 0;
    // مرجع آخرین کمد ارسال‌شده — مقایسه‌ی شیء (نه JSON در هر بسته)
    let lastWardrobeRef = null;

    const selfPayload = (includeWardrobe = false) => {
      const { local, character, marshmallow, wardrobe } = usePlayerStore.getState();
      const payload = {
        x: round2(local.x),
        z: round2(local.z),
        rot: round2(local.rot),
        seat: local.seat,
        emote: local.emote,
        action: local.action,
        marshmallowStage: marshmallow,
        userId: user.id,
        username: user.username,
        character,
      };
      // کمد فقط هنگام تغییر فرستاده می‌شود؛ فرستادن آن با هر بسته‌ی موقعیت
      // (۱۵ بار در ثانیه) در سمت گیرنده آبجکت تازه می‌ساخت و Character
      // بازیکنان ریموت ۱۵ بار در ثانیه re-render می‌شد (افت شدید FPS با ۲+ نفر).
      if (includeWardrobe || wardrobe !== lastWardrobeRef) {
        lastWardrobeRef = wardrobe;
        payload.wardrobe = wardrobe;
      }
      return payload;
    };

    const publishPosition = (force = false) => {
      const payload = selfPayload(false);
      const last = lastSentRef.current;

      // تغییر وضعیت گسسته (نشستن/ایموت/اکشن/مارشمالو) همیشه فوری ارسال می‌شود
      const stateChanged =
        last.seat !== payload.seat ||
        last.emote !== payload.emote ||
        last.action !== payload.action ||
        last.marshmallowStage !== payload.marshmallowStage;

      const p2pReady = Boolean(mesh && mesh.isHealthy());

      if (p2pReady) {
        // موقعیت روی DataChannel؛ فضای Ably آزاد می‌شود
        mesh.sendPosition({ x: payload.x, y: 0, z: payload.z, rot: payload.rot });
        if (stateChanged) {
          // وضعیت‌های گسسته (نشستن/ایموت/اکشن) به‌ندرت روی Ably می‌روند
          lastSentRef.current = { ...payload, at: Date.now() };
          channel.publish('player-move', payload).catch(() => {});
        }
        return;
      }

      // fallback: مسیر قبلی Ably (با آستانه‌ی حرکت)
      if (!force && !stateChanged) {
        const dx = last.x == null ? Infinity : Math.abs(payload.x - last.x);
        const dz = last.z == null ? Infinity : Math.abs(payload.z - last.z);
        const dRot = last.rot == null ? Infinity : Math.abs(payload.rot - last.rot);
        if (dx <= THRESHOLD && dz <= THRESHOLD && dRot <= ROT_THRESHOLD) {
          return;
        }
      }

      lastSentRef.current = { ...payload, at: Date.now() };
      channel.publish('player-move', payload).catch(() => {});
    };

    const onPlayerMove = (message) => {
      const data = message?.data;
      if (!data || !data.userId) return;
      if (String(data.userId) === String(user.id)) return;
      usePlayerStore.getState().upsertRemote(String(data.userId), data);
    };

    const onPlayerLeft = (message) => {
      const data = message?.data;
      if (!data?.userId) return;
      usePlayerStore.getState().removeRemote(String(data.userId));
    };

    // رویدادهای لحظه‌ای اکشن/ایموت/گیتار بازیکنان دیگر
    const onPlayerAction = (message) => {
      const data = message?.data;
      if (!data || !data.userId) return;
      if (String(data.userId) === String(user.id)) return;

      // دکوراسیون پیش از گارد remoteMap بررسی می‌شود؛ آیتم‌های بازیکن
      // ناشناس/رفته هم باید اعمال شوند (موقعیت ثابت‌اند، نه ریموت زنده).
      if (isDecorEvent(data.type)) {
        applyDecorMessage(data);
        return;
      }

      // فعالیت‌های گروهی: وضعیت اتاق است، نه وضعیت یک بازیکن مشخص
      if (isActivityEvent(data.type)) {
        applyActivityMessage(data);
        return;
      }

      const id = String(data.userId);
      const entry = remoteMap.get(id);
      if (!entry) return;

      const now = Date.now();
      const duration = Number(data.duration) || 0;

      switch (data.type) {
        case 'action':
          entry.action = data.action ?? null;
          entry.actionUntil = duration ? now + duration : 0;
          if (data.action === 'marshmallow') {
            entry.marshmallowStage = 'roasting';
          }
          if (data.action === 'guitar') {
            playPositionalOneShot(data.sound || GUITAR_SOUNDS[0], [entry.current.x, 1.2, entry.current.z], {
              volume: 0.75,
            });
          }
          break;
        case 'action-end':
          entry.action = null;
          entry.actionUntil = 0;
          entry.marshmallowStage = null;
          break;
        case 'guitar': {
          // پخش صدای گیتار از موقعیت بازیکن (رویداد مستقل)
          const soundUrl = data.sound || GUITAR_SOUNDS[0];
          playPositionalOneShot(soundUrl, [entry.current.x, 1.2, entry.current.z], { volume: 0.8 });
          entry.action = 'guitar';
          entry.actionUntil = now + (duration || 5000);
          break;
        }
        case 'marshmallow-ready':
          entry.marshmallowStage = 'ready';
          playPositionalOneShot(YUM_SOUND, [entry.current.x, 1.2, entry.current.z], {
            volume: 0.7,
          });
          break;
        case 'emote': {
          entry.emote = data.emote ?? null;
          entry.emoteUntil = duration ? now + duration : 0;
          // تعامل هدفمند: اگر این ایموت به ما اشاره دارد، ما هم متقابل اجرا می‌کنیم
          const targetedAtMe =
            data.targetId != null && String(data.targetId) === String(user.id);
          // بغل/بزن‌قدش دو نفره: اگر فرستنده در فاصله‌ی نزدیک ماست، ما هم اجرا می‌کنیم
          if ((data.emote === 'hug' || data.emote === 'highfive') && data.emote) {
            const { local } = usePlayerStore.getState();
            const dist = Math.hypot(entry.current.x - local.x, entry.current.z - local.z);
            if (dist <= 2.5) {
              const store = usePlayerStore.getState();
              store.startEmote(data.emote, duration || 3400);
              setTimeout(() => {
                if (usePlayerStore.getState().emote === data.emote) {
                  usePlayerStore.getState().endEmote();
                }
              }, duration || 3400);
            }
          } else if (targetedAtMe && data.emote) {
            // بزن‌قدش/دست‌تکون هدفمند: طرف مقابل هم پاسخ می‌دهد
            const store = usePlayerStore.getState();
            const reply = data.emote === 'wave' ? 'wave' : data.emote;
            store.startEmote(reply, duration || 3400);
            setTimeout(() => {
              if (usePlayerStore.getState().emote === reply) {
                usePlayerStore.getState().endEmote();
              }
            }, duration || 3400);
          }
          break;
        }
        default:
          break;
      }
      entry.lastSeen = performance.now();
    };

    const upsertFromMember = (member) => {
      if (!member?.clientId || String(member.clientId) === String(user.id)) return;
      const payload = {
        x: member.data?.x ?? 0,
        z: member.data?.z ?? 0,
        rot: member.data?.rot ?? 0,
        seat: member.data?.seat ?? null,
        username: member.data?.username,
        character: member.data?.character,
      };
      if (member.data && 'emote' in member.data) payload.emote = member.data.emote;
      if (member.data && 'action' in member.data) payload.action = member.data.action;
      if (member.data && 'marshmallowStage' in member.data) {
        payload.marshmallowStage = member.data.marshmallowStage;
      }
      if (member.data && 'wardrobe' in member.data) payload.wardrobe = member.data.wardrobe;
      usePlayerStore.getState().upsertRemote(String(member.clientId), payload);
    };

    const onPresenceEnter = (member) => {
      upsertFromMember(member);
      // تازه‌وارد باید لیست کامل دکوراسیون را بگیرد
      syncDecorToPeers();
      channel.presence
        .get()
        .then((members) => {
          if (!Array.isArray(members)) return;
          usePlayerStore.getState().setPeerCount(members.length);
          if (mesh) {
            const ids = members.map((m) => m.clientId);
            if (mesh.active) mesh.updatePlayers(ids);
            else mesh.joinRoom(roomId, ids);
          }
        })
        .catch(() => {});
      channel.publish('player-move', selfPayload(true)).catch(() => {});
    };

    const onPresenceLeave = (member) => {
      if (!member?.clientId) return;
      usePlayerStore.getState().removeRemote(String(member.clientId));
      channel.presence
        .get()
        .then((members) => {
          if (!Array.isArray(members)) return;
          usePlayerStore.getState().setPeerCount(members.length);
          if (mesh) {
            const ids = members.map((m) => m.clientId);
            if (mesh.active) mesh.updatePlayers(ids);
            else mesh.joinRoom(roomId, ids);
          }
        })
        .catch(() => {});
    };

    const syncPresenceMembers = async () => {
      try {
        const members = (await channel.presence.get()) || [];
        members.forEach(upsertFromMember);
        usePlayerStore.getState().setPeerCount(members.length);
        if (mesh) {
          const ids = members.map((m) => m.clientId);
          if (mesh.active) mesh.updatePlayers(ids);
          else mesh.joinRoom(roomId, ids);
        }
      } catch {
        /* ignore */
      }
    };

    channel.subscribe('player-move', onPlayerMove).catch(() => {});
    channel.subscribe('player-left', onPlayerLeft).catch(() => {});
    channel.subscribe('player-action', onPlayerAction).catch(() => {});
    channel.presence.subscribe('enter', onPresenceEnter).catch(() => {});
    channel.presence.subscribe('leave', onPresenceLeave).catch(() => {});

    const onReady = () => {
      if (disposedRef.current || ready || isStale()) return;
      ready = true;

      const { local, character, wardrobe } = usePlayerStore.getState();

      channel.presence
        .enter({
          username: user.username,
          character,
          wardrobe,
          x: round2(local.x),
          z: round2(local.z),
          rot: round2(local.rot),
          seat: local.seat,
        })
        .catch(() => {});

      // حضور بازی: افراد داخل چت با این کانال می‌فهمند چه کسی در بازی است.
      // data سبک است (فقط برای بنر) و جدا از حضور سنگینِ سینک نگه داشته می‌شود.
      presenceChannel.presence
        .enter({
          userId: String(user.id),
          username: user.username,
          joinedAt: Date.now(),
        })
        .catch(() => {});

      syncPresenceMembers();
      usePlayerStore.getState().setSyncStatus('connected');

      // تازه‌واردها آیتم‌های ما را بگیرند + ما هم از آن‌ها بخواهیم (اتصال دیرتر)
      syncDecorToPeers();

      intervalId = setInterval(() => {
        if (mesh && mesh.isHealthy()) {
          publishPosition(false);
        } else {
          // fallback روی Ably با نرخ ۲۰۰ms (هر دو تیک ۱۰۰ms یک‌بار)
          fallbackTick += 1;
          if (fallbackTick % 2 === 0) {
            const force = Date.now() - (lastSentRef.current.at || 0) > HEARTBEAT_MS;
            publishPosition(force);
          }
        }
        emitSpatialFrame();
        activityTick();
        noteCampfireWarmthIfNear();
      }, P2P_INTERVAL);
    };

    const startSync = () => {
      if (disposedRef.current || isStale()) return;
      if (channel.state === 'attached') {
        onReady();
      } else {
        channel.once('attached', onReady);
        channel
          .attach()
          .then(() => onReady())
          .catch(() => {});
      }
    };

    if (ably.connection.state === 'connected') {
      startSync();
    } else {
      onConnectionReady = () => startSync();
      ably.connection.once('connected', onConnectionReady);
    }

    const pruneId = setInterval(() => {
      const now = performance.now();
      for (const [id, entry] of Array.from(remoteMap.entries())) {
        if (now - entry.lastSeen > PRUNE_TIMEOUT) {
          usePlayerStore.getState().removeRemote(id);
        }
      }
    }, PRUNE_INTERVAL);

    return () => {
      disposedRef.current = true;
      ready = false;
      if (intervalId) clearInterval(intervalId);
      clearInterval(pruneId);
      setDecorPublisher(null);
      setActivityPublisher(null);
      if (mesh) mesh.leaveRoom();

      const stale = isStale();

      try {
        channel.unsubscribe('player-move', onPlayerMove);
        channel.unsubscribe('player-left', onPlayerLeft);
        channel.unsubscribe('player-action', onPlayerAction);
        channel.presence.unsubscribe('enter', onPresenceEnter);
        channel.presence.unsubscribe('leave', onPresenceLeave);
        channel.off('attached', onReady);
        if (onConnectionReady) ably.connection.off('connected', onConnectionReady);
      } catch {
        /* ignore */
      }

      if (stale) return;

      sessions.delete(channelName);

      if (ably.connection.state === 'connected') {
        channel.publish('player-left', selfPayload()).catch(() => {});
        // خروج از حضور بازی تا بنر برای بقیه محو شود
        presenceChannel.presence.leave().catch(() => {});
        channel.presence
          .leave()
          .catch(() => {})
          .finally(() => {
            channel
              .detach()
              .catch(() => {})
              .finally(() => {
                try {
                  ably.channels.release(channelName);
                } catch {
                  /* ignore */
                }
                try {
                  ably.channels.release(getGamePresenceChannelName(roomId));
                } catch {
                  /* ignore */
                }
              });
          });
      } else {
        try {
          ably.channels.release(channelName);
        } catch {
          /* ignore */
        }
        try {
          ably.channels.release(getGamePresenceChannelName(roomId));
        } catch {
          /* ignore */
        }
      }

      const state = usePlayerStore.getState();
      state.clearRemotes();
      state.setSyncStatus('idle');
      state.setPeerCount(0);
      setDecorContext(null, null);
    };
  }, [roomId, user?.id, user?.username, enabled, mode]);

  return { channelName: roomId ? getGameChannelName(roomId) : null };
}

// انتشار رویداد اکشن/ایموت/گیتار روی کانال بازی
export function publishPlayerAction(roomId, user, type, extra = {}) {
  if (!roomId || !user?.id) return;
  const channel = getChannel(getGameChannelName(roomId));
  channel
    .publish('player-action', {
      userId: user.id,
      username: user.username,
      type,
      at: Date.now(),
      ...extra,
    })
    .catch(() => {});
}
