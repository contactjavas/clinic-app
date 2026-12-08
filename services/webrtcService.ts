import {
  joinTelemedicineRoomFn,
  leaveTelemedicineRoomFn,
  pollTelemedicineSignalsFn,
  sendTelemedicineSignalFn,
} from '../server/telemedicineFunctions';
import type { RoomPeer, SignalingMessage } from '../server/telemedicineSignaling';

export type WebRtcConnectionState =
  | 'idle'
  | 'connecting'
  | 'waiting-peer'
  | 'connected'
  | 'failed';

export interface WebRtcCallbacks {
  onStateChange: (state: WebRtcConnectionState) => void;
  onLocalStream: (stream: MediaStream | null) => void;
  onRemoteStream: (stream: MediaStream | null) => void;
  onPeersChange: (peers: RoomPeer[]) => void;
  onNotice?: (message: string) => void;
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export class TelemedicinePeerClient {
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private roomId: string | null = null;
  private peerId: string | null = null;
  private remotePeerId: string | null = null;
  private role: 'HOST' | 'GUEST' = 'HOST';
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private lastTimestamp = 0;
  private hasSentOffer = false;
  private callbacks: WebRtcCallbacks;

  constructor(callbacks: WebRtcCallbacks) {
    this.callbacks = callbacks;
  }

  async start(roomId: string, role: 'HOST' | 'GUEST'): Promise<{ audioOnly: boolean }> {
    await this.stop();
    this.roomId = roomId;
    this.role = role;
    this.hasSentOffer = false;
    this.callbacks.onStateChange('connecting');

    let audioOnly = false;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        this.localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        try {
          this.localStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          audioOnly = true;
          this.callbacks.onNotice?.('Kamera tidak tersedia; beralih ke mode audio saja.');
        } catch {
          this.localStream = null;
          this.callbacks.onNotice?.('Izin kamera/mikrofon ditolak; bergabung dalam mode terima saja.');
        }
      }
    }
    this.callbacks.onLocalStream(this.localStream);

    if (typeof RTCPeerConnection === 'undefined') {
      this.callbacks.onStateChange('failed');
      throw new Error('Browser tidak mendukung WebRTC RTCPeerConnection.');
    }

    const joined = await joinTelemedicineRoomFn({ roomId, role });
    this.peerId = joined.peerId;
    this.lastTimestamp = Date.now() - 5000;
    this.callbacks.onPeersChange(joined.peers);

    this.initPeerConnection();
    this.callbacks.onStateChange('waiting-peer');

    if (role === 'HOST' && joined.peers.some((p) => p.peerId !== this.peerId)) {
      const target = joined.peers.find((p) => p.peerId !== this.peerId);
      if (target) {
        this.remotePeerId = target.peerId;
        await this.createAndSendOffer(target.peerId);
      }
    }

    this.pollTimer = setInterval(() => {
      void this.pollSignals();
    }, 1500);

    return { audioOnly };
  }

  private initPeerConnection() {
    this.pc = new RTCPeerConnection({ iceServers: DEFAULT_ICE_SERVERS });
    this.remoteStream = new MediaStream();

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        this.pc.addTrack(track, this.localStream);
      }
    }

    this.pc.ontrack = (event) => {
      const incoming = event.streams[0];
      if (incoming) {
        this.remoteStream = incoming;
      } else if (this.remoteStream) {
        this.remoteStream.addTrack(event.track);
      }
      this.callbacks.onRemoteStream(this.remoteStream);
    };

    this.pc.onicecandidate = (event) => {
      if (event.candidate && this.roomId && this.peerId) {
        void sendTelemedicineSignalFn({
          roomId: this.roomId,
          peerId: this.peerId,
          toPeerId: this.remotePeerId ?? undefined,
          type: 'ice-candidate',
          data: event.candidate.toJSON(),
        }).catch(() => {});
      }
    };

    this.pc.onconnectionstatechange = () => {
      const state = this.pc?.connectionState;
      if (state === 'connected') {
        this.callbacks.onStateChange('connected');
      } else if (state === 'failed' || state === 'disconnected') {
        this.callbacks.onStateChange('waiting-peer');
      }
    };
  }

  private async createAndSendOffer(targetPeerId: string) {
    if (!this.pc || !this.roomId || !this.peerId || this.hasSentOffer) return;
    this.hasSentOffer = true;
    const offer = await this.pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
    await this.pc.setLocalDescription(offer);
    await sendTelemedicineSignalFn({
      roomId: this.roomId,
      peerId: this.peerId,
      toPeerId: targetPeerId,
      type: 'offer',
      data: { type: offer.type, sdp: offer.sdp },
    });
  }

  private async pollSignals() {
    if (!this.roomId || !this.peerId) return;
    try {
      const res = await pollTelemedicineSignalsFn({
        roomId: this.roomId,
        peerId: this.peerId,
        sinceTimestamp: this.lastTimestamp,
      });
      this.lastTimestamp = Math.max(this.lastTimestamp, res.serverTime);
      this.callbacks.onPeersChange(res.peers);

      if (this.role === 'HOST' && !this.hasSentOffer) {
        const other = res.peers.find((p) => p.peerId !== this.peerId);
        if (other) {
          this.remotePeerId = other.peerId;
          await this.createAndSendOffer(other.peerId);
        }
      }

      for (const msg of res.messages) {
        await this.handleSignal(msg);
      }
    } catch {
      // Transient polling error; retry on next tick
    }
  }

  private async handleSignal(msg: SignalingMessage) {
    if (!this.pc || !this.roomId || !this.peerId) return;
    if (msg.type === 'offer' && msg.payload && typeof msg.payload === 'object') {
      this.remotePeerId = msg.fromPeerId;
      await this.pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
      const answer = await this.pc.createAnswer();
      await this.pc.setLocalDescription(answer);
      await sendTelemedicineSignalFn({
        roomId: this.roomId,
        peerId: this.peerId,
        toPeerId: msg.fromPeerId,
        type: 'answer',
        data: { type: answer.type, sdp: answer.sdp },
      });
    } else if (msg.type === 'answer' && msg.payload && typeof msg.payload === 'object') {
      if (this.pc.signalingState === 'have-local-offer') {
        await this.pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
      }
    } else if (msg.type === 'ice-candidate' && msg.payload && typeof msg.payload === 'object') {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(msg.payload as RTCIceCandidateInit));
      } catch {
        // Ignore out-of-order candidate
      }
    } else if (msg.type === 'bye') {
      this.hasSentOffer = false;
      this.remotePeerId = null;
      this.callbacks.onRemoteStream(null);
      this.callbacks.onStateChange('waiting-peer');
      this.callbacks.onNotice?.(`${msg.fromName} meninggalkan ruang konsultasi.`);
    }
  }

  setMicMuted(muted: boolean) {
    if (!this.localStream) return;
    for (const track of this.localStream.getAudioTracks()) {
      track.enabled = !muted;
    }
  }

  setVideoMuted(muted: boolean) {
    if (!this.localStream) return;
    for (const track of this.localStream.getVideoTracks()) {
      track.enabled = !muted;
    }
  }

  async stop() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    const roomId = this.roomId;
    const peerId = this.peerId;
    this.roomId = null;
    this.peerId = null;
    this.remotePeerId = null;
    this.hasSentOffer = false;

    if (roomId && peerId) {
      void leaveTelemedicineRoomFn({ roomId, peerId }).catch(() => {});
    }
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) track.stop();
      this.localStream = null;
    }
    this.remoteStream = null;
    this.callbacks.onLocalStream(null);
    this.callbacks.onRemoteStream(null);
    this.callbacks.onPeersChange([]);
    this.callbacks.onStateChange('idle');
  }
}
