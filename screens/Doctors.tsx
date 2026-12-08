import { For, Show, createMemo, createSignal } from 'solid-js';
import { Search, Plus, UserCog, CheckCircle2, XCircle, Stethoscope, Mail, Phone } from 'lucide';
import { useNavigate } from '../services/router';
import { useClinicStore } from '../services/clinicStore';
import { useCurrentRole } from '../services/authService';
import { showToast } from '../services/toastService';
import { COLORS } from '../constants';
import Icon from '../components/common/Icon';

export function Doctors() {
  const navigate = useNavigate();
  const store = useClinicStore();
  const role = useCurrentRole();
  const [searchTerm, setSearchTerm] = createSignal('');

  const isAdmin = createMemo(() => role() === 'ADMIN');

  const visitCountByDoctor = createMemo(() => {
    const counts = new Map<string, number>();
    for (const v of store.visits()) {
      counts.set(v.doctorId, (counts.get(v.doctorId) ?? 0) + 1);
    }
    return counts;
  });

  const filteredDoctors = createMemo(() => {
    const q = searchTerm().trim().toLowerCase();
    return store.doctors().filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        (d.email ?? '').toLowerCase().includes(q)
    );
  });

  const handleToggleAvailability = async (id: string, current: boolean, name: string) => {
    if (!isAdmin()) return;
    try {
      await store.toggleDoctorAvailability(id, !current);
      showToast(`Status kehadiran ${name} diperbarui.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status dokter.', 'error');
    }
  };

  return (
    <div data-component="Doctors" class="max-w-[1400px] mx-auto space-y-6 md:space-y-8 pb-10">
      <header class="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="text-center md:text-left">
          <h1 class="text-3xl font-extrabold text-main tracking-tight">Tenaga Medis</h1>
          <p class="text-muted font-medium mt-1">Kelola profil, kontak, dan jadwal kehadiran dokter.</p>
        </div>
        <Show when={isAdmin()}>
          <button
            type="button"
            onClick={() => navigate('/doctors/add')}
            class="flex items-center justify-center gap-2 px-8 py-4 rounded-3xl text-white font-black text-sm shadow-glow transition-all hover:bg-emerald-700 active:scale-95"
            style={{ 'background-color': COLORS.primary }}
          >
            <Icon icon={Plus} size={20} /> Tambah Dokter
          </button>
        </Show>
      </header>

      <div class="bg-surface p-4 rounded-3xl border border-main shadow-soft flex flex-col md:flex-row gap-4 items-center transition-colors">
        <div class="relative flex-1 w-full">
          <Icon icon={Search} size={20} class="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Cari nama dokter, spesialisasi, atau email..."
            class="w-full pl-14 pr-6 py-4 rounded-2xl border-none bg-input focus:ring-4 focus:ring-emerald-500/10 transition-all font-semibold text-main placeholder:text-muted"
            value={searchTerm()}
            onInput={(e) => setSearchTerm(e.currentTarget.value)}
          />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
        <For each={filteredDoctors()}>
          {(doctor) => (
            <div class="bg-surface p-7 sm:p-8 rounded-[3rem] border border-main shadow-soft hover:shadow-glow transition-all duration-300 group relative">
              <div class="flex flex-col items-center text-center">
                <div class="relative mb-6">
                  <div class="w-24 h-24 rounded-[2rem] bg-input border border-main flex items-center justify-center text-muted group-hover:scale-105 transition-transform duration-500">
                    <Icon icon={UserCog} size={48} />
                  </div>
                  <Show
                    when={isAdmin()}
                    fallback={
                      <span
                        title={doctor.isAvailable ? 'Sedang Praktik' : 'Cuti / Off'}
                        class={`absolute -bottom-1 -right-1 w-8 h-8 rounded-2xl border-4 border-surface flex items-center justify-center ${
                          doctor.isAvailable ? 'bg-emerald-500 text-white' : 'bg-slate-400 text-white'
                        }`}
                      >
                        <Icon icon={doctor.isAvailable ? CheckCircle2 : XCircle} size={16} />
                      </span>
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(doctor.id, doctor.isAvailable, doctor.name)}
                      title="Ubah status kehadiran"
                      aria-label={`Ubah status kehadiran ${doctor.name}`}
                      class={`absolute -bottom-1 -right-1 w-8 h-8 rounded-2xl border-4 border-surface flex items-center justify-center transition-transform active:scale-95 ${
                        doctor.isAvailable ? 'bg-emerald-500 text-white' : 'bg-slate-400 text-white'
                      }`}
                    >
                      <Icon icon={doctor.isAvailable ? CheckCircle2 : XCircle} size={16} />
                    </button>
                  </Show>
                </div>

                <div class="space-y-1">
                  <h3 class="text-xl font-black text-main tracking-tight">{doctor.name}</h3>
                  <div class="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-500/20">
                    {doctor.specialization}
                  </div>
                  <p class="text-muted text-[10px] font-bold uppercase tracking-[0.2em] mt-3">
                    SIP: {doctor.sip}
                  </p>
                  <Show when={doctor.email || doctor.phone}>
                    <div class="pt-2 space-y-0.5 text-xs font-semibold text-muted">
                      <Show when={doctor.email}>
                        <p class="truncate max-w-[240px]">{doctor.email}</p>
                      </Show>
                      <Show when={doctor.phone}>
                        <p>{doctor.phone}</p>
                      </Show>
                    </div>
                  </Show>
                </div>

                <div class="w-full grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-main">
                  <div class="text-center">
                    <p class="text-[10px] font-black text-muted uppercase tracking-widest mb-1">Kunjungan</p>
                    <div class="flex items-center justify-center gap-1.5 text-emerald-600">
                      <Icon icon={Stethoscope} size={14} />
                      <span class="text-sm font-black text-main tabular-nums">
                        {visitCountByDoctor().get(doctor.id) ?? 0}
                      </span>
                    </div>
                  </div>
                  <div class="text-center">
                    <p class="text-[10px] font-black text-muted uppercase tracking-widest mb-1">Status</p>
                    <p class={`text-xs font-black ${doctor.isAvailable ? 'text-emerald-600' : 'text-muted'}`}>
                      {doctor.isAvailable ? 'Praktik' : 'Cuti / Off'}
                    </p>
                  </div>
                </div>

                <div class="w-full flex gap-2.5 mt-6">
                  <button
                    type="button"
                    onClick={() => navigate('/scheduler')}
                    class="flex-1 py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-soft transition-all active:scale-95 hover:bg-emerald-700"
                  >
                    Jadwal
                  </button>
                  <Show when={doctor.email}>
                    <a
                      href={`mailto:${encodeURIComponent(doctor.email!)}`}
                      aria-label={`Kirim email ke ${doctor.name}`}
                      class="px-4 py-3.5 bg-input text-muted hover:text-emerald-600 rounded-2xl hover:bg-surface-hover transition-all active:scale-95 border border-main flex items-center justify-center"
                    >
                      <Icon icon={Mail} size={18} />
                    </a>
                  </Show>
                  <Show when={doctor.phone}>
                    <a
                      href={`tel:${doctor.phone!.replace(/[^\d+]/g, '')}`}
                      aria-label={`Hubungi telepon ${doctor.name}`}
                      class="px-4 py-3.5 bg-input text-muted hover:text-emerald-600 rounded-2xl hover:bg-surface-hover transition-all active:scale-95 border border-main flex items-center justify-center"
                    >
                      <Icon icon={Phone} size={18} />
                    </a>
                  </Show>
                </div>
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export default Doctors;
