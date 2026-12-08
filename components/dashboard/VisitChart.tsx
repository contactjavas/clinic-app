import { For, Show, createMemo, createSignal } from 'solid-js';
import { useClinicStore } from '../../services/clinicStore';

interface DataPoint {
  name: string;
  patients: number;
}

interface VisitChartProps {
  embedded?: boolean;
}

const WEEKDAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function VisitChart(props: VisitChartProps = {}) {
  const store = useClinicStore();
  const [range, setRange] = createSignal<'week' | 'month'>('week');
  const [activeIdx, setActiveIdx] = createSignal<number | null>(null);

  const data = createMemo<DataPoint[]>(() => {
    const visits = store.visits();
    if (range() === 'week') {
      const counts = [0, 0, 0, 0, 0, 0, 0];
      for (const v of visits) {
        const dt = new Date(`${v.date}T00:00:00`);
        if (!Number.isNaN(dt.getTime())) {
          counts[dt.getDay()] += 1;
        }
      }
      return [1, 2, 3, 4, 5, 6, 0].map((dayIdx) => ({
        name: WEEKDAY_LABELS[dayIdx],
        patients: counts[dayIdx],
      }));
    }

    const weeks = [0, 0, 0, 0];
    for (const v of visits) {
      const day = parseInt(v.date.slice(8, 10), 10);
      if (!Number.isNaN(day)) {
        const bucket = Math.min(3, Math.floor((Math.max(1, day) - 1) / 7));
        weeks[bucket] += 1;
      }
    }
    return weeks.map((patients, i) => ({
      name: `Mgg ${i + 1}`,
      patients,
    }));
  });

  const chart = createMemo(() => {
    const items = data();
    const width = 560;
    const height = 210;
    const padX = 36;
    const padTop = 16;
    const padBottom = 28;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;
    const rawMax = Math.max(...items.map((d) => d.patients), 4);
    const maxVal = Math.ceil(rawMax * 1.25);

    const points = items.map((d, i) => {
      const x = padX + (items.length > 1 ? (i / (items.length - 1)) * plotW : plotW / 2);
      const y = padTop + plotH - (d.patients / maxVal) * plotH;
      return { ...d, x, y };
    });

    const linePath = points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const gridTicks = [0, 0.33, 0.66, 1].map((t) => ({
      value: Math.round(maxVal * (1 - t)),
      y: padTop + plotH * t,
    }));

    return { width, height, padX, points, linePath, areaPath, gridTicks };
  });

  const activePoint = createMemo(() => {
    const idx = activeIdx();
    if (idx === null) return null;
    return chart().points[idx] ?? null;
  });

  const handleRangeChange = (next: 'week' | 'month') => {
    setRange(next);
    setActiveIdx(null);
  };

  return (
    <div
      data-component="VisitChart"
      class={
        props.embedded
          ? 'flex flex-col'
          : 'bg-surface p-4 sm:p-6 rounded-2xl md:rounded-3xl border border-main shadow-soft flex flex-col h-full'
      }
    >
      <div class="flex items-center justify-between gap-3 mb-3 sm:mb-5">
        <div class="min-w-0">
          <Show when={!props.embedded}>
            <h3 class="text-base sm:text-lg font-extrabold text-main tracking-tight truncate">
              Statistik Kunjungan
            </h3>
          </Show>
          <p class="text-xs text-muted truncate">
            {range() === 'week'
              ? `Distribusi hari (${store.visits().length} kunjungan SQLite)`
              : `Distribusi pekan (${store.visits().length} kunjungan SQLite)`}
          </p>
        </div>

        <div
          role="group"
          aria-label="Rentang waktu statistik"
          class="inline-flex items-center p-1 rounded-xl bg-input border border-main shrink-0"
        >
          <button
            type="button"
            onClick={() => handleRangeChange('week')}
            class={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
              range() === 'week' ? 'bg-surface text-main shadow-soft' : 'text-muted hover:text-main'
            }`}
          >
            Harian
          </button>
          <button
            type="button"
            onClick={() => handleRangeChange('month')}
            class={`px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[32px] ${
              range() === 'month' ? 'bg-surface text-main shadow-soft' : 'text-muted hover:text-main'
            }`}
          >
            Pekan
          </button>
        </div>
      </div>

      <div class="relative h-[175px] sm:h-[235px] w-full flex-1">
        <svg
          viewBox={`0 0 ${chart().width} ${chart().height}`}
          class="w-full h-full overflow-visible"
          role="img"
          aria-label="Grafik Statistik Kunjungan Pasien"
        >
          <defs>
            <linearGradient id="visitAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stop-color="var(--chart-primary)" stop-opacity="0.3" />
              <stop offset="95%" stop-color="var(--chart-primary)" stop-opacity="0.02" />
            </linearGradient>
          </defs>

          <For each={chart().gridTicks}>
            {(tick) => (
              <g>
                <line
                  x1={chart().padX}
                  x2={chart().width - chart().padX}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="var(--chart-grid)"
                  stroke-dasharray="4 4"
                  stroke-width="1"
                />
                <text
                  x={chart().padX - 8}
                  y={tick.y + 4}
                  text-anchor="end"
                  fill="var(--text-muted)"
                  font-size="11"
                  font-weight="600"
                >
                  {tick.value}
                </text>
              </g>
            )}
          </For>

          <path d={chart().areaPath} fill="url(#visitAreaGrad)" />
          <path
            d={chart().linePath}
            fill="none"
            stroke="var(--chart-primary)"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <For each={chart().points}>
            {(pt, idx) => (
              <g
                class="cursor-pointer"
                onMouseEnter={() => setActiveIdx(idx())}
                onMouseLeave={() => setActiveIdx(null)}
                onClick={() => setActiveIdx((cur) => (cur === idx() ? null : idx()))}
              >
                <text
                  x={pt.x}
                  y={chart().height - 6}
                  text-anchor="middle"
                  fill="var(--text-muted)"
                  font-size="11"
                  font-weight="700"
                >
                  {pt.name}
                </text>
                <circle cx={pt.x} cy={pt.y} r="16" fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={activeIdx() === idx() ? 6 : 4}
                  fill="var(--card)"
                  stroke="var(--chart-primary)"
                  stroke-width="2.5"
                  class="transition-all"
                />
              </g>
            )}
          </For>
        </svg>

        <Show when={activePoint()}>
          {(pt) => (
            <div class="absolute top-1 right-1 bg-surface border border-main rounded-xl px-3 py-1.5 shadow-soft pointer-events-none">
              <p class="text-[11px] font-semibold text-muted">{pt().name}</p>
              <p class="text-sm font-extrabold text-main tabular-nums">{pt().patients} kunjungan</p>
            </div>
          )}
        </Show>
      </div>
    </div>
  );
}

export default VisitChart;
