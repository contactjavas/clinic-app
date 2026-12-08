import { For, Show, createMemo, createSignal } from 'solid-js';
import {
  Search,
  AlertCircle,
  ShieldCheck,
  Fingerprint,
  Clock,
  Scan,
  Loader2,
} from 'lucide';
import { lookupBpjsParticipantFn } from '../server/bpjsFunctions';
import { useClinicStore } from '../services/clinicStore';
import { getTranslation, useLanguage } from '../services/i18nService';
import BiometricAuth, { type BiometricPatientData } from '../components/bpjs/BiometricAuth';
import BpjsHistoryModal from '../components/bpjs/BpjsHistoryModal';
import BpjsParticipantCard from '../components/bpjs/BpjsParticipantCard';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';

const SECURITY_CARDS = [
  { icon: Fingerprint, title: 'Adapter Server Aman', desc: 'Kredensial BPJS disimpan eksklusif di environment server.' },
  { icon: Clock, title: 'V-Claim + Sandbox', desc: 'Otomatis bridging live saat kunci tersedia, atau Sandbox SQLite.' },
  { icon: ShieldCheck, title: 'Persistensi SEP', desc: 'Antrian BPJS dan SEP langsung tersimpan di database klinik.' },
];

export function BpjsIntegration() {
  const store = useClinicStore();
  const lang = useLanguage();
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(lang(), key);

  const [nik, setNik] = createSignal('');
  const [loading, setLoading] = createSignal(false);
  const [registering, setRegistering] = createSignal(false);
  const [issuingSep, setIssuingSep] = createSignal(false);
  const [result, setResult] = createSignal<BiometricPatientData | null>(null);
  const [lastVisitId, setLastVisitId] = createSignal<string | undefined>(undefined);
  const [error, setError] = createSignal('');
  const [isBioOpen, setIsBioOpen] = createSignal(false);
  const [isHistoryOpen, setIsHistoryOpen] = createSignal(false);

  const validate = (val: string) => {
    if (!val) return '';
    if (!/^\d+$/.test(val)) return 'Hanya boleh berisi angka';
    if (val.length > 0 && val.length < 13) return 'Minimal 13 digit (BPJS) atau 16 digit (NIK)';
    return '';
  };

  const handleInputChange = (val: string) => {
    setNik(val);
    setError(validate(val));
  };

  const isValidInput = createMemo(() => nik().length >= 13 && !error());

  const participantSeps = createMemo(() => {
    const res = result();
    if (!res) return store.bpjsSeps();
    return store
      .bpjsSeps()
      .filter((s) => s.bpjsNumber === res.insuranceNumber || (res.nik && s.nik === res.nik));
  });

  const checkStatus = async () => {
    if (!isValidInput() || loading()) return;
    setLoading(true);
    setResult(null);
    setLastVisitId(undefined);
    try {
      const data = await lookupBpjsParticipantFn(nik());
      setResult(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memeriksa status BPJS.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerified = (data: BiometricPatientData) => {
    setResult(data);
    setNik(data.insuranceNumber);
    setError('');
    setLastVisitId(undefined);
  };

  const handleRegisterQueue = async () => {
    const res = result();
    if (!res || registering()) return;
    setRegistering(true);
    try {
      const created = await store.registerBpjsQueue({
        name: res.name,
        bpjsNumber: res.insuranceNumber,
        nik: res.nik,
        doctorId: store.doctors()[0]?.id,
        branchId: store.branches()[0]?.id,
      });
      setLastVisitId(created.visit.id);
      showToast(
        `Antrian BPJS ${created.visit.queueNumber} untuk ${created.patient.name} tersimpan di SQLite!`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mendaftarkan antrian BPJS.', 'error');
    } finally {
      setRegistering(false);
    }
  };

  const handleIssueSep = async () => {
    const res = result();
    if (!res || issuingSep()) return;
    setIssuingSep(true);
    try {
      const sep = await store.issueBpjsSep({
        visitId: lastVisitId(),
        patientId: res.patientId,
        patientName: res.name,
        bpjsNumber: res.insuranceNumber,
        nik: res.nik,
        poli: 'Poli Umum',
        diagnosis: 'Z00 - Pemeriksaan Umum FKTP',
      });
      showToast(`SEP ${sep.sepNumber} (${sep.mode}) berhasil diterbitkan dan disimpan.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menerbitkan SEP.', 'error');
    } finally {
      setIssuingSep(false);
    }
  };

  return (
    <div data-component="BpjsIntegration" class="max-w-4xl mx-auto space-y-8 md:space-y-10 pb-20">
      <div class="text-center space-y-3">
        <div class="w-20 h-20 bg-emerald-500/10 rounded-[2rem] flex items-center justify-center mx-auto mb-4 shadow-soft transition-colors">
          <Icon icon={ShieldCheck} size={40} class="text-emerald-600" />
        </div>
        <h1 class="text-3xl sm:text-4xl font-black text-main tracking-tight">{t('bpjs_title')}</h1>
        <p class="text-muted font-medium max-w-lg mx-auto leading-relaxed">{t('bpjs_subtitle')}</p>
      </div>

      <div class="bg-surface p-6 sm:p-8 md:p-12 rounded-[3rem] border border-main shadow-soft relative overflow-hidden group transition-colors">
        <div class="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:scale-110 transition-transform duration-1000 pointer-events-none">
          <Icon icon={Fingerprint} size={160} class="text-main" />
        </div>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <label class="block text-[11px] font-black text-muted uppercase tracking-[0.2em]">
            Cek Validitas Peserta (NIK / No. Kartu)
          </label>
          <button
            type="button"
            onClick={() => setIsBioOpen(true)}
            class="flex items-center justify-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all border border-emerald-500/20"
          >
            <Icon icon={Scan} size={14} /> Otentikasi Biometrik
          </button>
        </div>

        <div class="flex flex-col md:flex-row gap-4 relative z-10">
          <div class="relative flex-1">
            <input
              type="text"
              placeholder="Masukkan 16 digit NIK atau 13 digit No. Kartu BPJS..."
              class={`w-full px-6 py-5 rounded-2xl border-2 transition-all text-base sm:text-lg font-black tracking-tight placeholder:text-muted/30 text-main focus:outline-none ${
                error()
                  ? 'border-rose-500 bg-rose-50/20'
                  : 'border-transparent bg-input focus:border-emerald-500 focus:bg-surface'
              }`}
              value={nik()}
              onInput={(e) => handleInputChange(e.currentTarget.value)}
            />
            <Show when={error()}>
              <p class="mt-2 text-[10px] font-bold text-rose-500 flex items-center gap-1">
                <Icon icon={AlertCircle} size={10} /> {error()}
              </p>
            </Show>
          </div>
          <button
            type="button"
            onClick={() => void checkStatus()}
            disabled={loading() || !isValidInput()}
            class={`px-10 py-5 rounded-2xl font-black text-sm flex items-center justify-center gap-3 transition-all shadow-glow disabled:opacity-50 disabled:shadow-none active:scale-[0.98] ${
              isValidInput()
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-input text-muted cursor-not-allowed'
            }`}
          >
            <Show when={!loading()} fallback={<Icon icon={Loader2} size={20} class="animate-spin" />}>
              <Icon icon={Search} size={20} /> Periksa
            </Show>
          </button>
        </div>

        <Show when={result()}>
          {(res) => (
            <BpjsParticipantCard
              participant={res()}
              sepCount={participantSeps().length}
              registering={registering()}
              issuingSep={issuingSep()}
              onOpenHistory={() => setIsHistoryOpen(true)}
              onRegisterQueue={() => void handleRegisterQueue()}
              onIssueSep={() => void handleIssueSep()}
            />
          )}
        </Show>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <For each={SECURITY_CARDS}>
          {(item) => (
            <div class="bg-input p-6 rounded-[2rem] border border-main flex flex-col items-center text-center gap-3 transition-colors">
              <div class="w-10 h-10 rounded-xl bg-surface border border-main flex items-center justify-center text-emerald-600 shadow-soft mb-1">
                <Icon icon={item.icon} size={20} />
              </div>
              <h4 class="font-black text-xs uppercase tracking-widest text-main">{item.title}</h4>
              <p class="text-[11px] text-muted font-medium leading-relaxed">{item.desc}</p>
            </div>
          )}
        </For>
      </div>

      <BiometricAuth
        isOpen={isBioOpen()}
        initialIdentifier={nik()}
        onClose={() => setIsBioOpen(false)}
        onVerified={handleVerified}
      />

      <BpjsHistoryModal
        isOpen={isHistoryOpen()}
        participantName={result()?.name ?? 'Peserta BPJS'}
        bpjsNumber={result()?.insuranceNumber ?? '-'}
        seps={participantSeps()}
        onClose={() => setIsHistoryOpen(false)}
      />
    </div>
  );
}

export default BpjsIntegration;
