import { For, Show, createMemo } from 'solid-js';
import { ArrowLeft, Clock, Moon, Radio, Sparkles, Sun, Users, Volume2 } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { useNavigate } from '../services/router';
import {
  triggerQueueCall,
  useLiveClock,
  useQueueCallState,
  type QueueCallItem,
} from '../services/storageSyncService';
import { toggleThemeMode, useIsDarkMode } from '../services/themeService';
import { VisitStatus } from '../types';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';
import MobileTopBar from '../components/common/MobileTopBar';

export function QueueDisplay() {
  const store = useClinicStore();
  const navigate = useNavigate();
  const clock = useLiveClock();
  const callState = useQueueCallState();
  const isDark = useIsDarkMode();

  const waitingVisits = createMemo(() =>
    store.visits().filter(
      (v) =>
        v.status === VisitStatus.WAITING ||
        v.status === VisitStatus.TRIAGE ||
        v.status === VisitStatus.CONSULTING
    )
  );

  const patientMap = createMemo(() => {
    const map = new Map<string, string>();
    for (const p of store.patients()) map.set(p.id, p.name);
    return map;
  });

  const doctorMap = createMemo(() => {
    const map = new Map<string, string>();
    for (const d of store.doctors()) map.set(d.id, d.specialization);
    return map;
  });

  const activeCall = createMemo<QueueCallItem | null>(() => {
    const called = callState().currentCall;
    if (called) return called;
    const first = waitingVisits()[0];
    if (!first) return null;
    return {
      no: first.queueNumber,
      patient: (patientMap().get(first.patientId) ?? 'PASIEN UMUM').toUpperCase(),
      room: 'RUANG 01',
      type: doctorMap().get(first.doctorId) ?? 'Poli Umum',
    };
  });

  const handleCallVisit = async (queueNo: string, patientName: string, room: string, type: string) => {
    showToast(`Memanggil antrian ${queueNo} (${patientName})`, 'info');
    await triggerQueueCall({ no: queueNo, patient: patientName.toUpperCase(), room, type });
  };

  return (
    <div
      data-component="QueueDisplay"
      class="min-h-screen bg-app text-main flex flex-col transition-colors duration-300"
    >
      <MobileTopBar
        class="lg:hidden"
        title="Display Antrian"
        subtitle="Klinik Aisiyah Moyudan"
        onBack={() => navigate('/')}
        backLabel="Kembali ke dashboard"
        rightSlot={
          <>
            <div class="h-10 px-2.5 rounded-xl bg-input border border-main flex items-center gap-1.5">
              <Icon icon={Clock} size={14} class="text-emerald-600 shrink-0" />
              <span class="text-xs font-black tabular-nums text-main">{clock()}</span>
            </div>
            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label="Ganti tema tampilan"
              class="w-10 h-10 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover active:scale-95 transition-all"
            >
              <Icon icon={isDark() ? Sun : Moon} size={18} />
            </button>
          </>
        }
      />

      <div class="flex-1 p-3 sm:p-6 lg:p-8 flex flex-col justify-between gap-6">
        <header class="hidden lg:flex flex-wrap items-center justify-between gap-4 bg-surface border border-main rounded-[2rem] px-6 py-4 shadow-soft">
          <div class="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              class="p-3 bg-input border border-main rounded-2xl text-muted hover:text-main transition-colors"
              aria-label="Kembali ke dashboard"
            >
              <Icon icon={ArrowLeft} size={20} />
            </button>
            <div>
              <p class="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600">
                Display Antrian Ruang Tunggu
              </p>
              <h1 class="text-xl sm:text-2xl font-black text-main tracking-tight">Klinik Aisiyah Moyudan</h1>
            </div>
          </div>

          <div class="flex items-center gap-3 bg-input border border-main px-5 py-3 rounded-2xl">
            <Icon icon={Clock} size={20} class="text-emerald-600" />
            <span class="text-lg sm:text-2xl font-black tabular-nums text-main">{clock()}</span>
            <span class="text-[10px] font-black uppercase tracking-widest text-muted">WIB</span>
          </div>
        </header>

        <main class="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
          <section class="lg:col-span-7 bg-emerald-700 text-white rounded-[2.5rem] p-8 sm:p-12 shadow-glow card-texture flex flex-col justify-between relative overflow-hidden">
            <div class="flex items-center justify-between gap-4">
              <span class="inline-flex items-center gap-2 px-4 py-1.5 bg-white/15 rounded-full text-[11px] font-black uppercase tracking-widest">
                <Icon icon={Radio} size={14} />
                {callState().currentCall ? 'Sedang Dipanggil' : 'Antrian Berikutnya'}
              </span>
              <Show when={callState().isSpeaking}>
                <span class="inline-flex items-center gap-2 px-4 py-1.5 bg-amber-400 text-slate-900 rounded-full text-[11px] font-black uppercase tracking-widest animate-pulse">
                  <Icon icon={Volume2} size={14} /> Memutar Suara AI
                </span>
              </Show>
            </div>

            <Show
              when={activeCall()}
              fallback={
                <div class="my-12 text-center space-y-3">
                  <p class="text-xs font-black uppercase tracking-[0.35em] text-emerald-100/80">
                    Status Ruang Tunggu
                  </p>
                  <p class="text-3xl sm:text-5xl font-black tracking-tight">Belum Ada Antrian Aktif</p>
                  <p class="text-sm font-semibold text-emerald-100/80">
                    Antrian baru dari pendaftaran pasien akan otomatis muncul di sini.
                  </p>
                </div>
              }
            >
              {(current) => (
                <div class="my-10 text-center space-y-4">
                  <p class="text-xs font-black uppercase tracking-[0.35em] text-emerald-100/80">Nomor Antrian</p>
                  <div class="text-7xl sm:text-9xl font-black tracking-tighter leading-none">
                    {current().no}
                  </div>
                  <p class="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    {current().patient}
                  </p>
                  <div class="inline-flex items-center gap-3 px-6 py-3 bg-white/15 backdrop-blur rounded-2xl text-sm sm:text-base font-black uppercase tracking-widest">
                    <span>{current().room}</span>
                    <span class="opacity-50">&bull;</span>
                    <span>{current().type}</span>
                  </div>
                </div>
              )}
            </Show>

            <div class="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-white/15">
              <div class="flex items-center gap-2 text-xs font-bold text-emerald-100">
                <Icon icon={Sparkles} size={16} />
                <span>Pengumuman suara otomatis terintegrasi AI TTS</span>
              </div>
              <Show when={activeCall()}>
                {(current) => (
                  <button
                    type="button"
                    onClick={() =>
                      handleCallVisit(current().no, current().patient, current().room, current().type)
                    }
                    class="px-5 py-3 bg-white text-emerald-800 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-50 active:scale-[0.98] transition-all"
                  >
                    <Icon icon={Volume2} size={16} /> Panggil Ulang
                  </button>
                )}
              </Show>
            </div>
          </section>

          <section class="lg:col-span-5 bg-surface border border-main rounded-[2.5rem] p-6 sm:p-8 shadow-soft flex flex-col">
            <div class="flex items-center justify-between mb-6">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Icon icon={Users} size={20} />
                </div>
                <div>
                  <h2 class="text-lg font-black text-main">Daftar Antrian Aktif</h2>
                  <p class="text-xs font-medium text-muted">{waitingVisits().length} pasien dalam antrian</p>
                </div>
              </div>
            </div>

            <div class="space-y-3 flex-1 overflow-y-auto">
              <For
                each={waitingVisits()}
                fallback={
                  <div class="text-center py-12 text-sm font-bold text-muted">
                    Belum ada antrian menunggu saat ini.
                  </div>
                }
              >
                {(visit, idx) => {
                  const patientName = () => patientMap().get(visit.patientId) ?? 'Pasien Umum';
                  const room = () => (idx() % 2 === 0 ? 'RUANG 01' : 'RUANG 02');
                  const poli = () => doctorMap().get(visit.doctorId) ?? 'Poli Umum';
                  return (
                    <div class="flex items-center justify-between gap-3 p-4 rounded-2xl bg-input border border-main hover:border-emerald-500/40 transition-colors">
                      <div class="flex items-center gap-4 min-w-0">
                        <div class="w-14 h-14 rounded-2xl bg-surface border border-main flex items-center justify-center font-black text-lg text-emerald-600 shrink-0">
                          {visit.queueNumber}
                        </div>
                        <div class="min-w-0">
                          <p class="font-black text-main truncate">{patientName()}</p>
                          <p class="text-[11px] font-bold text-muted uppercase tracking-wider">
                            {visit.status} &bull; {room()}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCallVisit(visit.queueNumber, patientName(), room(), poli())}
                        class="px-4 py-2.5 bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-1.5 hover:bg-emerald-700 shrink-0"
                      >
                        <Icon icon={Volume2} size={14} /> Panggil
                      </button>
                    </div>
                  );
                }}
              </For>
            </div>
          </section>
        </main>

        <footer class="bg-surface border border-main rounded-2xl px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-muted">
          <span>Klinik Pratama Aisiyah Moyudan &bull; Sleman, D.I. Yogyakarta</span>
          <span>Harap perhatikan nomor antrian &amp; ruang periksa Anda</span>
        </footer>
      </div>
    </div>
  );
}

export default QueueDisplay;
