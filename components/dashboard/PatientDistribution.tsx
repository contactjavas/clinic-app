import { For, Show, createMemo, createSignal } from 'solid-js';
import { Link } from '../../services/router';
import { useClinicStore } from '../../services/clinicStore';

interface RegionBucket {
  name: string;
  value: number;
  color: string;
}

const REGION_DEFS = [
  { name: 'Moyudan', keywords: ['moyudan', 'sumberrahayu', 'sumbersari', 'sumberarum', 'sumberagung'], color: '#10b981' },
  { name: 'Godean', keywords: ['godean'], color: '#3b82f6' },
  { name: 'Seyegan', keywords: ['seyegan'], color: '#f59e0b' },
  { name: 'Minggir', keywords: ['minggir'], color: '#8b5cf6' },
  { name: 'Wilayah Lain', keywords: [], color: '#94a3b8' },
];

interface PatientDistributionProps {
  embedded?: boolean;
}

export function PatientDistribution(props: PatientDistributionProps = {}) {
  const store = useClinicStore();
  const [selectedName, setSelectedName] = createSignal<string | null>(null);

  const distributionData = createMemo<RegionBucket[]>(() => {
    const counts = new Map<string, number>();
    for (const def of REGION_DEFS) counts.set(def.name, 0);

    for (const p of store.patients()) {
      const addr = (p.address || '').toLowerCase();
      const matched = REGION_DEFS.find(
        (def) => def.keywords.length > 0 && def.keywords.some((kw) => addr.includes(kw))
      );
      const key = matched ? matched.name : 'Wilayah Lain';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    return REGION_DEFS.map((def) => ({
      name: def.name,
      value: counts.get(def.name) ?? 0,
      color: def.color,
    })).filter((b) => b.value > 0);
  });

  const total = createMemo(() => store.patients().length);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = createMemo(() => {
    const t = Math.max(total(), 1);
    let offset = 0;
    return distributionData().map((item) => {
      const ratio = item.value / t;
      const length = Math.max(ratio * circumference - 4, 2);
      const seg = { ...item, dashArray: `${length} ${circumference}`, dashOffset: -offset };
      offset += ratio * circumference;
      return seg;
    });
  });

  const selectedItem = createMemo(() =>
    selectedName() ? distributionData().find((d) => d.name === selectedName()) ?? null : null
  );

  const toggleRegion = (name: string) => {
    setSelectedName((cur) => (cur === name ? null : name));
  };

  return (
    <div
      data-component="PatientDistribution"
      class={
        props.embedded
          ? 'flex flex-col'
          : 'bg-surface p-4 sm:p-6 rounded-2xl md:rounded-3xl border border-main shadow-soft flex flex-col h-full justify-between'
      }
    >
      <div class="flex items-center justify-between gap-2 mb-3 sm:mb-4">
        <div class="min-w-0">
          <Show when={!props.embedded}>
            <h3 class="text-base sm:text-lg font-extrabold text-main tracking-tight truncate">
              Sebaran Pasien
            </h3>
          </Show>
          <p class="text-xs text-muted truncate">Demografi pasien terdaftar (SQLite)</p>
        </div>
        <Link
          to="/patients"
          class="text-xs font-bold text-emerald-600 hover:underline whitespace-nowrap shrink-0 min-h-[36px] inline-flex items-center"
        >
          Data Pasien
        </Link>
      </div>

      <div class="flex flex-row items-center gap-4 sm:gap-6 flex-1">
        <div class="relative w-28 h-28 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center">
          <svg
            viewBox="0 0 160 160"
            class="w-full h-full -rotate-90"
            role="img"
            aria-label="Sebaran Pasien per Wilayah"
          >
            <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--chart-grid)" stroke-width="14" />
            <For each={segments()}>
              {(seg) => (
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  stroke-width={selectedName() === seg.name ? 20 : 16}
                  stroke-dasharray={seg.dashArray}
                  stroke-dashoffset={seg.dashOffset}
                  stroke-linecap="round"
                  class="cursor-pointer transition-all"
                  onMouseEnter={() => setSelectedName(seg.name)}
                  onMouseLeave={() => setSelectedName(null)}
                  onClick={() => toggleRegion(seg.name)}
                />
              )}
            </For>
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
            <span class="text-lg sm:text-xl font-extrabold text-main leading-none tabular-nums">
              {selectedItem() ? selectedItem()!.value : total()}
            </span>
            <span class="text-[10px] font-semibold text-muted mt-1 truncate max-w-[72px]">
              {selectedItem()?.name ?? 'Pasien'}
            </span>
          </div>
        </div>

        <div class="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
          <For
            each={distributionData()}
            fallback={<p class="text-xs font-semibold text-muted">Belum ada data wilayah.</p>}
          >
            {(item) => (
              <button
                type="button"
                onClick={() => toggleRegion(item.name)}
                onMouseEnter={() => setSelectedName(item.name)}
                onMouseLeave={() => setSelectedName(null)}
                class={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-left transition-colors ${
                  selectedName() === item.name ? 'bg-surface-hover' : 'hover:bg-surface-hover'
                }`}
              >
                <span class="flex items-center gap-2 min-w-0">
                  <span
                    class="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ 'background-color': item.color }}
                  />
                  <span class="text-xs font-semibold text-main truncate">{item.name}</span>
                </span>
                <span class="text-xs font-extrabold text-main tabular-nums shrink-0">
                  {item.value} ({Math.round((item.value / Math.max(total(), 1)) * 100)}%)
                </span>
              </button>
            )}
          </For>
        </div>
      </div>
    </div>
  );
}

export default PatientDistribution;
