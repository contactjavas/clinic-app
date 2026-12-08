import { Show, createSignal } from 'solid-js';
import VisitChart from './VisitChart';
import PatientDistribution from './PatientDistribution';

type AnalyticsTab = 'visits' | 'distribution';

export function MobileAnalyticsTabs() {
  const [activeTab, setActiveTab] = createSignal<AnalyticsTab>('visits');

  return (
    <div
      data-component="MobileAnalyticsTabs"
      class="bg-surface p-4 rounded-2xl border border-main shadow-soft"
    >
      <div
        role="tablist"
        aria-label="Analisis Klinik"
        class="grid grid-cols-2 p-1 rounded-xl bg-input border border-main mb-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab() === 'visits' ? 'true' : 'false'}
          onClick={() => setActiveTab('visits')}
          class={`py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap min-h-[38px] ${
            activeTab() === 'visits'
              ? 'bg-surface text-main shadow-soft'
              : 'text-muted hover:text-main'
          }`}
        >
          Statistik Kunjungan
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab() === 'distribution' ? 'true' : 'false'}
          onClick={() => setActiveTab('distribution')}
          class={`py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap min-h-[38px] ${
            activeTab() === 'distribution'
              ? 'bg-surface text-main shadow-soft'
              : 'text-muted hover:text-main'
          }`}
        >
          Sebaran Pasien
        </button>
      </div>

      <Show when={activeTab() === 'visits'} fallback={<PatientDistribution embedded />}>
        <VisitChart embedded />
      </Show>
    </div>
  );
}

export default MobileAnalyticsTabs;
