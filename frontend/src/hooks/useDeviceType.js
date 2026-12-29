import { useEffect, useState } from 'react';
import { detectDevice } from '../lib/device';

function subscribeMedia(query, onChange) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const mql = window.matchMedia(query);
  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }
  if (typeof mql.addListener === 'function') {
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }
  return () => {};
}

export function useDeviceType() {
  const [device, setDevice] = useState(() => detectDevice());

  useEffect(() => {
    const update = () => setDevice(detectDevice());
    const unsubscribers = [
      subscribeMedia('(pointer: coarse)', update),
      subscribeMedia('(hover: none)', update),
      subscribeMedia('(any-pointer: fine)', update),
    ];
    window.addEventListener('orientationchange', update);
    return () => {
      unsubscribers.forEach((unsub) => unsub());
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return device;
}
