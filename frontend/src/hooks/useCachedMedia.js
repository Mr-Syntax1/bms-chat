import { useCallback, useEffect, useRef, useState } from 'react';
import { getCachedMedia } from '../lib/mediaCache';

export function useCachedMedia(key, enabled = true) {
  const [state, setState] = useState({ key: null, url: null, blob: null });
  const currentUrlRef = useRef(null);

  useEffect(() => {
    if (!key || !enabled) return undefined;
    let cancelled = false;

    const apply = (record) => {
      if (cancelled) return;
      if (!record?.blob) {
        setState({ key, url: null, blob: null });
        return;
      }
      if (currentUrlRef.current) {
        try { URL.revokeObjectURL(currentUrlRef.current); } catch { /* ignore */ }
        currentUrlRef.current = null;
      }
      const objectUrl = URL.createObjectURL(record.blob);
      currentUrlRef.current = objectUrl;
      setState({ key, url: objectUrl, blob: record.blob });
    };

    getCachedMedia(key).then(apply).catch(() => {});

    const onCached = (event) => {
      if (event?.detail?.key !== key) return;
      getCachedMedia(key).then(apply).catch(() => {});
    };
    window.addEventListener('bms:media-cached', onCached);

    return () => {
      cancelled = true;
      window.removeEventListener('bms:media-cached', onCached);
      if (currentUrlRef.current) {
        try { URL.revokeObjectURL(currentUrlRef.current); } catch { /* ignore */ }
        currentUrlRef.current = null;
      }
    };
  }, [key, enabled]);

  const refresh = useCallback(() => {
    if (!key) return;
    getCachedMedia(key).then((record) => {
      if (!record?.blob) return;
      if (currentUrlRef.current) {
        try { URL.revokeObjectURL(currentUrlRef.current); } catch { /* ignore */ }
      }
      const objectUrl = URL.createObjectURL(record.blob);
      currentUrlRef.current = objectUrl;
      setState({ key, url: objectUrl, blob: record.blob });
    }).catch(() => {});
  }, [key]);

  const isCurrent = state.key === key;
  return {
    url: isCurrent ? state.url : null,
    blob: isCurrent ? state.blob : null,
    refresh,
  };
}
