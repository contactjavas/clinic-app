import { For, createMemo, createSignal } from 'solid-js';
import { ArrowLeft, Printer, Download } from 'lucide';
import { useNavigate } from '../services/router';
import { useClinicStore } from '../services/clinicStore';
import { downloadCsvFile } from '../services/exportService';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';

interface Lb1Row {
  code: string;
  name: string;
  c1: number;
  c2: number;
  c3: number;
  c4: number;
  total: number;
}

function calcAgeYears(dob: string | undefined, refDate: string): number {
  if (!dob) return 30;
  const birth = new Date(`${dob}T00:00:00`);
  const ref = new Date(`${refDate}T00:00:00`);
  if (Number.isNaN(birth.getTime()) || Number.isNaN(ref.getTime())) return 30;
  let age = ref.getFullYear() - birth.getFullYear();
  const m = ref.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < birth.getDate())) age -= 1;
  return Math.max(0, age);
}

function parseDiagnosis(raw: string): { code: string; name: string } {
  const match = /\(([A-Z]\d{2}(?:\.\d+)?)\)/i.exec(raw);
  if (match) {
    const code = match[1].toUpperCase();
    const name = raw.replace(match[0], '').trim() || raw;
    return { code, name };
  }
  return { code: 'UMUM', name: raw.trim() };
}

function formatMonthLabel(ym: string): string {
  const [year, month] = ym.split('-');
  const dt = new Date(Number(year), Math.max(0, Number(month) - 1), 1);
  if (Number.isNaN(dt.getTime())) return ym;
  return dt.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
}

export function PharmacyReport() {
  const navigate = useNavigate();
  const store = useClinicStore();
  const [selectedMonth, setSelectedMonth] = createSignal<string>('ALL');

  const availableMonths = createMemo(() => {
    const set = new Set<string>();
    for (const v of store.visits()) {
      if (v.date && v.date.length >= 7) set.add(v.date.slice(0, 7));
    }
    return Array.from(set).sort().reverse();
  });

  const periodLabel = createMemo(() =>
    selectedMonth() === 'ALL' ? 'Semua Periode Tercatat' : formatMonthLabel(selectedMonth())
  );

  const reportRows = createMemo<Lb1Row[]>(() => {
    const patientMap = new Map(store.patients().map((p) => [p.id, p]));
    const monthFilter = selectedMonth();
    const groups = new Map<string, Lb1Row>();

    for (const v of store.visits()) {
      if (monthFilter !== 'ALL' && !v.date.startsWith(monthFilter)) continue;
      const diag = (v.diagnosis || '').trim();
      if (!diag) continue;

      const parsed = parseDiagnosis(diag);
      const key = `${parsed.code}::${parsed.name.toLowerCase()}`;
      const existing = groups.get(key) ?? {
        code: parsed.code,
        name: parsed.name,
        c1: 0,
        c2: 0,
        c3: 0,
        c4: 0,
        total: 0,
      };
      const age = calcAgeYears(patientMap.get(v.patientId)?.dob, v.date);
      if (age <= 5) existing.c1 += 1;
      else if (age <= 18) existing.c2 += 1;
      else if (age <= 60) existing.c3 += 1;
      else existing.c4 += 1;
      existing.total += 1;
      groups.set(key, existing);
    }

    return Array.from(groups.values()).sort((a, b) => b.total - a.total);
  });

  const totals = createMemo(() =>
    reportRows().reduce(
      (acc, r) => ({
        c1: acc.c1 + r.c1,
        c2: acc.c2 + r.c2,
        c3: acc.c3 + r.c3,
        c4: acc.c4 + r.c4,
        total: acc.total + r.total,
      }),
      { c1: 0, c2: 0, c3: 0, c4: 0, total: 0 }
    )
  );

  const handleExportCsv = () => {
    const rows = reportRows();
    if (rows.length === 0) {
      showToast('Tidak ada data diagnosis untuk diekspor.', 'warning');
      return;
    }
    const ok = downloadCsvFile(
      `laporan-lb1-${selectedMonth() === 'ALL' ? 'semua' : selectedMonth()}.csv`,
      ['ICD-10', 'Nama Penyakit / Diagnosa', '0-5th', '6-18th', '19-60th', '>60th', 'Total'],
      rows.map((r) => [r.code, r.name, r.c1, r.c2, r.c3, r.c4, r.total])
    );
    if (ok) showToast('Laporan LB1 berhasil diunduh sebagai CSV.', 'success');
  };

  return (
    <div data-component="PharmacyReport" class="max-w-4xl mx-auto space-y-6 md:space-y-8 pb-20 print:p-0">
      <header class="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div class="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/pharmacy')}
            aria-label="Kembali ke farmasi"
            class="hidden lg:inline-flex p-3 rounded-2xl bg-surface border border-main text-main hover:bg-surface-hover transition-all shadow-soft active:scale-95"
          >
            <Icon icon={ArrowLeft} size={22} />
          </button>
          <div>
            <h1 class="text-xl sm:text-2xl font-black text-main tracking-tight">Laporan LB1</h1>
            <p class="text-xs sm:text-sm font-medium text-muted">
              Rekapitulasi data penyakit berbasis kunjungan SQLite.
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <select
            aria-label="Pilih periode bulan"
            value={selectedMonth()}
            onChange={(e) => setSelectedMonth(e.currentTarget.value)}
            class="px-3.5 py-2.5 bg-surface border border-main rounded-2xl text-xs font-bold text-main shadow-soft"
          >
            <option value="ALL">Semua Periode</option>
            <For each={availableMonths()}>
              {(ym) => <option value={ym}>{formatMonthLabel(ym)}</option>}
            </For>
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Cetak laporan"
            class="p-3 bg-emerald-500/10 text-emerald-600 rounded-2xl hover:bg-emerald-500/20 transition-colors"
          >
            <Icon icon={Printer} size={20} />
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            aria-label="Unduh laporan CSV"
            class="p-3 bg-surface border border-main text-muted hover:text-emerald-600 rounded-2xl hover:bg-surface-hover transition-colors"
          >
            <Icon icon={Download} size={20} />
          </button>
        </div>
      </header>

      <div class="bg-surface rounded-[2rem] md:rounded-[2.5rem] border border-main shadow-soft p-6 sm:p-10 md:p-14 print:p-0 print:border-none print:shadow-none animate-fade-in">
        <div class="text-center mb-10 space-y-2">
          <h2 class="text-lg sm:text-2xl font-black uppercase tracking-tight text-main">
            LAPORAN BULANAN DATA PENYAKIT (LB1)
          </h2>
          <div class="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-xs sm:text-sm font-black text-muted uppercase tracking-widest">
            <span>Klinik Aisiyah Moyudan</span>
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500/40" />
            <span>Sleman, Yogyakarta</span>
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500/40" />
            <span>{periodLabel()}</span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-xs">
            <thead>
              <tr class="bg-input border-y border-main">
                <th class="px-3 sm:px-5 py-4 text-left font-black uppercase tracking-widest text-muted w-24">
                  ICD-10
                </th>
                <th class="px-3 sm:px-5 py-4 text-left font-black uppercase tracking-widest text-muted">
                  Nama Penyakit / Diagnosa
                </th>
                <th class="px-3 py-4 text-center font-black uppercase tracking-widest text-muted">0-5th</th>
                <th class="px-3 py-4 text-center font-black uppercase tracking-widest text-muted">6-18th</th>
                <th class="px-3 py-4 text-center font-black uppercase tracking-widest text-muted">19-60th</th>
                <th class="px-3 py-4 text-center font-black uppercase tracking-widest text-muted">&gt;60th</th>
                <th class="px-3 py-4 text-center font-black uppercase tracking-widest text-muted">Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-main">
              <For
                each={reportRows()}
                fallback={
                  <tr>
                    <td colspan={7} class="px-6 py-10 text-center text-muted font-bold">
                      Belum ada diagnosis tercatat pada periode ini.
                    </td>
                  </tr>
                }
              >
                {(row) => (
                  <tr class="hover:bg-surface-hover/50 transition-colors">
                    <td class="px-3 sm:px-5 py-4 font-black text-emerald-600">{row.code}</td>
                    <td class="px-3 sm:px-5 py-4 font-bold text-main">{row.name}</td>
                    <td class="px-3 py-4 text-center font-bold text-muted tabular-nums">{row.c1}</td>
                    <td class="px-3 py-4 text-center font-bold text-muted tabular-nums">{row.c2}</td>
                    <td class="px-3 py-4 text-center font-bold text-muted tabular-nums">{row.c3}</td>
                    <td class="px-3 py-4 text-center font-bold text-muted tabular-nums">{row.c4}</td>
                    <td class="px-3 py-4 text-center font-black text-main bg-input/40 tabular-nums">
                      {row.total}
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
            <tfoot>
              <tr class="bg-emerald-600 text-white font-black text-[10px] uppercase tracking-[0.2em]">
                <td colspan={2} class="px-4 sm:px-6 py-4 text-right">
                  Total Kunjungan
                </td>
                <td class="px-3 py-4 text-center tabular-nums">{totals().c1}</td>
                <td class="px-3 py-4 text-center tabular-nums">{totals().c2}</td>
                <td class="px-3 py-4 text-center tabular-nums">{totals().c3}</td>
                <td class="px-3 py-4 text-center tabular-nums">{totals().c4}</td>
                <td class="px-3 py-4 text-center text-emerald-100 tabular-nums">{totals().total}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div class="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 gap-10 sm:gap-20 text-center">
          <div class="space-y-16">
            <p class="text-xs font-black uppercase tracking-widest text-muted">Mengetahui, Kepala Klinik</p>
            <div class="space-y-1">
              <p class="font-black text-main underline">dr. Ahmad Fauzi</p>
              <p class="text-[10px] font-bold text-muted">NIP. 198805202022031001</p>
            </div>
          </div>
          <div class="space-y-16">
            <p class="text-xs font-black uppercase tracking-widest text-muted">Penanggung Jawab Farmasi</p>
            <div class="space-y-1">
              <p class="font-black text-main underline">Nurul Hikmah, S.Farm., Apt.</p>
              <p class="text-[10px] font-bold text-muted">NIP. 199212122023012002</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PharmacyReport;
