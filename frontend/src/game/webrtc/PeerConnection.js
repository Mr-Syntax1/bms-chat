const SIGNAL_EVENT = 'webrtc-signal';
const DATA_CHANNEL_LABEL = 'game-sync';
const MAX_ICE_RESTARTS = 5;
const RESTART_BASE_DELAY = 1000;
const MAX_BUFFERED_BYTES = 256 * 1024;

function toSignalCandidate(candidate) {
  if (!candidate) return null;
  if (typeof candidate.toJSON === 'function') return candidate.toJSON();
  return {
    candidate: candidate.candidate,
    sdpMid: candidate.sdpMid,
    sdpMLineIndex: candidate.sdpMLineIndex,
    usernameFragment: candidate.usernameFragment,
  };
}

function toSignalSdp(description) {
  if (!description) return null;
  return { type: description.type, sdp: description.sdp };
}

export default class PeerConnection {
  constructor({
    selfId,
    peerId,
    roomId,
    channel,
    iceServers = [],
    initiator = false,
    onPosition,
    onOpen,
    onClose,
    onError,
  }) {
    this.selfId = String(selfId);
    this.peerId = String(peerId);
    this.roomId = roomId;
    this.channel = channel;
    this.iceServers = iceServers;
    this.initiator = Boolean(initiator);
    this.onPosition = onPosition || (() => {});
    this.onOpen = onOpen || (() => {});
    this.onClose = onClose || (() => {});
    this.onError = onError || (() => {});

    this.closed = false;
    this.open = false;
    this.remoteSet = false;
    this.makingOffer = false;
    this.iceRestarts = 0;
    this.reconnectTimer = null;
    this.pendingCandidates = [];
    this.pc = null;
    this.dataChannel = null;

    this._createPeerConnection();
    if (this.initiator) {
      this._setupDataChannel(this.pc.createDataChannel(DATA_CHANNEL_LABEL, { ordered: true }));
    }
  }

  get isOpen() {
    return this.open;
  }

  start() {
    if (!this.initiator || this.closed) return;
    this.negotiate().catch((err) => this.onError(this.peerId, err));
  }

  async negotiate(iceRestart = false) {
    if (this.closed || !this.pc) return;
    try {
      this.makingOffer = true;
      const offer = await this.pc.createOffer(iceRestart ? { iceRestart: true } : undefined);
      await this.pc.setLocalDescription(offer);
      this._publish({ type: 'offer', sdp: toSignalSdp(offer) });
    } finally {
      this.makingOffer = false;
    }
  }

  async handleSignal(data) {
    if (this.closed || !this.pc || !data) return;
    try {
      if (data.type === 'offer') {
        if (this.makingOffer) return;
        await this.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        this.remoteSet = true;
        await this._flushCandidates();
        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        this._publish({ type: 'answer', sdp: toSignalSdp(answer) });
      } else if (data.type === 'answer') {
        await this.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        this.remoteSet = true;
        await this._flushCandidates();
      } else if (data.type === 'ice-candidate' && data.candidate) {
        if (!this.remoteSet) {
          this.pendingCandidates.push(data.candidate);
          return;
        }
        await this.pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    } catch (err) {
      this.onError(this.peerId, err);
    }
  }

  send(payload) {
    const channel = this.dataChannel;
    if (!this.open || !channel || channel.readyState !== 'open') return false;
    if (channel.bufferedAmount > MAX_BUFFERED_BYTES) return false;
    try {
      channel.send(payload);
      return true;
    } catch {
      return false;
    }
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.open = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    try {
      this.dataChannel?.close();
    } catch {
      /* ignore */
    }
    try {
      this.pc?.close();
    } catch {
      /* ignore */
    }
    this.dataChannel = null;
    this.pc = null;
  }

  _createPeerConnection() {
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    this.pc = pc;

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this._publish({
          type: 'ice-candidate',
          candidate: toSignalCandidate(event.candidate),
        });
      }
    };

    pc.ondatachannel = (event) => {
      if (event.channel?.label === DATA_CHANNEL_LABEL) {
        this._setupDataChannel(event.channel);
      }
    };

    pc.onconnectionstatechange = () => this._onConnectionState();
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'failed') this._scheduleReconnect();
    };
  }

  _setupDataChannel(channel) {
    this.dataChannel = channel;
    channel.binaryType = 'arraybuffer';

    channel.onopen = () => {
      this.open = true;
      this.iceRestarts = 0;
      this.onOpen(this.peerId);
    };

    channel.onclose = () => {
      this.open = false;
      this.onClose(this.peerId);
    };

    channel.onerror = (err) => {
      this.onError(this.peerId, err);
    };

    channel.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (data?.type === 'position') this.onPosition(this.peerId, data);
    };
  }

  _onConnectionState() {
    const state = this.pc?.connectionState;
    if (state === 'connected') {
      this.iceRestarts = 0;
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      return;
    }
    if (state === 'closed') {
      this.open = false;
      this.onClose(this.peerId);
      return;
    }
    if (state === 'failed' || state === 'disconnected') this._scheduleReconnect();
  }

  _scheduleReconnect() {
    if (this.closed || !this.pc || this.reconnectTimer) return;
    if (this.iceRestarts >= MAX_ICE_RESTARTS) {
      this.onError(this.peerId, new Error('WebRTC reconnect exhausted'));
      return;
    }
    const delay = RESTART_BASE_DELAY * 2 ** this.iceRestarts;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.closed || !this.pc) return;
      if (this.pc.connectionState === 'connected') return;
      this.iceRestarts += 1;
      if (this.initiator) {
        this.negotiate(true).catch((err) => this.onError(this.peerId, err));
      } else {
        this._scheduleReconnect();
      }
    }, delay);
  }

  async _flushCandidates() {
    const candidates = this.pendingCandidates.splice(0);
    for (const candidate of candidates) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        /* ignore late or duplicate candidates */
      }
    }
  }

  _publish(payload) {
    if (!this.channel) return;
    this.channel
      .publish(SIGNAL_EVENT, {
        ...payload,
        from: this.selfId,
        to: this.peerId,
        roomId: this.roomId,
      })
      .catch((err) => this.onError(this.peerId, err));
  }
}
