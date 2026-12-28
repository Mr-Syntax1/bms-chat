import { useCallback, useRef, useState } from 'react';
import { resolveFileAccessUrl } from '../lib/fileAccess';

export function useFileAccessUrl(msg) {
  const original = typeof msg?.fileUrl === 'string' ? msg.fileUrl : '';
  const initial = msg?.fileAccessUrl || original;
  const [url, setUrl] = useState(initial);
  const retriedRef = useRef(false);

  const prefetch = useCallback(() => {
    if (!msg?.fileAccessUrl || !original) return;
    resolveFileAccessUrl(original)
      .then((fresh) => {
        if (fresh) setUrl(fresh);
      })
      .catch(() => {});
  }, [msg?.fileAccessUrl, original]);

  const refresh = useCallback(async () => {
    if (!original) return url;
    try {
      const fresh = await resolveFileAccessUrl(original, { force: true });
      if (fresh) {
        setUrl(fresh);
        return fresh;
      }
    } catch {
      /* fall back to the current URL */
    }
    return url;
  }, [original, url]);

  const onError = useCallback(async () => {
    if (!original || retriedRef.current) return false;
    retriedRef.current = true;
    try {
      const fresh = await resolveFileAccessUrl(original, { force: true });
      if (fresh) {
        setUrl(fresh);
        return true;
      }
    } catch {
      /* leave the error state to the caller */
    }
    return false;
  }, [original]);

  return { url, original, prefetch, refresh, onError };
}
