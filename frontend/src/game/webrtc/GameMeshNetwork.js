import PeerConnection from './PeerConnection';
import { MAX_PLAYERS } from '../constants';

const SIGNAL_EVENT = 'webrtc-signal';
const POSITION_THRESHOLD = 0.05;
const ROT_THRESHOLD = 0.1;
const HEARTBEAT_MS = 500;
// سیگنال‌هایی که قبل از ساخت peer می‌رسند نگه داشته می‌شوند.
// سناریوی واقعی: هر دو بازیکن هم‌زمان وارد می‌شوند؛ presence.get() در یک طرف
// دیرتر resolve می‌شود، پس offer قبل از ساخت PeerConnection می‌رسد و قبلاً
// بی‌صدا دور ریخته می‌شد → اتصال P2P هرگز برقرار نمی‌شد.
const MAX_PENDING_SIGNALS = 64;
const PENDING_TTL_MS = 15000;

const round2 = (n) => Math.round(n * 100) / 100;

export default class GameMeshNetwork {
  constructor({ selfId, channel, iceServers = [], onPosition, onStatus } = {}) {
    this.selfId = selfId != null ? String(selfId) : null;
    this.channel = channel;
    this.iceServers = iceServers;
    this.onPosition = onPosition || (() => {});
    this.onStatus = onStatus || (() => {});

    this.roomId = null;
    this.peers = new Map();
    this.players = [];
    this.active = false;
    this.lastSent = { x: null, z: null, rot: null, at: 0 };
    this._signalHandler = null;
    // peerId → [{ data, at }]
    this._pending = new Map();
  }

  joinRoom(roomId, players = []) {
    if (!this.selfId || !this.channel || !roomId) return false;

    const others = this._otherIds(players);
    if (others.length > MAX_PLAYERS - 1) {
      // Over capacity: stay inactive so the caller keeps Ably sync.
      this.leaveRoom();
      return false;
    }

    this.roomId = roomId;
    this.players = others;
    this.active = true;
    this._bindSignaling();
    this._syncPeers();
    return true;
  }

  updatePlayers(players = []) {
    if (!this.active) return;
    const others = this._otherIds(players);
    if (others.length > MAX_PLAYERS - 1) {
      this.leaveRoom();
      this.onStatus('connected', 0);
      return;
    }
    const same =
      others.length === this.players.length &&
      others.every((id, i) => id === this.players[i]);
    if (same) return;
    this.players = others;
    this._syncPeers();
  }

  leaveRoom() {
    this.active = false;
    if (this.channel && this._signalHandler) {
      try {
        this.channel.unsubscribe(SIGNAL_EVENT, this._signalHandler);
      } catch {
        /* ignore */
      }
    }
    this._signalHandler = null;
    this._pending.clear();
    for (const peer of this.peers.values()) peer.close();
    this.peers.clear();
    this.players = [];
    this.roomId = null;
    this.lastSent = { x: null, z: null, rot: null, at: 0 };
  }

  sendPosition(pos) {
    if (!this.active || !pos) return false;

    const x = round2(Number.isFinite(pos.x) ? pos.x : 0);
    const z = round2(Number.isFinite(pos.z) ? pos.z : 0);
    const rot = round2(Number.isFinite(pos.rot) ? pos.rot : 0);

    const last = this.lastSent;
    const now = Date.now();
    const moved =
      last.x == null ||
      Math.abs(x - last.x) > POSITION_THRESHOLD ||
      Math.abs(z - last.z) > POSITION_THRESHOLD ||
      Math.abs(rot - last.rot) > ROT_THRESHOLD;
    if (!moved && now - last.at < HEARTBEAT_MS) return false;

    this.lastSent = { x, z, rot, at: now };

    const payload = JSON.stringify({
      type: 'position',
      x,
      y: Number.isFinite(pos.y) ? pos.y : 0,
      z,
      rot,
      t: now,
    });

    let sent = false;
    for (const peer of this.peers.values()) {
      if (peer.isOpen && peer.send(payload)) sent = true;
    }
    return sent;
  }

  getOpenPeerCount() {
    let count = 0;
    for (const peer of this.peers.values()) if (peer.isOpen) count += 1;
    return count;
  }

  isHealthy() {
    if (!this.active || this.players.length === 0) return false;
    return this.getOpenPeerCount() > 0;
  }

  _otherIds(players) {
    return (Array.isArray(players) ? players : [])
      .map((p) => (typeof p === 'object' && p ? p.clientId ?? p.id : p))
      .map((id) => (id != null ? String(id) : null))
      .filter((id) => id && id !== this.selfId);
  }

  _bindSignaling() {
    if (!this.channel || this._signalHandler) return;
    this._signalHandler = (message) => {
      const data = message?.data;
      if (!data || data.roomId !== this.roomId) return;
      if (String(data.to) !== this.selfId) return;
      if (String(data.from) === this.selfId) return;

      const fromId = String(data.from);
      const peer = this.peers.get(fromId);
      if (peer) {
        peer.handleSignal(data);
        return;
      }
      // peer هنوز ساخته نشده (مثلاً offer قبل از presence.get رسیده) → بافر کن
      this._queueSignal(fromId, data);
    };
    this.channel.subscribe(SIGNAL_EVENT, this._signalHandler).catch(() => {});
  }

  _queueSignal(peerId, data) {
    const now = Date.now();
    let queue = this._pending.get(peerId);
    if (!queue) {
      queue = [];
      this._pending.set(peerId, queue);
    }
    // فقط سیگنال‌های تازه؛ جلوگیری از رشد بی‌نهایت در نشست خراب
    for (let i = queue.length - 1; i >= 0; i -= 1) {
      if (now - queue[i].at > PENDING_TTL_MS) queue.splice(i, 1);
    }
    if (queue.length >= MAX_PENDING_SIGNALS) queue.shift();
    queue.push({ data, at: now });
  }

  _drainPending(peerId, peer) {
    const queue = this._pending.get(peerId);
    if (!queue || !peer) return;
    this._pending.delete(peerId);
    const now = Date.now();
    for (const item of queue) {
      if (now - item.at > PENDING_TTL_MS) continue;
      peer.handleSignal(item.data);
    }
  }

  _resolveIceServers() {
    if (typeof this.iceServers === 'function') {
      try {
        const resolved = this.iceServers();
        return Array.isArray(resolved) ? resolved : [];
      } catch {
        return [];
      }
    }
    return Array.isArray(this.iceServers) ? this.iceServers : [];
  }

  _syncPeers() {
    for (const [id, peer] of Array.from(this.peers.entries())) {
      if (!this.players.includes(id)) {
        peer.close();
        this.peers.delete(id);
        this._pending.delete(id);
      }
    }

    // فقط یک طرف offer می‌دهد؛ مقایسه‌ی رشته‌ای در هر دو سمت یک نتیجه دارد.
    // (تلاش برای localeCompare می‌تواند با locale/نوع داده ناسازگار شود)
    const selfIds = this.selfId;
    for (const id of this.players) {
      if (this.peers.has(id)) continue;
      const initiator = selfIds < id;
      const peer = new PeerConnection({
        selfId: this.selfId,
        peerId: id,
        roomId: this.roomId,
        channel: this.channel,
        iceServers: this._resolveIceServers(),
        initiator,
        onPosition: (peerId, data) => this.onPosition(peerId, data),
        onOpen: () => this._reportStatus('connected'),
        onClose: () => this._reportStatus(),
        onError: () => this._reportStatus(),
      });
      this.peers.set(id, peer);
      // سیگنال‌های زودرس (offer/answer/ICE) اکنون قابل اعمال هستند
      this._drainPending(id, peer);
      if (import.meta.env?.DEV) {
        console.debug('[GameP2P] peer', id, initiator ? 'INITIATOR (sends offer)' : 'answerer', 'room', this.roomId);
      }
      if (initiator) peer.start();
    }
  }

  _reportStatus(status) {
    const next = status || (this.getOpenPeerCount() > 0 ? 'connected' : 'connecting');
    this.onStatus(next, this.getOpenPeerCount());
  }
}
