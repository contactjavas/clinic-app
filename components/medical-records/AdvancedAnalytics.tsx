import { For, Show, createMemo } from 'solid-js';
import { Activity, AlertCircle } from 'lucide';
import Icon from '../common/Icon';

export interface AnalyticsDataPoint {
  date: string;
  bloodSugar: number;
  cholesterol: number;
  uricAcid: number;
}

interface AdvancedAnalyticsProps {
  data: AnalyticsDataPoint[];
}

const SERIES = [
  { key: 'bloodSugar' as const, name: 'Gula Darah', color: '#10b981' },
  { key: 'cholesterol' as const, name: 'Kolesterol', color: '#3b82f6' },
  { key: 'uricAcid' as const, name: 'Asam Urat', color: '#f59e0b' },
];

export function AdvancedAnalytics(props: AdvancedAnalyticsProps) {
  const latest = createMemo(() => props.data[props.data.length - 1] ?? null);

  const stats = createMemo(() => {
    const l = latest();
    if (!l) return [];
    return [
      { label: 'Gula Darah', value: l.bloodSugar, limit: 140, unit: 'mg/dL' },
      { label: 'Kolesterol', value: l.cholesterol, limit: 200, unit: 'mg/dL' },
      { label: 'Asam Urat', value: l.uricAcid, limit: 7, unit: 'mg/dL' },
    ];
  });

  const chart = createMemo(() => {
    const items = props.data;
    const width = 560;
    const height = 240;
    const padX = 40;
    const padTop = 18;
    const padBottom = 30;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;

    const maxVal = Math.max(
      160,
      ...items.flatMap((d) => [d.bloodSugar, d.cholesterol, d.uricAcid])
    ) * 1.1;

    const xFor = (i: number) =>
      padX + (items.length > 1 ? (i / (items.length - 1)) * plotW : plotW / 2);
    const yFor = (val: number) => padTop + plotH - (val / maxVal) * plotH;

    const lines = SERIES.map((s) => {
      const pts = items.map((row, i) => ({ x: xFor(i), y: yFor(row[s.key]) }));
      const path = pts
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(' ');
      return { ...s, pts, path };
    });

    return { width, height, padX, xFor, yFor, lines, refLineY: yFor(140) };
  });

  return (
    <Show when={props.data.length > 0}>
      <div
        data-component="AdvancedAnalytics"
        class="bg-surface p-6 md:p-8 rounded-[2.5rem] border border-main shadow-soft space-y-8"
      >
        <div>
          <h3 class="text-xl font-black text-main tracking-tight flex items-center gap-2">
            <Icon icon={Activity} size={24} class="text-emerald-500" /> Advanced Lab Trends
          </h3>
          <p class="text-xs font-bold text-muted uppercase tracking-widest mt-1">
            Analisis Parameter Klinis Jangka Panjang
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <For each={stats()}>
            {(stat) => (
              <div
                class={`p-5 rounded-[2rem] border ${
                  stat.value > stat.limit ? 'bg-rose-500/5 border-rose-500/20' : 'bg-input/30 border-main'
                }`}
              >
                <p class="text-[10px] font-black text-muted uppercase tracking-widest mb-1">{stat.label}</p>
                <div class="flex items-baseline gap-2">
                  <span
                    class={`text-2xl font-black ${stat.value > stat.limit ? 'text-rose-600' : 'text-main'}`}
                  >
                    {stat.value}
                  </span>
                  <span class="text-[10px] font-bold text-muted">{stat.unit}</span>
                </div>
                <Show when={stat.value > stat.limit}>
                  <div class="mt-2 flex items-center gap-1 text-rose-500 animate-pulse">
                    <Icon icon={AlertCircle} size={10} />
                    <span class="text-[8px] font-black uppercase">Melebihi Ambang Batas</span>
                  </div>
                </Show>
              </div>
            )}
          </For>
        </div>

        <div class="bg-input/20 rounded-[2.5rem] p-5 sm:p-6 border border-main">
          <svg
            viewBox={`0 0 ${chart().width} ${chart().height}`}
            class="w-full h-[240px] overflow-visible"
            role="img"
            aria-label="Grafik Tren Lab Lanjutan"
          >
            <line
              x1={chart().padX}
              x2={chart().width - chart().padX}
              y1={chart().refLineY}
              y2={chart().refLineY}
              stroke="#ef4444"
              stroke-dasharray="4 4"
            />
            <text
              x={chart().width - chart().padX}
              y={chart().refLineY - 5}
              text-anchor="end"
              fill="#ef4444"
              font-size="9"
              font-weight="800"
            >
              Batas Gula (140)
            </text>

            <For each={chart().lines}>
              {(line) => (
                <g>
                  <path d={line.path} fill="none" stroke={line.color} stroke-width="3" stroke-linecap="round" />
                  <For each={line.pts}>
                    {(pt) => <circle cx={pt.x} cy={pt.y} r="4.5" fill={line.color} />}
                  </For>
                </g>
              )}
            </For>

            <For each={props.data}>
              {(row, idx) => (
                <text
                  x={chart().xFor(idx())}
                  y={chart().height - 6}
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

          <div class="flex flex-wrap items-center justify-center gap-5 mt-3">
            <For each={SERIES}>
              {(s) => (
                <div class="flex items-center gap-1.5 text-[10px] font-bold text-muted uppercase">
                  <span class="w-2.5 h-2.5 rounded-full" style={{ 'background-color': s.color }} />
                  <span>{s.name}</span>
                </div>
              )}
            </For>
          </div>
        </div>
      </div>
    </Show>
  );
}

export default AdvancedAnalytics;
