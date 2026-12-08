import { For, Show, createMemo, createSignal } from 'solid-js';

export interface HistoryDataPoint {
  date: string;
  weight?: number;
  height?: number;
  systolic?: number;
  diastolic?: number;
  bloodSugar?: number;
  cholesterol?: number;
  uricAcid?: number;
}

interface HistoryChartProps {
  data: HistoryDataPoint[];
}

const VITALS_LINES = [
  { key: 'weight' as const, name: 'Berat (kg)', color: 'var(--chart-sky)' },
  { key: 'systolic' as const, name: 'Sistolik', color: '#ef4444' },
  { key: 'diastolic' as const, name: 'Diastolik', color: '#f59e0b' },
];

const LAB_LINES = [
  { key: 'bloodSugar' as const, name: 'Gula Darah', color: 'var(--chart-emerald)' },
  { key: 'cholesterol' as const, name: 'Kolesterol', color: '#a855f7' },
  { key: 'uricAcid' as const, name: 'Asam Urat', color: '#ec4899' },
];

export function HistoryChart(props: HistoryChartProps) {
  const [activeTab, setActiveTab] = createSignal<'VITALS' | 'LAB'>('LAB');

  const lines = createMemo(() => (activeTab() === 'VITALS' ? VITALS_LINES : LAB_LINES));

  const svgModel = createMemo(() => {
    const items = props.data;
    const width = 460;
    const height = 210;
    const padX = 38;
    const padTop = 16;
    const padBottom = 30;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;

    const allVals = items.flatMap((row) =>
      lines().map((l) => Number(row[l.key] ?? 0))
    );
    const maxVal = Math.max(...allVals, 10) * 1.15;

    const xFor = (i: number) =>
      padX + (items.length > 1 ? (i / (items.length - 1)) * plotW : plotW / 2);
    const yFor = (val: number) => padTop + plotH - (val / maxVal) * plotH;

    const series = lines().map((line) => {
      const pts = items.map((row, i) => ({
        x: xFor(i),
        y: yFor(Number(row[line.key] ?? 0)),
        val: Number(row[line.key] ?? 0),
        date: row.date,
      }));
      const path = pts
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ');
      return { ...line, pts, path };
    });

    const ticks = [0, 0.5, 1].map((t) => ({
      y: padTop + plotH * t,
      label: Math.round(maxVal * (1 - t)),
    }));

    return { width, height, padX, series, ticks, xFor };
  });

  return (
    <Show when={props.data.length > 0}>
      <div
        data-component="HistoryChart"
        class="bg-surface p-5 sm:p-6 rounded-[2rem] md:rounded-[2.5rem] border border-main shadow-soft transition-colors duration-300"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h3 class="text-[10px] font-black text-muted uppercase tracking-[0.2em]">Tren Kesehatan Pasien</h3>
          <div class="flex bg-input p-1 rounded-xl border border-main">
            <button
              type="button"
              onClick={() => setActiveTab('VITALS')}
              class={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                activeTab() === 'VITALS'
                  ? 'bg-surface text-emerald-600 shadow-soft border border-main'
                  : 'text-muted hover:text-main'
              }`}
            >
              Vitals
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('LAB')}
              class={`px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${
                activeTab() === 'LAB'
                  ? 'bg-surface text-emerald-600 shadow-soft border border-main'
                  : 'text-muted hover:text-main'
              }`}
            >
              Lab Results
            </button>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${svgModel().width} ${svgModel().height}`}
          class="w-full h-[210px] overflow-visible"
          role="img"
          aria-label="Grafik Tren Kesehatan Pasien"
        >
          <For each={svgModel().ticks}>
            {(tick) => (
              <g>
                <line
                  x1={svgModel().padX}
                  x2={svgModel().width - svgModel().padX}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="var(--chart-grid)"
                  stroke-dasharray="3 3"
                />
                <text
                  x={svgModel().padX - 8}
                  y={tick.y + 4}
                  text-anchor="end"
                  fill="var(--text-muted)"
                  font-size="10"
                  font-weight="700"
                >
                  {tick.label}
                </text>
              </g>
            )}
          </For>

          <For each={svgModel().series}>
            {(s) => (
              <g>
                <path d={s.path} fill="none" stroke={s.color} stroke-width="2.5" stroke-linecap="round" />
                <For each={s.pts}>
                  {(pt) => <circle cx={pt.x} cy={pt.y} r="4" fill={s.color} />}
                </For>
              </g>
            )}
          </For>

          <For each={props.data}>
            {(row, idx) => (
              <text
                x={svgModel().xFor(idx())}
                y={svgModel().height - 6}
                text-anchor="middle"
                fill="var(--text-muted)"
                font-size="10"
                font-weight="700"
              >
                {row.date}
              </text>
            )}
          </For>
        </svg>

        <div class="flex flex-wrap items-center justify-center gap-4 mt-4">
          <For each={lines()}>
            {(line) => (
              <div class="flex items-center gap-1.5 text-[10px] font-bold text-muted uppercase">
                <span class="w-2.5 h-2.5 rounded-full" style={{ 'background-color': line.color }} />
                <span>{line.name}</span>
              </div>
            )}
          </For>
        </div>
      </div>
    </Show>
  );
}

export default HistoryChart;
