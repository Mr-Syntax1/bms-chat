// ---------------------------------------------------------------------------
// Volleyball.jsx — توپ والیبال ساحلی (فاز ۳)
//
//  • یک توپ ثابت روی ساحل برای فعالیت «والیبال»؛ با E نزدیک توپ، ضربه و
//    امتیاز ثبت می‌شود (network از groupActivities).
//  • حرکت توپ محلی و سبک است: پرش کوتاه بعد از هر ضربه (هیچ همگام‌سازی
//    موقعیتی لازم نیست، چون امتیاز است که اهمیت دارد).
// ---------------------------------------------------------------------------
import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { getGroundHeight } from '../terrain';
import { registerInteractable, registerActivitySpot } from '../interactionRegistry';
import { usePlayerStore } from '../stores/usePlayerStore';
import {
  activity,
  noteVolleyballHit,
  VOLLEYBALL_SPOT,
  VOLLEYBALL_RANGE,
} from '../groupActivities';
import { playPositionalOneShot } from '../audio';
import { BUG_CATCH_SOUND } from '../sounds';

const BALL_RADIUS = 0.28;

export default function Volleyball() {
  const groupRef = useRef(null);
  const stateRef = useRef({ vy: 0, active: false });

  const baseY = getGroundHeight(VOLLEYBALL_SPOT.x, VOLLEYBALL_SPOT.z) + BALL_RADIUS;

  // ثبت به‌عنوان تعامل (E) — از رجیستری موجود استفاده می‌کنیم
  useEffect(() => {
    const unsub = registerInteractable('volleyball-ball', groupRef.current);
    const unsubSpot = registerActivitySpot({
      key: 'volleyball-ball',
      label: 'ضربه به توپ',
      x: VOLLEYBALL_SPOT.x,
      z: VOLLEYBALL_SPOT.z,
      radius: VOLLEYBALL_RANGE,
      action: () => {
        const running = activity.phase === 'running' && activity.id === 'volleyball';
        if (!running) {
          usePlayerStore.getState().pushToast('والیبال فعال نیست — با V فعالیت را شروع کنید', 'warn');
          return;
        }
        if (noteVolleyballHit()) {
          stateRef.current.vy = 4.2;
          const { local } = usePlayerStore.getState();
          playPositionalOneShot(BUG_CATCH_SOUND, [local.x, 1.2, local.z], { volume: 0.7 });
        }
      },
    });
    return () => {
      unsub();
      unsubSpot();
    };
  }, []);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const st = stateRef.current;
    // فیزیک ساده‌ی پرش توپ روی زمین
    st.vy -= 12 * 0.016;
    let y = group.position.y + st.vy * 0.016;
    if (y <= baseY) {
      y = baseY;
      st.vy = 0;
    }
    group.position.y = y;
    // چرخش آرام توپ
    group.rotation.x += 0.01;
    group.rotation.y += 0.013;
  });

  return (
    <group ref={groupRef} position={[VOLLEYBALL_SPOT.x, baseY, VOLLEYBALL_SPOT.z]}>
      <mesh castShadow>
        <sphereGeometry args={[BALL_RADIUS, 18, 14]} />
        <meshStandardMaterial color="#f5ebdd" roughness={0.7} />
      </mesh>
      {/* نوارهای رنگی والیبال — دو حلقه‌ی نازک */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[BALL_RADIUS * 1.005, 0.025, 6, 24]} />
        <meshStandardMaterial color="#ff9a4d" roughness={0.6} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[BALL_RADIUS * 1.005, 0.025, 6, 24]} />
        <meshStandardMaterial color="#65F5A0" roughness={0.6} />
      </mesh>
      {/* سایه‌ی نرم زیر توپ */}
      <mesh position={[0, -baseY + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[BALL_RADIUS * 1.3, 16]} />
        <meshBasicMaterial color="#000" transparent opacity={0.18} depthWrite={false} />
      </mesh>
    </group>
  );
}
