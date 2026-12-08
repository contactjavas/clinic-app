import { Show, createSignal, onCleanup } from 'solid-js';
import { Camera, Check, ImagePlus, Keyboard, Loader2, ScanBarcode, X } from 'lucide';
import { showToast } from '../../services/toastService';
import Icon from '../common/Icon';

interface BarcodeDetectorResult {
  rawValue?: string;
}

interface BarcodeDetectorInstance {
  detect: (source: HTMLVideoElement | ImageBitmap) => Promise<BarcodeDetectorResult[]>;
}

type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => BarcodeDetectorInstance;

interface BarcodeScannerProps {
  value: string;
  onChange: (barcode: string) => void;
}

const SUPPORTED_FORMATS = ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code'];

function getBarcodeDetectorCtor(): BarcodeDetectorCtor | null {
  if (typeof window === 'undefined') return null;
  const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  return typeof ctor === 'function' ? ctor : null;
}

export function BarcodeScanner(props: BarcodeScannerProps) {
  const [isScanning, setIsScanning] = createSignal(false);
  const [isDecoding, setIsDecoding] = createSignal(false);
  const [statusMessage, setStatusMessage] = createSignal('');

  let videoEl: HTMLVideoElement | undefined;
  let imageInputEl: HTMLInputElement | undefined;
  let activeStream: MediaStream | null = null;
  let scanTimer: ReturnType<typeof setInterval> | null = null;
  let detector: BarcodeDetectorInstance | null = null;

  const isNativeSupported = () => Boolean(getBarcodeDetectorCtor());

  const stopScanner = () => {
    if (scanTimer) {
      clearInterval(scanTimer);
      scanTimer = null;
    }
    if (activeStream) {
      for (const track of activeStream.getTracks()) track.stop();
      activeStream = null;
    }
    if (videoEl) videoEl.srcObject = null;
    setIsScanning(false);
    setIsDecoding(false);
  };

  onCleanup(stopScanner);

  const ensureDetector = (): BarcodeDetectorInstance | null => {
    if (detector) return detector;
    const Ctor = getBarcodeDetectorCtor();
    if (!Ctor) return null;
    try {
      detector = new Ctor({ formats: SUPPORTED_FORMATS });
      return detector;
    } catch {
      detector = new Ctor();
      return detector;
    }
  };

  const scanCurrentFrame = async (notifyIfEmpty = false) => {
    const det = ensureDetector();
    if (!det || !videoEl || videoEl.readyState < 2) return;
    if (isDecoding()) return;
    setIsDecoding(true);
    try {
      const results = await det.detect(videoEl);
      const code = results.find((r) => r.rawValue)?.rawValue?.trim();
      if (code) {
        props.onChange(code);
        setStatusMessage(`Barcode terdeteksi: ${code}`);
        showToast(`Barcode terdeteksi: ${code}`, 'success');
        stopScanner();
      } else if (notifyIfEmpty) {
        setStatusMessage('Barcode belum terbaca. Arahkan lebih dekat dan stabil.');
      }
    } catch {
      if (notifyIfEmpty) {
        setStatusMessage('Gagal memindai frame kamera. Gunakan input manual jika perlu.');
      }
    } finally {
      setIsDecoding(false);
    }
  };

  const startScanner = async () => {
    const det = ensureDetector();
    if (!det) {
      setStatusMessage(
        'Browser ini belum mendukung BarcodeDetector API. Silakan ketik atau gunakan scanner USB pada kolom manual di bawah.'
      );
      showToast('Gunakan kolom input barcode manual (BarcodeDetector tidak didukung).', 'info');
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      showToast('Akses kamera tidak tersedia pada perangkat ini.', 'error');
      return;
    }

    setStatusMessage('Arahkan kamera ke barcode kemasan obat...');
    setIsScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      activeStream = stream;
      queueMicrotask(() => {
        if (videoEl) {
          videoEl.srcObject = stream;
          void videoEl.play().catch(() => {});
        }
      });
      scanTimer = setInterval(() => {
        void scanCurrentFrame(false);
      }, 450);
    } catch {
      stopScanner();
      showToast('Izin kamera ditolak. Anda tetap dapat mengisi kode barcode secara manual.', 'error');
    }
  };

  const handleImageUpload = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    const det = ensureDetector();
    if (!det) {
      showToast('BarcodeDetector tidak tersedia di browser ini. Silakan input manual.', 'warning');
      return;
    }
    setIsDecoding(true);
    try {
      const bitmap = await createImageBitmap(file);
      const results = await det.detect(bitmap);
      bitmap.close();
      const code = results.find((r) => r.rawValue)?.rawValue?.trim();
      if (code) {
        props.onChange(code);
        showToast(`Barcode terbaca dari foto: ${code}`, 'success');
      } else {
        showToast('Tidak ditemukan barcode pada gambar tersebut.', 'warning');
      }
    } catch {
      showToast('Gagal memproses foto barcode.', 'error');
    } finally {
      setIsDecoding(false);
    }
  };

  return (
    <div data-component="BarcodeScanner" class="w-full space-y-4">
      <input
        ref={imageInputEl}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        class="hidden"
      />

      <Show
        when={isScanning()}
        fallback={
          <div class="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void startScanner()}
              class="flex items-center gap-2 px-5 py-3 rounded-2xl bg-input border border-main text-main font-bold text-xs sm:text-sm hover:border-emerald-500 transition-all"
            >
              <Icon icon={ScanBarcode} size={18} class="text-emerald-500" />
              {isNativeSupported() ? 'Pindai Kamera Barcode' : 'Cek Kamera Barcode'}
            </button>
            <Show when={isNativeSupported()}>
              <button
                type="button"
                disabled={isDecoding()}
                onClick={() => imageInputEl?.click()}
                class="flex items-center gap-2 px-4 py-3 rounded-2xl bg-input border border-main text-muted hover:text-main hover:border-emerald-500 font-bold text-xs sm:text-sm transition-all disabled:opacity-50"
              >
                <Icon icon={isDecoding() ? Loader2 : ImagePlus} size={17} class={isDecoding() ? 'animate-spin' : ''} />
                Dari Foto
              </button>
            </Show>
          </div>
        }
      >
        <div class="w-full max-w-sm mx-auto aspect-video rounded-3xl bg-black overflow-hidden relative border-4 border-emerald-500">
          <video
            ref={(el) => {
              videoEl = el;
              if (activeStream) el.srcObject = activeStream;
            }}
            autoplay
            playsinline
            muted
            class="w-full h-full object-cover"
          />
          <div class="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div class="w-52 h-0.5 bg-emerald-400 shadow-[0_0_15px_rgba(16,185,129,1)] animate-pulse" />
          </div>
          <button
            type="button"
            onClick={() => void scanCurrentFrame(true)}
            disabled={isDecoding()}
            class="absolute bottom-3 left-1/2 -translate-x-1/2 px-5 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-1.5"
          >
            <Icon icon={isDecoding() ? Loader2 : Camera} size={14} class={isDecoding() ? 'animate-spin' : ''} />
            Pindai Frame
          </button>
          <button
            type="button"
            onClick={stopScanner}
            aria-label="Tutup pemindai barcode"
            class="absolute top-3 right-3 p-2 bg-black/50 text-white rounded-full hover:bg-black/70"
          >
            <Icon icon={X} size={18} />
          </button>
        </div>
      </Show>

      <div class="max-w-md mx-auto space-y-1.5">
        <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2 flex items-center gap-1.5">
          <Icon icon={Keyboard} size={12} class="text-emerald-600" /> Kode Barcode (EAN-13 / QR / Manual / Scanner USB)
        </label>
        <div class="relative">
          <input
            type="text"
            value={props.value}
            onInput={(e) => props.onChange(e.currentTarget.value.replace(/[^a-zA-Z0-9-]/g, ''))}
            placeholder="Contoh: 8991002100011"
            class="w-full px-5 py-3.5 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface transition-all font-mono font-bold text-sm text-main"
          />
          <Show when={props.value}>
            <span class="absolute right-3.5 top-1/2 -translate-y-1/2 text-emerald-600">
              <Icon icon={Check} size={17} />
            </span>
          </Show>
        </div>
        <Show when={statusMessage()}>
          <p class="text-[11px] font-semibold text-muted px-2">{statusMessage()}</p>
        </Show>
      </div>
    </div>
  );
}

export default BarcodeScanner;
