import { createMemo, createSignal } from 'solid-js';
import { ArrowDownRight, ArrowUpRight, CreditCard, Download, Printer, TrendingUp, Wallet } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { PaymentType } from '../types';
import { downloadCsvFile } from '../services/exportService';
import { showToast } from '../services/toastService';
import FinancialCharts, { type MonthlySeries } from '../components/financial/FinancialCharts';
import Icon from '../components/common/Icon';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatMonthShort(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${MONTH_NAMES[idx]} ${y.slice(-2)}`;
}

export function FinancialReports() {
  const store = useClinicStore();
  const [period, setPeriod] = createSignal<'6M' | '12M'>('6M');

  const series = createMemo<MonthlySeries[]>(() => {
    const buckets = new Map<string, { revenue: number; expense: number }>();
    const medPriceMap = new Map(store.medicines().map((m) => [m.id, m.price]));
    const visitDateMap = new Map(store.visits().map((v) => [v.id, v.date]));

    const ensureBucket = (ym: string) => {
      if (!buckets.has(ym)) buckets.set(ym, { revenue: 0, expense: 0 });
      return buckets.get(ym)!;
    };

    const billedVisitIds = new Set<string>();
    for (const bill of store.bills()) {
      billedVisitIds.add(bill.visitId);
      const dateStr = (bill.createdAt || visitDateMap.get(bill.visitId) || new Date().toISOString()).slice(0, 7);
      const b = ensureBucket(dateStr);
      b.revenue += bill.subtotal;
    }

    for (const claim of store.insuranceClaims()) {
      if (billedVisitIds.has(claim.visitId)) continue;
      const dateStr = (visitDateMap.get(claim.visitId) || claim.updatedAt || new Date().toISOString()).slice(0, 7);
      ensureBucket(dateStr).revenue += claim.amount;
    }

    for (const tx of store.pharmacyTransactions()) {
      const dateStr = (tx.createdAt || new Date().toISOString()).slice(0, 7);
      const unitCost = Math.round((medPriceMap.get(tx.medicineId) ?? 5000) * 0.65);
      if (tx.type === 'IN' || tx.type === 'OUT') {
        ensureBucket(dateStr).expense += tx.quantity * unitCost;
      }
    }

    const limit = period() === '6M' ? 6 : 12;
    const sortedKeys = Array.from(buckets.keys()).sort();
    const recentKeys = sortedKeys.slice(-limit);

    if (recentKeys.length === 0) {
      const ym = new Date().toISOString().slice(0, 7);
      return [{ key: ym, month: formatMonthShort(ym), revenue: 0, expense: 0 }];
    }

    return recentKeys.map((key) => ({
      key,
      month: formatMonthShort(key),
      revenue: buckets.get(key)!.revenue,
      expense: buckets.get(key)!.expense,
    }));
  });

  const totalRevenue = createMemo(() => series().reduce((s, d) => s + d.revenue, 0));
  const totalExpense = createMemo(() => series().reduce((s, d) => s + d.expense, 0));
  const netProfit = createMemo(() => totalRevenue() - totalExpense());
  const netMargin = createMemo(() =>
    totalRevenue() > 0 ? Math.round((netProfit() / totalRevenue()) * 100) : 0
  );

  const paymentBreakdown = createMemo(() => {
    const list = store.visits();
    const bpjsCount = list.filter((v) => v.paymentType === PaymentType.BPJS).length;
    const umumCount = list.length - bpjsCount;
    const bpjsShare = list.length > 0 ? Math.round((bpjsCount / list.length) * 100) : 0;
    return { bpjsCount, umumCount, bpjsShare, total: list.length };
  });

  const handleExportCsv = () => {
    const rows = series();
    const ok = downloadCsvFile(
      `laporan-keuangan-${period().toLowerCase()}.csv`,
      ['Periode', 'Pendapatan (Rp)', 'Estimasi Beban Obat (Rp)', 'Surplus Bersih (Rp)'],
      rows.map((r) => [r.key, r.revenue, r.expense, r.revenue - r.expense])
    );
    if (ok) showToast('Laporan keuangan berhasil diunduh sebagai CSV.', 'success');
  };

  return (
    <div data-component="FinancialReports" class="space-y-6 animate-fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-main tracking-tight">Laporan Keuangan Klinik</h1>
          <p class="text-sm text-muted font-medium mt-1">
            Ringkasan pendapatan faktur, klaim asuransi, dan estimasi beban obat dari SQLite.
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5">
          <div class="flex bg-surface border border-main p-1 rounded-2xl shadow-soft">
            <button
              type="button"
              onClick={() => setPeriod('6M')}
              class={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                period() === '6M' ? 'bg-emerald-600 text-white' : 'text-muted'
              }`}
            >
              6 Bulan
            </button>
            <button
              type="button"
              onClick={() => setPeriod('12M')}
              class={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${
                period() === '12M' ? 'bg-emerald-600 text-white' : 'text-muted'
              }`}
            >
              1 Tahun
            </button>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            class="px-4 py-3 bg-surface border border-main text-main rounded-2xl font-black text-xs uppercase tracking-widest hover:border-emerald-500/40 flex items-center gap-2"
          >
            <Icon icon={Download} size={16} /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            class="px-5 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow flex items-center gap-2"
          >
            <Icon icon={Printer} size={16} /> Cetak
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div class="bg-surface border border-main rounded-[2rem] p-6 shadow-soft space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-black uppercase tracking-widest text-muted">Total Pendapatan &amp; Klaim</span>
            <div class="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Icon icon={TrendingUp} size={18} />
            </div>
          </div>
          <p class="text-2xl font-black text-main tabular-nums">Rp {totalRevenue().toLocaleString('id-ID')}</p>
          <p class="text-xs font-bold text-emerald-600 flex items-center gap-1">
            <Icon icon={ArrowUpRight} size={14} /> {store.bills().length} faktur &bull; {store.insuranceClaims().length} klaim
          </p>
        </div>

        <div class="bg-surface border border-main rounded-[2rem] p-6 shadow-soft space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-black uppercase tracking-widest text-muted">Estimasi Beban Obat</span>
            <div class="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Icon icon={CreditCard} size={18} />
            </div>
          </div>
          <p class="text-2xl font-black text-main tabular-nums">Rp {totalExpense().toLocaleString('id-ID')}</p>
          <p class="text-xs font-bold text-amber-600 flex items-center gap-1">
            <Icon icon={ArrowDownRight} size={14} /> Dari {store.pharmacyTransactions().length} mutasi farmasi
          </p>
        </div>

        <div class="bg-emerald-700 text-white rounded-[2rem] p-6 shadow-glow card-texture space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-black uppercase tracking-widest text-emerald-100">Surplus Bersih</span>
            <div class="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Icon icon={Wallet} size={18} />
            </div>
          </div>
          <p class="text-2xl font-black tabular-nums">Rp {netProfit().toLocaleString('id-ID')}</p>
          <p class="text-xs font-bold text-emerald-100">Margin bersih {netMargin()}%</p>
        </div>
      </div>

      <FinancialCharts series={series()} paymentBreakdown={paymentBreakdown()} />
    </div>
  );
}

export default FinancialReports;
