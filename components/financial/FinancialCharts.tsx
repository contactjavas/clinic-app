import { For, createMemo } from 'solid-js';

export interface MonthlySeries {
  key: string;
  month: string;
  revenue: number;
  expense: number;
}

export interface PaymentBreakdown {
  bpjsCount: number;
  umumCount: number;
  bpjsShare: number;
  total: number;
}

interface FinancialChartsProps {
  series: MonthlySeries[];
  paymentBreakdown: PaymentBreakdown;
}

function formatAxisRp(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return String(value);
}

export function FinancialCharts(props: FinancialChartsProps) {
  const maxVal = createMemo(() =>
    Math.max(...props.series.flatMap((d) => [d.revenue, d.expense]), 100_000)
  );

  const donutCircumference = 2 * Math.PI * 52;
  const bpjsDash = createMemo(() => (props.paymentBreakdown.bpjsShare / 100) * donutCircumference);

  return (
    <div data-component="FinancialCharts" class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div class="lg:col-span-8 bg-surface border border-main rounded-[2rem] p-6 shadow-soft">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-6">
          <div>
            <h2 class="text-base font-black text-main">Arus Kas Bulanan (SQLite)</h2>
            <p class="text-xs font-semibold text-muted">Pendapatan faktur &amp; klaim vs estimasi beban obat</p>
          </div>
          <div class="flex items-center gap-4 text-[11px] font-black">
            <span class="flex items-center gap-1.5 text-main">
              <span class="w-3 h-3 rounded-sm bg-emerald-500 inline-block" /> Pendapatan
            </span>
            <span class="flex items-center gap-1.5 text-muted">
              <span class="w-3 h-3 rounded-sm bg-sky-500 inline-block" /> Beban Obat
            </span>
          </div>
        </div>

        <svg viewBox="0 0 540 230" class="w-full h-[230px]" role="img" aria-label="Grafik Arus Kas Bulanan">
          <For each={[0, 0.25, 0.5, 0.75, 1]}>
            {(t) => {
              const y = 20 + t * 170;
              const val = Math.round(maxVal() * (1 - t));
              return (
                <g>
                  <line x1="48" x2="520" y1={y} y2={y} stroke="var(--chart-grid)" stroke-dasharray="3 3" />
                  <text x="42" y={y + 4} text-anchor="end" fill="var(--text-muted)" font-size="10" font-weight="700">
                    {formatAxisRp(val)}
                  </text>
                </g>
              );
            }}
          </For>

          <For each={props.series}>
            {(item, i) => {
              const count = Math.max(props.series.length, 1);
              const slotW = 450 / count;
              const groupX = 62 + i() * slotW + Math.max(0, (slotW - 44) / 2);
              const revH = Math.max(item.revenue > 0 ? 6 : 0, (item.revenue / maxVal()) * 170);
              const expH = Math.max(item.expense > 0 ? 6 : 0, (item.expense / maxVal()) * 170);
              return (
                <g>
                  <rect x={groupX} y={190 - revH} width="20" height={revH} rx="6" fill="var(--chart-emerald)" />
                  <rect x={groupX + 24} y={190 - expH} width="20" height={expH} rx="6" fill="var(--chart-sky)" />
                  <text
                    x={groupX + 22}
                    y="214"
                    text-anchor="middle"
                    fill="var(--text-muted)"
                    font-size="11"
                    font-weight="800"
                  >
                    {item.month}
                  </text>
                </g>
              );
            }}
          </For>
        </svg>
      </div>

      <div class="lg:col-span-4 bg-surface border border-main rounded-[2rem] p-6 shadow-soft flex flex-col items-center justify-between">
        <div class="w-full">
          <h2 class="text-base font-black text-main">Komposisi Pembayaran</h2>
          <p class="text-xs font-semibold text-muted">
            Berdasarkan {props.paymentBreakdown.total} kunjungan SQLite
          </p>
        </div>

        <div class="relative my-4">
          <svg viewBox="0 0 140 140" class="w-40 h-40 -rotate-90" role="img" aria-label="Komposisi Pembayaran">
            <circle cx="70" cy="70" r="52" fill="none" stroke="var(--chart-sky)" stroke-width="18" />
            <circle
              cx="70"
              cy="70"
              r="52"
              fill="none"
              stroke="var(--chart-emerald)"
              stroke-width="18"
              stroke-dasharray={`${bpjsDash()} ${donutCircumference}`}
              stroke-linecap="round"
            />
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-2xl font-black text-main tabular-nums">{props.paymentBreakdown.bpjsShare}%</span>
            <span class="text-[10px] font-black uppercase tracking-widest text-muted">BPJS</span>
          </div>
        </div>

        <div class="w-full space-y-2 text-xs font-bold">
          <div class="flex items-center justify-between p-3 rounded-xl bg-input border border-main">
            <span class="flex items-center gap-2 text-main">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-500" /> BPJS Kesehatan ({props.paymentBreakdown.bpjsCount})
            </span>
            <span class="font-black text-emerald-600 tabular-nums">{props.paymentBreakdown.bpjsShare}%</span>
          </div>
          <div class="flex items-center justify-between p-3 rounded-xl bg-input border border-main">
            <span class="flex items-center gap-2 text-main">
              <span class="w-2.5 h-2.5 rounded-full bg-sky-500" /> Pasien Umum ({props.paymentBreakdown.umumCount})
            </span>
            <span class="font-black text-sky-600 tabular-nums">{100 - props.paymentBreakdown.bpjsShare}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FinancialCharts;
