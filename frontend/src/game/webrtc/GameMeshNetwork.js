import PeerConnection from './PeerConnection';
import { MAX_PLAYERS } from '../constants';

const SIGNAL_EVENT = 'webrtc-signal';
const POSITION_THRESHOLD = 0.05;
const ROT_THRESHOLD = 0.1;
const HEARTBEAT_MS = 500;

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
      const peer = this.peers.get(String(data.from));
      if (peer) peer.handleSignal(data);
    };
    this.channel.subscribe(SIGNAL_EVENT, this._signalHandler).catch(() => {});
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
      }
    }

    for (const id of this.players) {
      if (this.peers.has(id)) continue;
      const initiator = this.selfId < id;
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
      if (initiator) peer.start();
    }
  }

  _reportStatus(status) {
    const next = status || (this.getOpenPeerCount() > 0 ? 'connected' : 'connecting');
    this.onStatus(next, this.getOpenPeerCount());
  }
}
