import { Show, createSignal, onCleanup } from 'solid-js';
import { Fingerprint, Scan, X, Loader2, CheckCircle2, AlertCircle, Camera } from 'lucide';
import { verifyBiometricBpjsFn } from '../../server/bpjsFunctions';
import type { BpjsParticipantResult } from '../../server/bpjsAdapter';
import Icon from '../common/Icon';

export type BiometricPatientData = BpjsParticipantResult;

interface BiometricAuthProps {
  isOpen: boolean;
  initialIdentifier?: string;
  onClose: () => void;
  onVerified: (patientData: BiometricPatientData) => void;
}

export function BiometricAuth(props: BiometricAuthProps) {
  const [method, setMethod] = createSignal<'FINGERPRINT' | 'FACEID' | null>(null);
  const [status, setStatus] = createSignal<'IDLE' | 'SCANNING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [errorText, setErrorText] = createSignal('');
  const [identifierInput, setIdentifierInput] = createSignal('');
  let videoEl: HTMLVideoElement | undefined;
  let stream: MediaStream | null = null;

  const stopCamera = () => {
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
    if (videoEl) videoEl.srcObject = null;
  };

  onCleanup(stopCamera);

  const runServerVerification = async (selectedMethod: 'FINGERPRINT' | 'FACEID') => {
    try {
      const targetId = identifierInput().trim() || props.initialIdentifier?.trim() || '';
      const verified = await verifyBiometricBpjsFn({
        method: selectedMethod,
        identifier: targetId || undefined,
      });
      setStatus('SUCCESS');
      stopCamera();
      props.onVerified(verified);
      setMethod(null);
      setStatus('IDLE');
      props.onClose();
    } catch (err) {
      stopCamera();
      setErrorText(err instanceof Error ? err.message : 'Verifikasi server BPJS gagal.');
      setStatus('ERROR');
    }
  };

  const startFaceID = async () => {
    setErrorText('');
    setMethod('FACEID');
    setStatus('SCANNING');
    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Kamera perangkat tidak tersedia.');
      }
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
      });
      stream = mediaStream;
      queueMicrotask(() => {
        if (videoEl) {
          videoEl.srcObject = mediaStream;
          void videoEl.play().catch(() => {});
        }
      });
      await runServerVerification('FACEID');
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Akses kamera ditolak. Gunakan pencarian NIK manual.'
      );
      setStatus('ERROR');
    }
  };

  const startFingerprint = async () => {
    setErrorText('');
    setMethod('FINGERPRINT');
    setStatus('SCANNING');
    try {
      if (typeof window !== 'undefined' && window.PublicKeyCredential) {
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(
          () => false
        );
      }
      await runServerVerification('FINGERPRINT');
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Gagal membaca sensor biometrik.');
      setStatus('ERROR');
    }
  };

  const handleClose = () => {
    stopCamera();
    setMethod(null);
    setStatus('IDLE');
    setErrorText('');
    props.onClose();
  };

  return (
    <Show when={props.isOpen}>
      <div
        data-component="BiometricAuth"
        class="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xl animate-fade-in"
      >
        <div class="bg-surface w-full max-w-md rounded-[2.5rem] border border-main shadow-glow overflow-hidden relative">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup modal biometrik"
            class="absolute top-5 right-5 p-2.5 bg-input text-muted rounded-full hover:bg-surface-hover z-20"
          >
            <Icon icon={X} size={20} />
          </button>

          <div class="p-6 sm:p-8 space-y-5">
            <div class="text-center space-y-1.5">
              <h3 class="text-xl sm:text-2xl font-black text-main tracking-tight">Otentikasi Biometrik</h3>
              <p class="text-xs sm:text-sm font-medium text-muted">
                Verifikasi kepesertaan BPJS melalui adapter server V-Claim.
              </p>
            </div>

            <div class="space-y-1.5">
              <label class="text-[10px] font-black uppercase tracking-widest text-muted">
                NIK / No. Kartu BPJS (Opsional)
              </label>
              <input
                type="text"
                value={identifierInput() || props.initialIdentifier || ''}
                onInput={(e) => setIdentifierInput(e.currentTarget.value.replace(/\D/g, '').slice(0, 16))}
                placeholder="Kosongkan untuk peserta default sandbox..."
                class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-mono font-bold text-main focus:outline-none focus:border-emerald-500"
              />
            </div>

            <Show
              when={method()}
              fallback={
                <div class="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => void startFingerprint()}
                    class="flex flex-col items-center gap-3 p-6 rounded-[2rem] bg-input border-2 border-transparent hover:border-emerald-500 hover:bg-emerald-500/5 transition-all group"
                  >
                    <div class="w-14 h-14 rounded-2xl bg-surface border border-main flex items-center justify-center text-emerald-600 shadow-soft group-hover:scale-110 transition-transform">
                      <Icon icon={Fingerprint} size={30} />
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-widest text-main">Fingerprint</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void startFaceID()}
                    class="flex flex-col items-center gap-3 p-6 rounded-[2rem] bg-input border-2 border-transparent hover:border-blue-500 hover:bg-blue-500/5 transition-all group"
                  >
                    <div class="w-14 h-14 rounded-2xl bg-surface border border-main flex items-center justify-center text-blue-600 shadow-soft group-hover:scale-110 transition-transform">
                      <Icon icon={Scan} size={30} />
                    </div>
                    <span class="text-[10px] font-black uppercase tracking-widest text-main">Face ID</span>
                  </button>
                </div>
              }
            >
              <div class="flex flex-col items-center gap-5 py-3">
                <Show when={method() === 'FINGERPRINT'}>
                  <div
                    class={`w-36 h-36 rounded-full border-4 flex items-center justify-center transition-all ${
                      status() === 'SCANNING'
                        ? 'border-emerald-500/30 animate-pulse'
                        : status() === 'SUCCESS'
                        ? 'border-emerald-500'
                        : 'border-rose-500'
                    }`}
                  >
                    <Icon
                      icon={Fingerprint}
                      size={72}
                      class={
                        status() === 'SCANNING'
                          ? 'text-emerald-500/50'
                          : status() === 'SUCCESS'
                          ? 'text-emerald-500'
                          : 'text-rose-500'
                      }
                    />
                  </div>
                </Show>

                <Show when={method() === 'FACEID'}>
                  <div class="relative w-52 h-52 rounded-full overflow-hidden border-4 border-main bg-black">
                    <video
                      ref={(el) => {
                        videoEl = el;
                        if (stream) el.srcObject = stream;
                      }}
                      autoplay
                      playsinline
                      muted
                      class="w-full h-full object-cover scale-x-[-1]"
                    />
                  </div>
                </Show>

                <div class="text-center space-y-1.5">
                  <div class="flex items-center justify-center gap-2">
                    <Show when={status() === 'SCANNING'}>
                      <Icon icon={Loader2} size={18} class="animate-spin text-muted" />
                    </Show>
                    <Show when={status() === 'SUCCESS'}>
                      <Icon icon={CheckCircle2} size={18} class="text-emerald-500" />
                    </Show>
                    <Show when={status() === 'ERROR'}>
                      <Icon icon={AlertCircle} size={18} class="text-rose-500" />
                    </Show>
                    <p class="text-sm font-black text-main uppercase tracking-widest">
                      {status() === 'SCANNING'
                        ? 'Memverifikasi via Server...'
                        : status() === 'SUCCESS'
                        ? 'Verifikasi Berhasil'
                        : 'Gagal Memverifikasi'}
                    </p>
                  </div>
                  <Show when={errorText()}>
                    <p class="text-xs font-semibold text-rose-500">{errorText()}</p>
                  </Show>
                </div>

                <Show when={status() === 'ERROR'}>
                  <button
                    type="button"
                    onClick={() => {
                      setMethod(null);
                      setStatus('IDLE');
                      setErrorText('');
                    }}
                    class="px-6 py-2.5 bg-input rounded-xl text-xs font-black uppercase tracking-widest text-main"
                  >
                    Coba Lagi
                  </button>
                </Show>
              </div>
            </Show>

            <div class="bg-input/50 p-4 rounded-2xl border border-main flex items-center gap-3">
              <Icon icon={Camera} size={20} class="text-muted shrink-0" />
              <p class="text-[11px] font-medium text-muted leading-relaxed">
                Otentikasi mengirim verifikasi ke server BPJS V-Claim (otomatis fallback ke mode Sandbox jika kredensial BPJS belum diatur).
              </p>
            </div>
          </div>
        </div>
      </div>
    </Show>
  );
}

export default BiometricAuth;
