const DB_NAME = 'bms-media-cache';
const DB_VERSION = 2;
const STORE_NAME = 'media';
const PARTIAL_STORE_NAME = 'partials';

let dbPromise = null;

function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    let request;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(PARTIAL_STORE_NAME)) {
        db.createObjectStore(PARTIAL_STORE_NAME, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });

  return dbPromise;
}

export async function getCachedMedia(key) {
  if (!key) return null;
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function hasCachedMedia(key) {
  const record = await getCachedMedia(key);
  return Boolean(record?.blob);
}

export async function saveCachedMedia(key, blob, meta = {}) {
  if (!key || !blob) return false;
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        key,
        blob,
        name: meta.name || 'media',
        type: meta.type || blob.type || 'application/octet-stream',
        size: blob.size,
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deleteCachedMedia(key) {
  if (!key) return false;
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getPartialDownload(key) {
  if (!key) return null;
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PARTIAL_STORE_NAME, 'readonly');
      const req = tx.objectStore(PARTIAL_STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function savePartialDownload(key, partial = {}) {
  if (!key) return false;
  const db = await openDb();
  if (!db) return false;
  const chunks = Array.isArray(partial.chunks) ? partial.chunks.filter(Boolean) : [];
  if (!chunks.length) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PARTIAL_STORE_NAME, 'readwrite');
      tx.objectStore(PARTIAL_STORE_NAME).put({
        key,
        chunks,
        receivedBytes: Number(partial.receivedBytes) || 0,
        totalBytes: Number(partial.totalBytes) || 0,
        fileName: partial.fileName || 'media',
        fileType: partial.fileType || '',
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deletePartialDownload(key) {
  if (!key) return false;
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PARTIAL_STORE_NAME, 'readwrite');
      tx.objectStore(PARTIAL_STORE_NAME).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export function getMediaCacheKey(msg) {
  if (!msg) return null;
  return msg.fileUrl || msg.id || msg._id || null;
}
