import { For, createMemo } from 'solid-js';
import { Calendar, ChevronRight, ShieldCheck } from 'lucide';
import { Link } from '../../services/router';
import { useClinicStore } from '../../services/clinicStore';
import Icon from '../common/Icon';

export function DashboardUtilities() {
  const store = useClinicStore();

  const upcomingReservations = createMemo(() => {
    const doctorMap = new Map(store.doctors().map((d) => [d.id, d.name]));
    return [...store.reservations()]
      .sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`))
      .slice(0, 2)
      .map((r) => ({
        ...r,
        doctorName: doctorMap.get(r.doctorId) ?? 'Dokter Klinik',
      }));
  });

  return (
    <div
      data-component="DashboardUtilities"
      class="flex flex-col gap-3 sm:gap-4 h-full justify-between"
    >
      <Link
        to="/bpjs"
        class="group bg-gradient-to-br from-emerald-600 to-teal-700 p-4 sm:p-5 rounded-2xl md:rounded-3xl text-white shadow-glow flex items-center justify-between gap-3 active:scale-[0.99] transition-all min-h-[72px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Icon icon={ShieldCheck} size={20} />
          </div>
          <div class="min-w-0">
            <h4 class="text-sm sm:text-base font-extrabold leading-tight truncate">
              BPJS Bridging &amp; Klaim
            </h4>
            <p class="text-xs text-emerald-50/85 mt-0.5 truncate sm:whitespace-normal">
              Kelola kepesertaan JKN-KIS &amp; verifikasi kunjungan
            </p>
          </div>
        </div>
        <span class="w-9 h-9 rounded-xl bg-white/15 group-hover:bg-white/25 flex items-center justify-center shrink-0 transition-colors">
          <Icon icon={ChevronRight} size={18} />
        </span>
      </Link>

      <div class="bg-surface p-4 sm:p-5 rounded-2xl md:rounded-3xl border border-main shadow-soft flex-1 flex flex-col justify-between gap-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-600 flex items-center justify-center shrink-0">
              <Icon icon={Calendar} size={16} />
            </div>
            <h4 class="text-sm sm:text-base font-extrabold text-main truncate">Agenda Reservasi</h4>
          </div>
          <Link
            to="/scheduler"
            class="text-xs font-bold text-emerald-600 hover:underline whitespace-nowrap shrink-0 min-h-[36px] inline-flex items-center"
          >
            Kalender
          </Link>
        </div>

        <div class="space-y-2">
          <For
            each={upcomingReservations()}
            fallback={
              <Link
                to="/reservations"
                class="block py-3 px-3 rounded-xl bg-input text-xs font-semibold text-muted hover:text-main"
              >
                Belum ada reservasi terjadwal. Ketuk untuk menambah.
              </Link>
            }
          >
            {(res) => (
              <Link
                to="/scheduler"
                class="group flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-input hover:bg-surface-hover transition-colors min-h-[48px]"
              >
                <div class="min-w-0">
                  <p class="text-xs sm:text-sm font-bold text-main truncate">
                    {res.patientName} · {res.type === 'TELEMEDICINE' ? 'Telemedicine' : 'Offline'}
                  </p>
                  <p class="text-[11px] sm:text-xs text-muted mt-0.5 tabular-nums truncate">
                    {res.date} · {res.timeSlot} WIB · {res.doctorName}
                  </p>
                </div>
                <Icon
                  icon={ChevronRight}
                  size={16}
                  class="text-muted group-hover:text-emerald-600 shrink-0 transition-colors"
                />
              </Link>
            )}
          </For>
        </div>
      </div>
    </div>
  );
}

export default DashboardUtilities;
