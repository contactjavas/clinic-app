import { For, Show, createSignal } from 'solid-js';
import { X } from 'lucide';
import type { Doctor } from '../../types';
import { showToast } from '../../services/toastService';
import Icon from '../common/Icon';

interface ReservationCreateModalProps {
  isOpen: boolean;
  doctors: Doctor[];
  onClose: () => void;
  onCreate: (payload: {
    patientName: string;
    patientPhone: string;
    doctorId: string;
    date: string;
    timeSlot: string;
    type: 'OFFLINE' | 'TELEMEDICINE';
  }) => Promise<void>;
}

export function ReservationCreateModal(props: ReservationCreateModalProps) {
  const [patientName, setPatientName] = createSignal('');
  const [patientPhone, setPatientPhone] = createSignal('');
  const [doctorId, setDoctorId] = createSignal('');
  const [date, setDate] = createSignal(new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = createSignal('09:00');
  const [type, setType] = createSignal<'OFFLINE' | 'TELEMEDICINE'>('OFFLINE');
  const [submitting, setSubmitting] = createSignal(false);

  const handleSubmit = async (e: SubmitEvent) => {
    e.preventDefault();
    if (!patientName().trim() || !patientPhone().trim()) {
      showToast('Nama pasien dan nomor WhatsApp wajib diisi.', 'error');
      return;
    }
    const chosenDoctor = doctorId() || props.doctors[0]?.id || 'D001';
    setSubmitting(true);
    try {
      await props.onCreate({
        patientName: patientName().trim(),
        patientPhone: patientPhone().trim(),
        doctorId: chosenDoctor,
        date: date(),
        timeSlot: timeSlot(),
        type: type(),
      });
      setPatientName('');
      setPatientPhone('');
      props.onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Show when={props.isOpen}>
      <div
        data-component="ReservationCreateModal"
        class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div class="bg-surface border border-main rounded-[2rem] w-full max-w-lg p-6 sm:p-8 shadow-glow space-y-5">
          <div class="flex items-center justify-between">
            <h2 class="text-xl font-black text-main">Buat Reservasi Baru</h2>
            <button
              type="button"
              onClick={() => props.onClose()}
              class="p-2 bg-input rounded-xl text-muted hover:text-main"
              aria-label="Tutup modal"
            >
              <Icon icon={X} size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} class="space-y-4">
            <div>
              <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1.5">Nama Pasien</label>
              <input
                type="text"
                required
                value={patientName()}
                onInput={(e) => setPatientName(e.currentTarget.value)}
                class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
              />
            </div>
            <div>
              <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1.5">No. WhatsApp</label>
              <input
                type="tel"
                required
                value={patientPhone()}
                onInput={(e) => setPatientPhone(e.currentTarget.value)}
                placeholder="0812xxxxxxxx"
                class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
              />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1.5">Dokter</label>
                <select
                  value={doctorId() || props.doctors[0]?.id || ''}
                  onChange={(e) => setDoctorId(e.currentTarget.value)}
                  class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
                >
                  <For each={props.doctors}>
                    {(doc) => <option value={doc.id}>{doc.name}</option>}
                  </For>
                </select>
              </div>
              <div>
                <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1.5">Layanan</label>
                <select
                  value={type()}
                  onChange={(e) => setType(e.currentTarget.value as 'OFFLINE' | 'TELEMEDICINE')}
                  class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
                >
                  <option value="OFFLINE">Tatap Muka (Klinik)</option>
                  <option value="TELEMEDICINE">Telemedicine (Video)</option>
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1.5">Tanggal</label>
                <input
                  type="date"
                  value={date()}
                  onInput={(e) => setDate(e.currentTarget.value)}
                  class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
                />
              </div>
              <div>
                <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1.5">Jam</label>
                <input
                  type="time"
                  value={timeSlot()}
                  onInput={(e) => setTimeSlot(e.currentTarget.value)}
                  class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
                />
              </div>
            </div>
            <div class="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => props.onClose()}
                class="px-5 py-3 bg-input border border-main rounded-2xl text-xs font-black uppercase tracking-widest text-muted"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting()}
                class="px-6 py-3 bg-emerald-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-glow disabled:opacity-60"
              >
                {submitting() ? 'Menyimpan...' : 'Simpan Reservasi'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Show>
  );
}

export default ReservationCreateModal;
