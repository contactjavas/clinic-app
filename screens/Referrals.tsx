import { For, Show, createMemo, createSignal } from 'solid-js';
import { Building2, CheckCircle2, FileText, Plus, Printer, Send, Stethoscope, User } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';

const HOSPITALS = [
  'RS PKU Muhammadiyah Gamping',
  'RSUD Sleman',
  'RSUP Dr. Sardjito Yogyakarta',
  'RS JIH Yogyakarta',
];

const DEPARTMENTS = [
  'Poli Penyakit Dalam',
  'Poli Bedah Umum',
  'Poli Jantung & Pembuluh Darah',
  'Poli Saraf',
  'Poli Anak',
];

export function Referrals() {
  const store = useClinicStore();
  const [patientId, setPatientId] = createSignal('');
  const [doctorId, setDoctorId] = createSignal('');
  const [hospital, setHospital] = createSignal(HOSPITALS[0]);
  const [department, setDepartment] = createSignal(DEPARTMENTS[0]);
  const [diagnosis, setDiagnosis] = createSignal('Hipertensi Esensial tidak terkontrol (I10)');
  const [notes, setNotes] = createSignal('Mohon evaluasi lanjutan dan penyesuaian terapi spesialistik.');
  const [selectedId, setSelectedId] = createSignal<string>('');
  const [saving, setSaving] = createSignal(false);

  const referrals = createMemo(() => store.referrals());

  const activeLetter = createMemo(() => {
    const list = referrals();
    const id = selectedId();
    return (id ? list.find((r) => r.id === id) : undefined) ?? list[0] ?? null;
  });

  const handleCreateReferral = async (e: SubmitEvent) => {
    e.preventDefault();
    if (saving()) return;
    const patient = store.patients().find((p) => p.id === (patientId() || store.patients()[0]?.id));
    const doctor = store.doctors().find((d) => d.id === (doctorId() || store.doctors()[0]?.id));
    if (!patient) {
      showToast('Pilih pasien terlebih dahulu.', 'error');
      return;
    }

    setSaving(true);
    try {
      const created = await store.createReferral({
        patientId: patient.id,
        patientName: patient.name,
        nik: patient.nik,
        bpjsNumber: patient.bpjsNumber,
        doctorId: doctor?.id,
        doctorName: doctor?.name || 'dr. Ahmad Fauzi',
        hospital: hospital(),
        department: department(),
        diagnosis: diagnosis().trim() || 'Observasi Klinis',
        notes: notes().trim(),
        date: new Date().toISOString().split('T')[0],
      });
      setSelectedId(created.id);
      await store.logAction(
        'CREATE_REFERRAL',
        'referrals',
        `Surat rujukan ${created.id} untuk ${patient.name} ke ${created.hospital}`
      );
      showToast(`Surat rujukan ${created.id} berhasil disimpan.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan surat rujukan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-component="Referrals" class="space-y-6 animate-fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-main tracking-tight">Rujukan Faskes Lanjutan</h1>
          <p class="text-sm text-muted font-medium mt-1">Buat, pratinjau, dan cetak surat rujukan RS / BPJS FKTP.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={!activeLetter()}
          class="px-5 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Icon icon={Printer} size={16} /> Cetak Surat Rujukan
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreateReferral}
          class="lg:col-span-5 bg-surface border border-main rounded-[2rem] p-6 shadow-soft space-y-4 print:hidden"
        >
          <h2 class="text-sm font-black uppercase tracking-widest text-muted flex items-center gap-2">
            <Icon icon={Plus} size={16} class="text-emerald-600" /> Terbitkan Rujukan Baru
          </h2>

          <div>
            <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Pasien</label>
            <select
              value={patientId() || store.patients()[0]?.id || ''}
              onChange={(e) => setPatientId(e.currentTarget.value)}
              class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
            >
              <For each={store.patients()}>
                {(p) => <option value={p.id}>{p.name} — {p.nik}</option>}
              </For>
            </select>
          </div>

          <div>
            <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Dokter Pengirim</label>
            <select
              value={doctorId() || store.doctors()[0]?.id || ''}
              onChange={(e) => setDoctorId(e.currentTarget.value)}
              class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
            >
              <For each={store.doctors()}>
                {(d) => <option value={d.id}>{d.name}</option>}
              </For>
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Rumah Sakit Tujuan</label>
              <select
                value={hospital()}
                onChange={(e) => setHospital(e.currentTarget.value)}
                class="w-full px-3.5 py-3 bg-input border border-main rounded-2xl text-xs font-bold text-main"
              >
                <For each={HOSPITALS}>{(h) => <option value={h}>{h}</option>}</For>
              </select>
            </div>
            <div>
              <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Poli Tujuan</label>
              <select
                value={department()}
                onChange={(e) => setDepartment(e.currentTarget.value)}
                class="w-full px-3.5 py-3 bg-input border border-main rounded-2xl text-xs font-bold text-main"
              >
                <For each={DEPARTMENTS}>{(d) => <option value={d}>{d}</option>}</For>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Diagnosis Kerja (ICD-10)</label>
            <input
              type="text"
              required
              value={diagnosis()}
              onInput={(e) => setDiagnosis(e.currentTarget.value)}
              class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main"
            />
          </div>

          <div>
            <label class="block text-xs font-black uppercase tracking-wider text-muted mb-1">Alasan &amp; Catatan Klinis</label>
            <textarea
              rows={3}
              value={notes()}
              onInput={(e) => setNotes(e.currentTarget.value)}
              class="w-full px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving()}
            class="w-full py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow flex items-center justify-center gap-2 hover:bg-emerald-700 disabled:opacity-50"
          >
            <Icon icon={Send} size={16} /> {saving() ? 'Menyimpan...' : 'Terbitkan Surat Rujukan'}
          </button>
        </form>

        <div class="lg:col-span-7 space-y-5">
          <Show when={activeLetter()}>
            {(letter) => (
              <div class="bg-surface border border-main rounded-[2rem] p-6 sm:p-8 shadow-soft space-y-6">
                <div class="flex flex-wrap items-start justify-between gap-4 border-b border-main pb-5">
                  <div>
                    <p class="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-600">
                      Klinik Pratama Aisiyah Moyudan
                    </p>
                    <h3 class="text-xl font-black text-main mt-1">SURAT RUJUKAN FKTP</h3>
                    <p class="text-xs font-bold text-muted">No. {letter().id} &bull; {letter().date}</p>
                  </div>
                  <span class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest">
                    <Icon icon={CheckCircle2} size={13} /> Tersimpan
                  </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div class="p-4 rounded-2xl bg-input border border-main space-y-1">
                    <p class="text-[10px] font-black uppercase tracking-widest text-muted flex items-center gap-1">
                      <Icon icon={User} size={12} /> Identitas Pasien
                    </p>
                    <p class="font-black text-main">{letter().patientName}</p>
                    <p class="text-xs text-muted font-semibold">NIK: {letter().nik}</p>
                    <p class="text-xs text-emerald-600 font-bold">
                      BPJS: {letter().bpjsNumber || 'Pasien Umum'}
                    </p>
                  </div>
                  <div class="p-4 rounded-2xl bg-input border border-main space-y-1">
                    <p class="text-[10px] font-black uppercase tracking-widest text-muted flex items-center gap-1">
                      <Icon icon={Building2} size={12} /> Tujuan Rujukan
                    </p>
                    <p class="font-black text-main">{letter().hospital}</p>
                    <p class="text-xs font-bold text-emerald-600">{letter().department}</p>
                  </div>
                </div>

                <div class="p-5 rounded-2xl bg-input border border-main space-y-2">
                  <p class="text-[10px] font-black uppercase tracking-widest text-muted flex items-center gap-1">
                    <Icon icon={Stethoscope} size={12} /> Resume Medis
                  </p>
                  <p class="text-sm font-black text-main">Diagnosis: {letter().diagnosis}</p>
                  <p class="text-xs font-medium text-muted leading-relaxed">{letter().notes}</p>
                </div>

                <div class="flex items-center justify-between pt-2 text-xs font-bold text-muted">
                  <span>Moyudan, Sleman</span>
                  <span class="text-main font-black">{letter().doctorName}</span>
                </div>
              </div>
            )}
          </Show>

          <div class="bg-surface border border-main rounded-[2rem] p-5 shadow-soft space-y-3 print:hidden">
            <h3 class="text-xs font-black uppercase tracking-widest text-muted flex items-center gap-2">
              <Icon icon={FileText} size={14} class="text-emerald-600" /> Riwayat Rujukan ({referrals().length})
            </h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <For
                each={referrals()}
                fallback={<p class="text-xs text-muted font-semibold col-span-2 py-4 text-center">Belum ada surat rujukan tersimpan.</p>}
              >
                {(item) => (
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    class={`p-3.5 rounded-2xl border text-left transition-all ${
                      activeLetter()?.id === item.id
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-input border-main hover:border-emerald-500/30'
                    }`}
                  >
                    <p class="text-xs font-black text-main truncate">{item.patientName}</p>
                    <p class="text-[11px] font-bold text-muted truncate">{item.hospital}</p>
                    <p class="text-[10px] font-black text-emerald-600 mt-1">{item.id} &bull; {item.date}</p>
                  </button>
                )}
              </For>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Referrals;
