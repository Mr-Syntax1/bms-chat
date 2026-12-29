const DB_NAME = 'bms-chat-cache';
const DB_VERSION = 1;
const STORE_NAME = 'rooms';
export const CACHED_MESSAGE_LIMIT = 20;
const MAX_CACHED_ROOMS = 40;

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
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });

  return dbPromise;
}

function roomKey(userId, roomName) {
  return `${userId || 'anon'}:${roomName}`;
}

export async function getCachedRoomMessages(userId, roomName) {
  if (!userId || !roomName) return [];
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(roomKey(userId, roomName));
      req.onsuccess = () => {
        const record = req.result;
        resolve(Array.isArray(record?.messages) ? record.messages : []);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

function pruneOldRooms(db, userId) {
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.openCursor();
    const records = [];
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) {
        if (records.length > MAX_CACHED_ROOMS) {
          records
            .sort((a, b) => b.record.updatedAt - a.record.updatedAt)
            .slice(MAX_CACHED_ROOMS)
            .forEach(({ key }) => store.delete(key));
        }
        return;
      }
      const value = cursor.value;
      if (value?.userId === userId) {
        records.push({ key: cursor.key, record: value });
      }
      cursor.continue();
    };
  } catch {
    /* best effort */
  }
}

export async function saveRoomMessages(userId, roomName, messages) {
  if (!userId || !roomName || !Array.isArray(messages) || !messages.length) return false;
  const stable = messages
    .filter((m) => m && m.id && !String(m.id).startsWith('temp-'))
    .slice(-CACHED_MESSAGE_LIMIT);
  if (!stable.length) return false;

  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        key: roomKey(userId, roomName),
        userId,
        roomName,
        messages: stable,
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => {
        pruneOldRooms(db, userId);
        resolve(true);
      };
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function clearCachedRoomMessages(userId, roomName) {
  if (!userId || !roomName) return false;
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(roomKey(userId, roomName));
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
