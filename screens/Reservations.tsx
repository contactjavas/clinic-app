import { For, createMemo, createSignal } from 'solid-js';
import { Calendar, CheckCircle2, Clock, MapPin, Plus, Search, Send, Video } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { formatAppointmentReminder, sendWhatsAppMessage } from '../services/whatsappService';
import { getTranslation, useLanguage } from '../services/i18nService';
import { showToast } from '../services/toastService';
import ReservationCreateModal from '../components/reservations/ReservationCreateModal';
import Icon from '../components/common/Icon';

export function Reservations() {
  const store = useClinicStore();
  const lang = useLanguage();
  const [search, setSearch] = createSignal('');
  const [typeFilter, setTypeFilter] = createSignal<'ALL' | 'OFFLINE' | 'TELEMEDICINE'>('ALL');
  const [isModalOpen, setIsModalOpen] = createSignal(false);
  const [sendingId, setSendingId] = createSignal<string | null>(null);

  const doctorNameMap = createMemo(() => {
    const map = new Map<string, string>();
    for (const d of store.doctors()) map.set(d.id, d.name);
    return map;
  });

  const filteredReservations = createMemo(() => {
    const q = search().trim().toLowerCase();
    return store.reservations().filter((r) => {
      const matchesType = typeFilter() === 'ALL' || r.type === typeFilter();
      const docName = (doctorNameMap().get(r.doctorId) || '').toLowerCase();
      const matchesQ =
        !q || r.patientName.toLowerCase().includes(q) || r.patientPhone.includes(q) || docName.includes(q);
      return matchesType && matchesQ;
    });
  });

  const handleCreate = async (payload: {
    patientName: string;
    patientPhone: string;
    doctorId: string;
    date: string;
    timeSlot: string;
    type: 'OFFLINE' | 'TELEMEDICINE';
  }) => {
    try {
      await store.createReservation(payload);
      await store.logAction('CREATE_RESERVATION', 'reservations', `Reservasi ${payload.patientName} (${payload.type})`);
      showToast('Reservasi berhasil disimpan ke database.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat reservasi.', 'error');
      throw err;
    }
  };

  const handleSendReminder = async (
    id: string,
    name: string,
    phone: string,
    resDate: string,
    slot: string,
    docId: string
  ) => {
    setSendingId(id);
    try {
      const docName = doctorNameMap().get(docId) || 'Dokter Klinik';
      const msg = formatAppointmentReminder(name, resDate, slot, docName);
      const res = await sendWhatsAppMessage(phone, msg, 'RESERVATION_REMINDER');
      showToast(
        res.mode === 'LIVE'
          ? `Pengingat WhatsApp terkirim ke ${name}.`
          : `Pengingat WA (${res.mode}) ke ${name} tercatat di audit server.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengirim pengingat WhatsApp.', 'error');
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div data-component="Reservations" class="space-y-6 animate-fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-main tracking-tight">
            {getTranslation(lang(), 'reservations_title')}
          </h1>
          <p class="text-sm text-muted font-medium mt-1">
            {getTranslation(lang(), 'reservations_subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          class="px-5 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all"
        >
          <Icon icon={Plus} size={16} /> Tambah Reservasi
        </button>
      </div>

      <div class="bg-surface border border-main rounded-[2rem] p-4 sm:p-5 shadow-soft flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div class="relative flex-1">
          <Icon icon={Search} size={18} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search()}
            onInput={(e) => setSearch(e.currentTarget.value)}
            placeholder="Cari nama pasien, telepon, atau dokter..."
            class="w-full pl-11 pr-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div class="flex bg-input p-1 rounded-2xl border border-main">
          <For each={['ALL', 'OFFLINE', 'TELEMEDICINE'] as const}>
            {(tab) => (
              <button
                type="button"
                onClick={() => setTypeFilter(tab)}
                class={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  typeFilter() === tab ? 'bg-surface text-emerald-600 shadow-soft border border-main' : 'text-muted'
                }`}
              >
                {tab === 'ALL' ? 'Semua' : tab === 'OFFLINE' ? 'Tatap Muka' : 'Telemedicine'}
              </button>
            )}
          </For>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <For
          each={filteredReservations()}
          fallback={
            <div class="col-span-full bg-surface border border-main rounded-[2rem] p-12 text-center text-muted font-bold">
              Tidak ada reservasi yang cocok dengan filter.
            </div>
          }
        >
          {(res) => (
            <div class="bg-surface border border-main rounded-[2rem] p-6 shadow-soft flex flex-col justify-between gap-5">
              <div class="space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h3 class="text-lg font-black text-main">{res.patientName}</h3>
                    <p class="text-xs font-bold text-muted">{res.patientPhone}</p>
                  </div>
                  <span
                    class={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1 ${
                      res.type === 'TELEMEDICINE'
                        ? 'bg-sky-500/10 text-sky-600'
                        : 'bg-emerald-500/10 text-emerald-600'
                    }`}
                  >
                    <Icon icon={res.type === 'TELEMEDICINE' ? Video : MapPin} size={12} />
                    {res.type === 'TELEMEDICINE' ? 'Online' : 'Klinik'}
                  </span>
                </div>

                <div class="bg-input border border-main rounded-2xl p-4 space-y-2 text-xs font-bold text-main">
                  <div class="flex items-center gap-2">
                    <Icon icon={Calendar} size={14} class="text-emerald-600" />
                    <span>{res.date}</span>
                    <span class="text-muted">&bull;</span>
                    <Icon icon={Clock} size={14} class="text-emerald-600" />
                    <span>{res.timeSlot} WIB</span>
                  </div>
                  <p class="text-muted">
                    Dokter: <span class="text-main">{doctorNameMap().get(res.doctorId) || 'Dokter Umum'}</span>
                  </p>
                </div>
              </div>

              <div class="flex items-center justify-between gap-3 pt-2 border-t border-main">
                <span class="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-600 uppercase tracking-wider">
                  <Icon icon={CheckCircle2} size={14} /> {res.status}
                </span>
                <button
                  type="button"
                  disabled={sendingId() === res.id}
                  onClick={() =>
                    void handleSendReminder(res.id, res.patientName, res.patientPhone, res.date, res.timeSlot, res.doctorId)
                  }
                  class="px-4 py-2 bg-input border border-main rounded-xl text-[11px] font-black text-main hover:border-emerald-500 flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Icon icon={Send} size={13} />
                  {sendingId() === res.id ? 'Mengirim...' : 'Kirim WA'}
                </button>
              </div>
            </div>
          )}
        </For>
      </div>

      <ReservationCreateModal
        isOpen={isModalOpen()}
        doctors={store.doctors()}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  );
}

export default Reservations;
