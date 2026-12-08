import { For, Show, createMemo, createSignal } from 'solid-js';
import { Stethoscope, Search, LayoutDashboard } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { VisitStatus } from '../types';
import TriageForm, { type TriageSavePayload } from '../components/triage/TriageForm';
import TriageKPI from '../components/triage/TriageKPI';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';

export function Triage() {
  const store = useClinicStore();
  const [searchTerm, setSearchTerm] = createSignal('');
  const [selectedVisitId, setSelectedVisitId] = createSignal<string | null>(null);
  const [showKPI, setShowKPI] = createSignal(true);

  const waitingVisits = createMemo(() => {
    const q = searchTerm().trim().toLowerCase();
    return store
      .visits()
      .filter((v) => v.status === VisitStatus.WAITING)
      .map((v) => ({
        ...v,
        patient: store.patients().find((p) => p.id === v.patientId),
      }))
      .filter(
        (v) =>
          !q ||
          (v.patient?.name ?? '').toLowerCase().includes(q) ||
          v.queueNumber.toLowerCase().includes(q)
      );
  });

  const selectedVisit = createMemo(() => waitingVisits().find((v) => v.id === selectedVisitId()) ?? null);

  const handleTriageComplete = async (triageData: TriageSavePayload) => {
    const current = selectedVisit();
    if (!current) return;

    try {
      await store.updateVisit(current.id, {
        status: VisitStatus.CONSULTING,
        triagePriority: triageData.priority,
        vitals: { ...(current.vitals ?? {}), ...triageData.vitals },
      });
      await store.logAction(
        'COMPLETE_TRIAGE',
        'Visit',
        `Triage selesai untuk ${current.patient?.name}. Prioritas: ${triageData.priority}`
      );
      showToast(`Triage selesai. Pasien ${current.patient?.name} diteruskan ke Dokter.`, 'success');
      setSelectedVisitId(null);
    } catch {
      showToast('Gagal menyimpan data triage.', 'error');
    }
  };

  return (
    <div data-component="Triage" class="max-w-[1400px] mx-auto space-y-6 md:space-y-8 pb-10">
      <header class="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 class="text-3xl font-extrabold text-main tracking-tight">Triage Nurse Station</h1>
          <p class="text-muted font-medium mt-1">Pemeriksaan awal &amp; penentuan prioritas klinis.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowKPI((prev) => !prev)}
          class={`flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${
            showKPI()
              ? 'bg-emerald-600 text-white shadow-glow'
              : 'bg-surface border border-main text-muted hover:text-emerald-600'
          }`}
        >
          <Icon icon={LayoutDashboard} size={18} /> {showKPI() ? 'Sembunyikan KPI' : 'Lihat Dashboard KPI'}
        </button>
      </header>

      <Show when={showKPI()}>
        <TriageKPI />
      </Show>

      <div
        class={`grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 ${
          showKPI() ? 'lg:h-[calc(100vh-350px)]' : 'lg:h-[calc(100vh-200px)]'
        } transition-all duration-500`}
      >
        <div class="lg:col-span-4 flex flex-col gap-4 overflow-hidden">
          <div class="bg-surface p-4 rounded-[1.5rem] border border-main shadow-soft flex items-center gap-3">
            <Icon icon={Search} size={20} class="text-muted" />
            <input
              type="text"
              placeholder="Cari antrian..."
              class="flex-1 bg-transparent border-none focus:ring-0 text-sm font-semibold text-main placeholder:text-muted focus:outline-none"
              value={searchTerm()}
              onInput={(e) => setSearchTerm(e.currentTarget.value)}
            />
          </div>

          <div class="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
            <Show
              when={waitingVisits().length > 0}
              fallback={
                <div class="p-10 text-center text-muted italic font-bold">Tidak ada antrian menunggu.</div>
              }
            >
              <For each={waitingVisits()}>
                {(visit) => (
                  <button
                    type="button"
                    onClick={() => setSelectedVisitId(visit.id)}
                    class={`w-full text-left p-6 rounded-[2rem] border transition-all ${
                      selectedVisitId() === visit.id
                        ? 'bg-emerald-600 border-emerald-600 shadow-glow text-white'
                        : 'bg-surface border-main hover:border-emerald-500/50 text-main'
                    }`}
                  >
                    <div class="flex justify-between items-center mb-2">
                      <span class="text-2xl font-black">{visit.queueNumber}</span>
                      <span class="text-[10px] font-black uppercase tracking-widest opacity-60">Baru Daftar</span>
                    </div>
                    <h4 class="font-extrabold text-lg truncate">{visit.patient?.name}</h4>
                    <p
                      class={`text-[10px] font-bold mt-2 uppercase ${
                        selectedVisitId() === visit.id ? 'text-white/60' : 'text-muted'
                      }`}
                    >
                      Kunjungan: {visit.date}
                    </p>
                  </button>
                )}
              </For>
            </Show>
          </div>
        </div>

        <div class="lg:col-span-8 overflow-hidden h-full">
          <Show
            when={selectedVisit()}
            keyed
            fallback={
              <div class="h-full min-h-[300px] bg-surface rounded-[3rem] border-2 border-dashed border-main flex flex-col items-center justify-center text-muted text-center p-12">
                <Icon icon={Stethoscope} size={64} class="mb-6 opacity-10" />
                <h3 class="text-xl font-black">Pilih Pasien untuk Triage</h3>
                <p class="max-w-xs mt-2 font-medium">
                  Lakukan pemeriksaan vital dasar sebelum diteruskan ke konsultasi dokter.
                </p>
              </div>
            }
          >
            {(visit) => (
              <TriageForm
                patientName={visit.patient?.name || ''}
                initialVitals={visit.vitals}
                initialPriority={visit.triagePriority}
                symptoms={visit.symptoms}
                onSave={handleTriageComplete}
              />
            )}
          </Show>
        </div>
      </div>
    </div>
  );
}

export default Triage;
