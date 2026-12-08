import { X, ShieldCheck, MapPin, Phone, Calendar, User, Printer, Share2 } from 'lucide';
import type { Patient } from '../../types';
import { copyTextToClipboard } from '../../services/exportService';
import { showToast } from '../../services/toastService';
import Icon from '../common/Icon';

interface DigitalCardModalProps {
  patient: Patient;
  onClose: () => void;
}

export function DigitalCardModal(props: DigitalCardModalProps) {
  const qrUrl = () =>
    `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`KLINIK-AISIYAH-${props.patient.nik}`)}`;

  const handlePrintCard = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleShareCard = async () => {
    if (typeof window === 'undefined') return;
    const portalUrl = `${window.location.origin}/portal/${encodeURIComponent(props.patient.id)}`;
    const shareText = `Kartu Kesehatan Digital Klinik Aisiyah Moyudan\nNama: ${props.patient.name}\nNIK: ${props.patient.nik}\nPortal: ${portalUrl}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Kartu Digital - ${props.patient.name}`,
          text: shareText,
          url: portalUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported in iframe — fallback to clipboard
      }
    }

    const copied = await copyTextToClipboard(shareText);
    if (copied) {
      showToast('Tautan dan info kartu digital disalin ke clipboard.', 'success');
    } else {
      showToast('Gagal menyalin tautan kartu digital.', 'error');
    }
  };

  return (
    <div
      data-component="DigitalCardModal"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in print:static print:bg-transparent print:p-0"
    >
      <div class="bg-surface w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-glow animate-slide-up relative border border-main print:shadow-none">
        <button
          type="button"
          onClick={() => props.onClose()}
          aria-label="Tutup kartu digital"
          class="absolute top-6 right-6 p-2 bg-input text-muted rounded-full hover:bg-surface-hover z-10 transition-colors print:hidden"
        >
          <Icon icon={X} size={20} />
        </button>

        <div class="bg-emerald-700 p-8 sm:p-10 pb-24 text-white card-texture relative">
          <div class="flex items-center gap-4 mb-8">
            <div class="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-emerald-700 text-2xl font-black shadow-lg">
              AM
            </div>
            <div>
              <h4 class="font-black text-lg leading-tight">Digital Health Card</h4>
              <p class="text-[10px] font-bold text-emerald-100 uppercase tracking-widest opacity-80">
                Klinik Aisiyah Moyudan
              </p>
            </div>
          </div>

          <div class="space-y-1">
            <h3 class="text-2xl font-black tracking-tight">{props.patient.name}</h3>
            <p class="text-xs font-bold text-emerald-100/60 tracking-widest uppercase">
              NIK: {props.patient.nik}
            </p>
          </div>

          <div class="absolute -bottom-16 left-6 right-6 sm:left-10 sm:right-10 bg-white rounded-[2rem] p-5 sm:p-6 shadow-xl flex items-center gap-5 border border-slate-100">
            <div class="bg-slate-50 p-2 rounded-2xl border border-slate-100 shrink-0">
              <img src={qrUrl()} alt="Patient QR Code" class="w-20 h-20 sm:w-24 sm:h-24" />
            </div>
            <div class="flex-1 space-y-1 overflow-hidden">
              <p class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">ID Pasien</p>
              <h5 class="text-lg sm:text-xl font-black text-emerald-700 tracking-tighter truncate">
                {props.patient.id}
              </h5>
              <div class="flex items-center gap-2 mt-1">
                <Icon icon={ShieldCheck} size={14} class="text-emerald-500" />
                <span class="text-[9px] font-black text-emerald-600 uppercase">Terverifikasi</span>
              </div>
            </div>
          </div>
        </div>

        <div class="p-8 sm:p-10 pt-24 space-y-8">
          <div class="grid grid-cols-2 gap-6">
            <div class="space-y-1">
              <p class="text-[9px] font-black text-muted uppercase tracking-widest flex items-center gap-1">
                <Icon icon={Calendar} size={10} /> Lahir
              </p>
              <p class="text-sm font-bold text-main">{props.patient.dob}</p>
            </div>
            <div class="space-y-1">
              <p class="text-[9px] font-black text-muted uppercase tracking-widest flex items-center gap-1">
                <Icon icon={User} size={10} /> Gender
              </p>
              <p class="text-sm font-bold text-main">
                {props.patient.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
              </p>
            </div>
            <div class="space-y-1">
              <p class="text-[9px] font-black text-muted uppercase tracking-widest flex items-center gap-1">
                <Icon icon={Phone} size={10} /> HP
              </p>
              <p class="text-sm font-bold text-main">{props.patient.phone}</p>
            </div>
            <div class="space-y-1">
              <p class="text-[9px] font-black text-muted uppercase tracking-widest flex items-center gap-1">
                <Icon icon={ShieldCheck} size={10} /> BPJS
              </p>
              <p class={`text-sm font-bold ${props.patient.bpjsNumber ? 'text-emerald-600' : 'text-muted'}`}>
                {props.patient.bpjsNumber ? 'Aktif' : 'Umum'}
              </p>
            </div>
            <div class="col-span-2 space-y-1">
              <p class="text-[9px] font-black text-muted uppercase tracking-widest flex items-center gap-1">
                <Icon icon={MapPin} size={10} /> Alamat
              </p>
              <p class="text-sm font-bold text-main leading-relaxed">{props.patient.address}</p>
            </div>
          </div>

          <div class="flex gap-4 pt-4 print:hidden">
            <button
              type="button"
              onClick={handlePrintCard}
              class="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-emerald-700 active:scale-[0.98] transition-all shadow-glow"
            >
              <Icon icon={Printer} size={16} /> Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={() => void handleShareCard()}
              aria-label="Salin atau bagikan kartu digital"
              class="px-5 py-4 bg-input text-main border border-main rounded-2xl flex items-center justify-center hover:bg-surface-hover transition-all"
            >
              <Icon icon={Share2} size={20} />
            </button>
          </div>
        </div>

        <div class="p-4 bg-input/30 text-center border-t border-main">
          <p class="text-[8px] font-black text-muted tracking-[0.3em] uppercase">
            KLINIK AISIYAH MOYUDAN &bull; SLEMAN
          </p>
        </div>
      </div>
    </div>
  );
}

export default DigitalCardModal;
