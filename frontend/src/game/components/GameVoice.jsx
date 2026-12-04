import { useCallback, useEffect } from 'react';
import { LiveKitRoom, RoomAudioRenderer, useRoomContext } from '@livekit/components-react';
import { useLivekitToken } from '../hooks/useLivekitToken';
import { useSpatialVoice } from '../hooks/useSpatialVoice';
import { usePlayerStore } from '../stores/usePlayerStore';
import { setVoiceController, clearVoiceController } from '../voiceControl';
import { attachVoiceActivity, detachVoiceActivity } from '../voiceActivity';

// فعال‌سازی خودکار میکروفن به‌محض اتصال (بعد از کلیک Start)
function MicAutoEnable({ micEnabled }) {
  const room = useRoomContext();

  useEffect(() => {
    const lp = room?.localParticipant;
    if (!lp) return;
    // اگر کاربر میکروفن را خاموش کرده، عمداً خاموش می‌ماند
    lp.setMicrophoneEnabled(Boolean(micEnabled)).catch((err) => {
      if (import.meta.env.DEV) console.warn('[Voice] setMicrophoneEnabled failed:', err?.message);
      usePlayerStore.getState().setVoiceError('دسترسی به میکروفن ممکن نشد');
    });
  }, [room, micEnabled]);

  return null;
}

// سیاست Autoplay مرورگر: <audio> تا اولین تعامل کاربر پخش نمی‌شود.
// بدون این، در تماس صوتی هیچ صدایی شنیده نمی‌شود (خطای رایج LiveKit).
function AudioUnlock({ enabled }) {
  const room = useRoomContext();

  useEffect(() => {
    if (!room) return undefined;

    const kick = () => {
      try {
        room.startAudio?.().catch(() => {});
      } catch {
        /* ignore */
      }
    };

    // تلاش فوری + روی اولین تعامل کاربر (کلیک/لمس/کلید)
    kick();
    window.addEventListener('pointerdown', kick, { once: true });
    window.addEventListener('touchstart', kick, { once: true });
    window.addEventListener('keydown', kick, { once: true });

    // تغییر وضعیت audio playback که LiveKit گزارش می‌دهد (blocked → playable)
    const onPlaybackChanged = () => kick();
    try {
      room.on?.('audioPlaybackChanged', onPlaybackChanged);
    } catch {
      /* ignore */
    }

    return () => {
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('touchstart', kick);
      window.removeEventListener('keydown', kick);
      try {
        room.off?.('audioPlaybackChanged', onPlaybackChanged);
      } catch {
        /* ignore */
      }
    };
  }, [room, enabled]);

  return null;
}

// پل ارتباطی: اتاق LiveKit → هوک Spatial + کنترل میکروفن برای HUD
function VoiceBridge({ registerRoom, micEnabled, setMicEnabled }) {
  const room = useRoomContext();
  const setMicEnabledStore = usePlayerStore((s) => s.setMicEnabled);
  const setVoiceReady = usePlayerStore((s) => s.setVoiceReady);

  useEffect(() => {
    registerRoom(room);
    setVoiceReady(Boolean(room));
    // نشانگر صحبت فقط از رویداد واقعی LiveKit تغذیه می‌شود
    if (room) attachVoiceActivity(room);
    return () => {
      detachVoiceActivity();
      registerRoom(null);
      setVoiceReady(false);
    };
  }, [room, registerRoom, setVoiceReady]);

  useEffect(() => {
    setMicEnabledStore(micEnabled);
  }, [micEnabled, setMicEnabledStore]);

  // کنترلر بیرونی: دکمه‌ی میکروفن در HUD
  useEffect(() => {
    const fn = (next) => {
      setMicEnabled(next);
      return true;
    };
    setVoiceController(fn);
    return () => clearVoiceController(fn);
  }, [setMicEnabled]);

  return null;
}

/**
 * صدای ویس LiveKit به‌صورت کامپوننت مستقل (sibling کانواس، نه والد آن)
 * تا با آماده شدن توکن، Canvas بازی remount نشود.
 * توکن از همان ابتدا گرفته می‌شود (برای نمایش پیشرفت واقعی در صفحه‌ی لودینگ)،
 * اما اتصال به اتاق فقط پس از `connect` (یعنی بعد از کلیک ورود) انجام می‌شود
 * تا درخواست دسترسی میکروفن پیش از اقدام کاربر مطرح نشود.
 */
export default function GameVoice({ roomId, enabled = true, connect = true }) {
  const { token, serverUrl, status, error } = useLivekitToken({ roomId, enabled });
  const { micEnabled, setMicEnabled, registerRoom } = useSpatialVoice({ enabled: enabled && connect });
  const setVoiceError = usePlayerStore((s) => s.setVoiceError);
  const setVoiceTokenReady = usePlayerStore((s) => s.setVoiceTokenReady);
  const pushToast = usePlayerStore((s) => s.pushToast);

  // وضعیت خطای LiveKit را در استور نگه می‌داریم؛ کاربر هم toast می‌بیند
  // (قبلاً خطا فقط در استور می‌ماند و کاربر هیچ فیدبکی نمی‌گرفت)
  useEffect(() => {
    if (status === 'error') {
      const message = error || 'اتصال به LiveKit ناموفق بود';
      setVoiceError(message);
      pushToast('اتصال صوتی برقرار نشد', 'warn');
    } else if (status === 'ready') {
      setVoiceError(null);
    }
  }, [status, error, setVoiceError, pushToast]);

  // توکن آماده است؟ (مستقل از اتصال واقعی به اتاق)
  const tokenReady = status === 'ready' && Boolean(token) && Boolean(serverUrl);
  useEffect(() => {
    setVoiceTokenReady(tokenReady);
    return () => setVoiceTokenReady(false);
  }, [tokenReady, setVoiceTokenReady]);

  // ⚠️ این callbackها باید پایدار بمانند: خودِ <LiveKitRoom> آن‌ها را در
  // dependency array افکتِ connect می‌گذارد. اگر تابع در هر رندر جدید ساخته
  // شود (مثل قبل که inline بود)، هر re-render باعث فراخوانی دوباره‌ی
  // room.connect() می‌شد و کنسول پر از «already connected to room» می‌شد.
  const handleRoomError = useCallback(() => {
    setVoiceError('اتصال به LiveKit قطع شد');
    pushToast('اتصال صوتی قطع شد', 'warn');
  }, [setVoiceError, pushToast]);

  if (!tokenReady || !connect) return null;

  return (
    <LiveKitRoom
      token={token}
      serverUrl={serverUrl}
      connect
      audio
      video={false}
      onError={handleRoomError}
      style={{ display: 'contents' }}
    >
      <RoomAudioRenderer />
      <AudioUnlock enabled={connect} />
      <MicAutoEnable micEnabled={micEnabled} />
      <VoiceBridge registerRoom={registerRoom} micEnabled={micEnabled} setMicEnabled={setMicEnabled} />
    </LiveKitRoom>
  );
}
