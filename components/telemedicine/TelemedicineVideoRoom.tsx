import { Show, createSignal, onCleanup } from 'solid-js';
import {
  Copy,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Users,
  Video,
  VideoOff,
} from 'lucide';
import {
  TelemedicinePeerClient,
  type WebRtcConnectionState,
} from '../../services/webrtcService';
import type { RoomPeer } from '../../server/telemedicineSignaling';
import { showToast } from '../../services/toastService';
import Icon from '../common/Icon';

interface TelemedicineVideoRoomProps {
  roomId: string;
  patientName: string;
  timeSlot: string;
}

export function TelemedicineVideoRoom(props: TelemedicineVideoRoomProps) {
  const [connState, setConnState] = createSignal<WebRtcConnectionState>('idle');
  const [roomRole, setRoomRole] = createSignal<'HOST' | 'GUEST'>('HOST');
  const [micMuted, setMicMuted] = createSignal(false);
  const [videoMuted, setVideoMuted] = createSignal(false);
  const [peers, setPeers] = createSignal<RoomPeer[]>([]);
  const [hasRemoteVideo, setHasRemoteVideo] = createSignal(false);

  let localVideoEl: HTMLVideoElement | undefined;
  let remoteVideoEl: HTMLVideoElement | undefined;
  let currentLocalStream: MediaStream | null = null;
  let currentRemoteStream: MediaStream | null = null;

  const client = new TelemedicinePeerClient({
    onStateChange: setConnState,
    onLocalStream: (stream) => {
      currentLocalStream = stream;
      if (localVideoEl) {
        localVideoEl.srcObject = stream;
        if (stream) void localVideoEl.play().catch(() => {});
      }
    },
    onRemoteStream: (stream) => {
      currentRemoteStream = stream;
      setHasRemoteVideo(Boolean(stream && stream.getTracks().length > 0));
      if (remoteVideoEl) {
        remoteVideoEl.srcObject = stream;
        if (stream) void remoteVideoEl.play().catch(() => {});
      }
    },
    onPeersChange: setPeers,
    onNotice: (msg) => showToast(msg, 'info'),
  });

  onCleanup(() => {
    void client.stop();
  });

  const isSessionActive = () => connState() !== 'idle';

  const handleStart = async () => {
    try {
      setMicMuted(false);
      setVideoMuted(false);
      const { audioOnly } = await client.start(props.roomId, roomRole());
      showToast(
        audioOnly
          ? `Terhubung ke ruang ${props.roomId} (Audio Only).`
          : `Ruang WebRTC ${props.roomId} aktif (${roomRole()}).`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal memulai sesi video WebRTC.',
        'error'
      );
    }
  };

  const handleStop = async () => {
    await client.stop();
    showToast('Sesi video telemedicine diakhiri.', 'info');
  };

  const handleToggleMic = () => {
    const next = !micMuted();
    setMicMuted(next);
    client.setMicMuted(next);
  };

  const handleToggleVideo = () => {
    const next = !videoMuted();
    setVideoMuted(next);
    client.setVideoMuted(next);
  };

  const handleCopyRoomId = async () => {
    try {
      await navigator.clipboard.writeText(props.roomId);
      showToast(`Kode ruang ${props.roomId} disalin.`, 'success');
    } catch {
      showToast(`Kode ruang: ${props.roomId}`, 'info');
    }
  };

  const statusLabel = () => {
    switch (connState()) {
      case 'connecting':
        return 'Menghubungkan...';
      case 'waiting-peer':
        return 'Menunggu Lawan Bicara';
      case 'connected':
        return 'Terhubung (WebRTC P2P)';
      case 'failed':
        return 'Koneksi Gagal';
      default:
        return 'Standby';
    }
  };

  return (
    <div
      data-component="TelemedicineVideoRoom"
      class="bg-slate-900 rounded-[2.5rem] overflow-hidden border border-main shadow-glow relative aspect-video flex flex-col justify-between"
    >
      <Show
        when={isSessionActive()}
        fallback={
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center p-5 sm:p-6 text-white space-y-4">
            <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Icon icon={Video} size={34} />
            </div>
            <div class="space-y-1">
              <p class="text-base sm:text-lg font-black">{props.patientName}</p>
              <p class="text-xs text-slate-300">
                Ruang Signaling: <span class="font-mono font-bold text-emerald-400">{props.roomId}</span>
              </p>
            </div>
            <div class="flex items-center gap-2 bg-white/10 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setRoomRole('HOST')}
                class={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                  roomRole() === 'HOST' ? 'bg-emerald-600 text-white' : 'text-slate-300'
                }`}
              >
                Host / Dokter
              </button>
              <button
                type="button"
                onClick={() => setRoomRole('GUEST')}
                class={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                  roomRole() === 'GUEST' ? 'bg-emerald-600 text-white' : 'text-slate-300'
                }`}
              >
                Tamu / Pendamping
              </button>
            </div>
            <button
              type="button"
              onClick={() => void handleStart()}
              class="px-6 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-500 transition-all"
            >
              Mulai Video Konsultasi WebRTC
            </button>
          </div>
        }
      >
        <div class="absolute inset-0 bg-slate-950">
          <video
            ref={(el) => {
              remoteVideoEl = el;
              if (currentRemoteStream) el.srcObject = currentRemoteStream;
            }}
            autoplay
            playsinline
            class={`w-full h-full object-cover ${hasRemoteVideo() ? 'opacity-100' : 'opacity-0'}`}
          />
          <Show when={!hasRemoteVideo()}>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-slate-300 p-4 text-center">
              <Icon icon={Radio} size={32} class="text-emerald-400 animate-pulse mb-2" />
              <p class="text-sm font-black text-white">{statusLabel()}</p>
              <p class="text-xs text-slate-400 mt-1 max-w-xs">
                Buka ruang <span class="font-mono text-emerald-400">{props.roomId}</span> di perangkat atau tab lain sebagai Tamu untuk menghubungkan stream WebRTC.
              </p>
            </div>
          </Show>

          <video
            ref={(el) => {
              localVideoEl = el;
              if (currentLocalStream) el.srcObject = currentLocalStream;
            }}
            autoplay
            muted
            playsinline
            class="absolute bottom-16 right-4 w-28 sm:w-40 aspect-video rounded-2xl border-2 border-emerald-500/70 bg-slate-900 object-cover shadow-lg z-10"
          />
        </div>
      </Show>

      <div class="relative z-10 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-slate-950/75 to-transparent text-white">
        <div class="flex items-center gap-2">
          <span
            class={`w-2.5 h-2.5 rounded-full ${
              connState() === 'connected'
                ? 'bg-emerald-400'
                : isSessionActive()
                ? 'bg-amber-400 animate-pulse'
                : 'bg-slate-400'
            }`}
          />
          <span class="text-xs font-black tracking-wide truncate max-w-[180px] sm:max-w-none">
            {props.patientName} ({props.timeSlot})
          </span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-black uppercase tracking-wider bg-white/10 px-2.5 py-1 rounded-full flex items-center gap-1">
            <Icon icon={Users} size={11} /> {peers().length}
          </span>
          <button
            type="button"
            onClick={() => void handleCopyRoomId()}
            class="text-[10px] font-mono font-bold bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-full flex items-center gap-1 transition-colors"
            title="Salin kode ruang signaling"
          >
            <Icon icon={Copy} size={11} /> {props.roomId}
          </button>
        </div>
      </div>

      <Show when={isSessionActive()}>
        <div class="relative z-10 p-3 sm:p-4 flex items-center justify-center gap-3 bg-gradient-to-t from-slate-950/85 to-transparent">
          <button
            type="button"
            onClick={handleToggleMic}
            class={`p-3 sm:p-3.5 rounded-2xl text-white transition-all ${
              micMuted() ? 'bg-rose-600' : 'bg-white/15 hover:bg-white/25'
            }`}
            aria-label="Toggle mikrofon"
          >
            <Icon icon={micMuted() ? MicOff : Mic} size={19} />
          </button>
          <button
            type="button"
            onClick={handleToggleVideo}
            class={`p-3 sm:p-3.5 rounded-2xl text-white transition-all ${
              videoMuted() ? 'bg-rose-600' : 'bg-white/15 hover:bg-white/25'
            }`}
            aria-label="Toggle kamera"
          >
            <Icon icon={videoMuted() ? VideoOff : Video} size={19} />
          </button>
          <button
            type="button"
            onClick={() => void handleStop()}
            class="px-4 sm:px-5 py-3 sm:py-3.5 rounded-2xl bg-rose-600 text-white font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-rose-700"
          >
            <Icon icon={PhoneOff} size={17} /> Akhiri
          </button>
        </div>
      </Show>
    </div>
  );
}

export default TelemedicineVideoRoom;
