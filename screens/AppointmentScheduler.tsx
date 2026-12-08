import { For, Show, createMemo, createSignal } from 'solid-js';
import { Calendar, CheckCircle2, Clock, MapPin, Plus, User, Video, X } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';

const TIME_SLOTS = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];

export function AppointmentScheduler() {
  const store = useClinicStore();
  const [selectedDate, setSelectedDate] = createSignal(new Date().toISOString().split('T')[0]);
  const [selectedDoctorId, setSelectedDoctorId] = createSignal<string>('ALL');
  const [bookingSlot, setBookingSlot] = createSignal<{ doctorId: string; doctorName: string; slot: string } | null>(
    null
  );
  const [patientName, setPatientName] = createSignal('');
  const [patientPhone, setPatientPhone] = createSignal('');
  const [visitType, setVisitType] = createSignal<'OFFLINE' | 'TELEMEDICINE'>('OFFLINE');
  const [saving, setSaving] = createSignal(false);

  const visibleDoctors = createMemo(() => {
    const id = selectedDoctorId();
    return id === 'ALL' ? store.doctors() : store.doctors().filter((d) => d.id === id);
  });

  const findBooking = (doctorId: string, slot: string) =>
    store.reservations().find(
      (r) => r.doctorId === doctorId && r.timeSlot.startsWith(slot.slice(0, 2)) && r.date === selectedDate()
    );

  const handleBookSlot = async (e: SubmitEvent) => {
    e.preventDefault();
    const target = bookingSlot();
    if (!target || !patientName().trim() || !patientPhone().trim()) return;
    setSaving(true);
    try {
      await store.createReservation({
        patientName: patientName().trim(),
        patientPhone: patientPhone().trim(),
        doctorId: target.doctorId,
        date: selectedDate(),
        timeSlot: target.slot,
        type: visitType(),
      });
      await store.logAction(
        'SCHEDULE_SLOT',
        'reservations',
        `Jadwal ${patientName().trim()} dengan ${target.doctorName} (${selectedDate()} ${target.slot})`
      );
      showToast(`Jadwal ${target.slot} berhasil dibooking untuk ${patientName().trim()}.`, 'success');
      setPatientName('');
      setPatientPhone('');
      setBookingSlot(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan jadwal.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-component="AppointmentScheduler" class="space-y-6 animate-fade-in">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-main tracking-tight">Penjadwalan Dokter</h1>
          <p class="text-sm text-muted font-medium mt-1">Pilih slot waktu kosong untuk menjadwalkan konsultasi pasien.</p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 bg-surface border border-main rounded-2xl px-4 py-2.5 shadow-soft">
            <Icon icon={Calendar} size={16} class="text-emerald-600" />
            <input
              type="date"
              value={selectedDate()}
              onInput={(e) => setSelectedDate(e.currentTarget.value)}
              class="bg-transparent text-xs font-black text-main focus:outline-none"
            />
          </div>

          <select
            value={selectedDoctorId()}
            onChange={(e) => setSelectedDoctorId(e.currentTarget.value)}
            class="bg-surface border border-main rounded-2xl px-4 py-2.5 text-xs font-black text-main shadow-soft focus:outline-none"
          >
            <option value="ALL">Semua Dokter</option>
            <For each={store.doctors()}>
              {(doc) => <option value={doc.id}>{doc.name}</option>}
            </For>
          </select>
        </div>
      </div>

      <div class="space-y-5">
        <For each={visibleDoctors()}>
          {(doc) => (
            <div class="bg-surface border border-main rounded-[2rem] p-5 sm:p-6 shadow-soft space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <div class="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-black">
                    <Icon icon={User} size={22} />
                  </div>
                  <div>
                    <h2 class="text-base sm:text-lg font-black text-main">{doc.name}</h2>
                    <p class="text-xs font-bold text-muted">{doc.specialization} &bull; SIP {doc.sip}</p>
                  </div>
                </div>
                <span
                  class={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                    doc.isAvailable ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'
                  }`}
                >
                  {doc.isAvailable ? 'Praktik Tersedia' : 'Sedang Cuti'}
                </span>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                <For each={TIME_SLOTS}>
                  {(slot) => {
                    const booked = () => findBooking(doc.id, slot);
                    return (
                      <Show
                        when={booked()}
                        fallback={
                          <button
                            type="button"
                            disabled={!doc.isAvailable}
                            onClick={() => setBookingSlot({ doctorId: doc.id, doctorName: doc.name, slot })}
                            class="p-3 rounded-2xl bg-input border border-main hover:border-emerald-500 text-left transition-all disabled:opacity-45 group"
                          >
                            <div class="flex items-center justify-between text-xs font-black text-main">
                              <span>{slot}</span>
                              <Icon icon={Plus} size={14} class="text-emerald-600 opacity-70 group-hover:opacity-100" />
                            </div>
                            <p class="text-[10px] font-bold text-emerald-600 mt-1">Tersedia</p>
                          </button>
                        }
                      >
                        {(res) => (
                          <div class="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-left">
                            <div class="flex items-center justify-between text-xs font-black text-emerald-700">
                              <span>{slot}</span>
                              <Icon icon={res().type === 'TELEMEDICINE' ? Video : MapPin} size={13} />
                            </div>
                            <p class="text-[11px] font-black text-main truncate mt-1">{res().patientName}</p>
                            <p class="text-[9px] font-bold text-muted uppercase">{res().status}</p>
                          </div>
                        )}
                      </Show>
                    );
                  }}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>

      <Show when={bookingSlot()}>
        {(target) => (
          <div class="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div class="bg-surface border border-main rounded-[2rem] w-full max-w-md p-6 sm:p-7 shadow-glow space-y-5">
              <div class="flex items-center justify-between">
                <div>
                  <h3 class="text-lg font-black text-main">Konfirmasi Slot Jadwal</h3>
                  <p class="text-xs font-bold text-muted flex items-center gap-1.5 mt-0.5">
                    <Icon icon={Clock} size={13} /> {target().doctorName} &bull; {selectedDate()} ({target().slot})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBookingSlot(null)}
                  class="p-2 bg-input rounded-xl text-muted hover:text-main"
                  aria-label="Tutup dialog"
                >
                  <Icon icon={X} size={18} />
                </button>
              </div>

              <form onSubmit={handleBookSlot} class="space-y-4">
                <div>
                  <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Nama Pasien</label>
                  <input
                    type="text"
                    required
                    value={patientName()}
                    onInput={(e) => setPatientName(e.currentTarget.value)}
                    class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
                  />
                </div>
                <div>
                  <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Nomor HP / WA</label>
                  <input
                    type="tel"
                    required
                    value={patientPhone()}
                    onInput={(e) => setPatientPhone(e.currentTarget.value)}
                    class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
                  />
                </div>
                <div>
                  <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Tipe Kunjungan</label>
                  <select
                    value={visitType()}
                    onChange={(e) => setVisitType(e.currentTarget.value as 'OFFLINE' | 'TELEMEDICINE')}
                    class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
                  >
                    <option value="OFFLINE">Tatap Muka di Klinik</option>
                    <option value="TELEMEDICINE">Konsultasi Telemedicine</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={saving()}
                  class="w-full py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Icon icon={CheckCircle2} size={16} />
                  {saving() ? 'Menyimpan...' : 'Booking Slot Ini'}
                </button>
              </form>
            </div>
          </div>
        )}
      </Show>
    </div>
  );
}

export default AppointmentScheduler;
