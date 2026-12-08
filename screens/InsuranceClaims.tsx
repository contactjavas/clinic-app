import { For, createMemo, createSignal } from 'solid-js';
import { AlertCircle, CheckCircle2, Clock, FileCheck, Search, ShieldCheck } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { PaymentType, VisitStatus, type ClaimStatus } from '../types';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';

export function InsuranceClaims() {
  const store = useClinicStore();
  const [search, setSearch] = createSignal('');
  const [statusFilter, setStatusFilter] = createSignal<'ALL' | ClaimStatus>('ALL');
  const [savingId, setSavingId] = createSignal<string | null>(null);

  const patientMap = createMemo(() => {
    const m = new Map<string, { name: string; bpjs?: string }>();
    for (const p of store.patients()) m.set(p.id, { name: p.name, bpjs: p.bpjsNumber });
    return m;
  });

  const billMap = createMemo(() => {
    const m = new Map<string, number>();
    for (const b of store.bills()) m.set(b.visitId, b.subtotal);
    return m;
  });

  const persistedClaimMap = createMemo(() => {
    const m = new Map<string, { id: string; status: ClaimStatus; amount: number }>();
    for (const c of store.insuranceClaims()) {
      m.set(c.visitId, { id: c.id, status: c.status, amount: c.amount });
    }
    return m;
  });

  const claims = createMemo(() => {
    const meds = store.medicines();
    const bills = billMap();
    const saved = persistedClaimMap();

    return store.visits().map((v) => {
      const p = patientMap().get(v.patientId);
      const existing = saved.get(v.id);
      const medTotal = (v.prescription ?? []).reduce((sum, ref) => {
        const med = meds.find((m) => m.id === ref || m.name.toLowerCase() === ref.toLowerCase());
        return sum + (med?.price ?? 0);
      }, 0);
      const computedAmount =
        bills.get(v.id) ?? 10000 + (v.paymentType === PaymentType.BPJS ? 0 : 50000) + medTotal;
      const defaultStatus: ClaimStatus =
        v.status === VisitStatus.DONE
          ? 'APPROVED'
          : v.status === VisitStatus.BILLING
            ? 'SUBMITTED'
            : 'PENDING';

      return {
        id: existing?.id ?? `CLM-${v.id.toUpperCase()}`,
        visitId: v.id,
        patientName: p?.name ?? 'Pasien',
        bpjsNumber: p?.bpjs || 'Non-BPJS / Asuransi Swasta',
        paymentType: v.paymentType,
        diagnosis: v.diagnosis || 'Pemeriksaan Umum',
        date: v.date,
        amount: existing ? existing.amount : computedAmount,
        status: existing?.status ?? defaultStatus,
      };
    });
  });

  const filteredClaims = createMemo(() => {
    const q = search().trim().toLowerCase();
    return claims().filter((c) => {
      const matchStatus = statusFilter() === 'ALL' || c.status === statusFilter();
      const matchQ =
        !q ||
        c.patientName.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.diagnosis.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  });

  const totals = createMemo(() => {
    const list = claims();
    return {
      totalAmount: list.reduce((sum, c) => sum + c.amount, 0),
      approvedCount: list.filter((c) => c.status === 'APPROVED').length,
      pendingCount: list.filter((c) => c.status !== 'APPROVED').length,
    };
  });

  const updateClaimStatus = async (visitId: string, claimId: string, amount: number, next: ClaimStatus) => {
    if (savingId()) return;
    setSavingId(visitId);
    try {
      await store.upsertInsuranceClaim({ visitId, status: next, amount });
      await store.logAction(
        'UPDATE_CLAIM',
        'insurance-claims',
        `Status klaim ${claimId} (Rp ${amount.toLocaleString('id-ID')}) diubah menjadi ${next}`
      );
      showToast(`Klaim ${claimId} tersimpan dengan status ${next}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui klaim.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div data-component="InsuranceClaims" class="space-y-6 animate-fade-in">
      <div>
        <h1 class="text-2xl sm:text-3xl font-black text-main tracking-tight">Klaim BPJS &amp; Asuransi</h1>
        <p class="text-sm text-muted font-medium mt-1">
          Pelacakan verifikasi klaim INA-CBG / P-Care tersimpan di SQLite berdasarkan nilai kunjungan nyata.
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-surface border border-main rounded-[2rem] p-5 shadow-soft">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted">Total Nilai Klaim</p>
          <p class="text-2xl font-black text-main mt-2">Rp {totals().totalAmount.toLocaleString('id-ID')}</p>
        </div>
        <div class="bg-surface border border-main rounded-[2rem] p-5 shadow-soft">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted">Disetujui</p>
          <p class="text-2xl font-black text-emerald-600 mt-2">{totals().approvedCount} Klaim</p>
        </div>
        <div class="bg-surface border border-main rounded-[2rem] p-5 shadow-soft">
          <p class="text-[10px] font-black uppercase tracking-widest text-muted">Dalam Proses / Pending</p>
          <p class="text-2xl font-black text-amber-600 mt-2">{totals().pendingCount} Klaim</p>
        </div>
      </div>

      <div class="bg-surface border border-main rounded-[2rem] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between shadow-soft">
        <div class="relative flex-1">
          <Icon icon={Search} size={18} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={search()}
            onInput={(e) => setSearch(e.currentTarget.value)}
            placeholder="Cari no. klaim, pasien, atau diagnosis..."
            class="w-full pl-11 pr-4 py-2.5 bg-input border border-main rounded-2xl text-sm font-semibold text-main focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div class="flex bg-input p-1 rounded-2xl border border-main overflow-x-auto">
          <For each={['ALL', 'PENDING', 'SUBMITTED', 'APPROVED'] as const}>
            {(tab) => (
              <button
                type="button"
                onClick={() => setStatusFilter(tab)}
                class={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${
                  statusFilter() === tab ? 'bg-surface text-emerald-600 shadow-soft border border-main' : 'text-muted'
                }`}
              >
                {tab}
              </button>
            )}
          </For>
        </div>
      </div>

      <div class="space-y-3">
        <For
          each={filteredClaims()}
          fallback={
            <div class="bg-surface border border-main rounded-[2rem] p-12 text-center text-muted font-bold">
              Tidak ada data klaim ditemukan.
            </div>
          }
        >
          {(claim) => (
            <div class="bg-surface border border-main rounded-[2rem] p-5 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-black text-emerald-600">{claim.id}</span>
                  <span class="px-2.5 py-0.5 rounded-lg bg-input border border-main text-[10px] font-black uppercase text-muted">
                    {claim.paymentType}
                  </span>
                  <span class="text-xs font-bold text-muted">{claim.date}</span>
                </div>
                <h3 class="text-base font-black text-main">{claim.patientName}</h3>
                <p class="text-xs font-semibold text-muted">
                  {claim.diagnosis} &bull; {claim.bpjsNumber}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-3 justify-between md:justify-end">
                <p class="text-base font-black text-main">Rp {claim.amount.toLocaleString('id-ID')}</p>
                <span
                  class={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5 ${
                    claim.status === 'APPROVED'
                      ? 'bg-emerald-500/10 text-emerald-600'
                      : claim.status === 'SUBMITTED'
                        ? 'bg-sky-500/10 text-sky-600'
                        : 'bg-amber-500/10 text-amber-600'
                  }`}
                >
                  <Icon
                    icon={claim.status === 'APPROVED' ? CheckCircle2 : claim.status === 'SUBMITTED' ? Clock : AlertCircle}
                    size={13}
                  />
                  {claim.status}
                </span>

                {claim.status !== 'APPROVED' && (
                  <button
                    type="button"
                    disabled={savingId() === claim.visitId}
                    onClick={() =>
                      updateClaimStatus(
                        claim.visitId,
                        claim.id,
                        claim.amount,
                        claim.status === 'PENDING' ? 'SUBMITTED' : 'APPROVED'
                      )
                    }
                    class="px-4 py-2 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Icon icon={claim.status === 'PENDING' ? FileCheck : ShieldCheck} size={13} />
                    {claim.status === 'PENDING' ? 'Ajukan Klaim' : 'Verifikasi'}
                  </button>
                )}
              </div>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export default InsuranceClaims;
