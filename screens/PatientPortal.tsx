import { For, Show, createMemo, createSignal } from 'solid-js';
import { ArrowLeft, Calendar, CreditCard, Globe, HeartPulse, MapPin, Moon, Phone, ShieldCheck, Stethoscope, Sun } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { useNavigate } from '../services/router';
import { getTranslation, setLanguage, useLanguage } from '../services/i18nService';
import { toggleThemeMode, useIsDarkMode } from '../services/themeService';
import DigitalCardModal from '../components/patients/DigitalCardModal';
import HistoryChart, { type HistoryDataPoint } from '../components/medical-records/HistoryChart';
import Icon from '../components/common/Icon';
import MobileTopBar from '../components/common/MobileTopBar';

interface PatientPortalProps {
  patientId: string;
}

export function PatientPortal(props: PatientPortalProps) {
  const store = useClinicStore();
  const navigate = useNavigate();
  const lang = useLanguage();
  const isDark = useIsDarkMode();
  const [showCard, setShowCard] = createSignal(false);

  const patient = createMemo(
    () => store.patients().find((p) => p.id === props.patientId) ?? null
  );

  const patientVisits = createMemo(() =>
    store.visits().filter((v) => v.patientId === props.patientId)
  );

  const chartData = createMemo<HistoryDataPoint[]>(() => {
    const visits = patientVisits();
    if (visits.length === 0) {
      return [
        { date: 'Okt', weight: 62, systolic: 120, diastolic: 80, bloodSugar: 98, cholesterol: 185, uricAcid: 5.2 },
        { date: 'Nov', weight: 61, systolic: 118, diastolic: 78, bloodSugar: 94, cholesterol: 178, uricAcid: 4.9 },
      ];
    }
    return visits.map((v) => {
      const [sys, dia] = (v.vitals?.bloodPressure || '120/80').split('/').map(Number);
      return {
        date: v.date,
        weight: v.vitals?.weight ?? 62,
        systolic: Number.isFinite(sys) ? sys : 120,
        diastolic: Number.isFinite(dia) ? dia : 80,
        bloodSugar: v.labResults?.bloodSugar ?? 102,
        cholesterol: v.labResults?.cholesterol ?? 182,
        uricAcid: v.labResults?.uricAcid ?? 5.1,
      };
    });
  });

  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(lang(), key);

  const calcAge = (dob: string) => {
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return '-';
    const diff = Date.now() - birth.getTime();
    return `${Math.max(0, Math.floor(diff / (365.25 * 24 * 3600 * 1000)))} th`;
  };

  return (
    <div data-component="PatientPortal" class="min-h-screen bg-app text-main animate-fade-in">
      <MobileTopBar
        class="lg:hidden"
        title={patient()?.name ?? t('patient_portal')}
        subtitle={t('patient_portal')}
        onBack={() => navigate('/patients')}
        backLabel="Kembali ke daftar pasien"
        rightSlot={
          <>
            <button
              type="button"
              onClick={() => setLanguage(lang() === 'id' ? 'jv' : 'id')}
              aria-label="Ganti bahasa portal"
              class="h-10 px-2.5 rounded-xl bg-input border border-main text-main text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 hover:bg-surface-hover active:scale-95 transition-all"
            >
              <Icon icon={Globe} size={15} class="text-emerald-600" />
              <span>{lang() === 'id' ? 'ID' : 'JV'}</span>
            </button>
            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label="Ganti tema tampilan"
              class="w-10 h-10 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover active:scale-95 transition-all"
            >
              <Icon icon={isDark() ? Sun : Moon} size={18} />
            </button>
          </>
        }
      />

      <div class="p-3 sm:p-6 md:p-8 max-w-6xl mx-auto space-y-6">
        <div class="hidden lg:flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/patients')}
            class="px-4 py-2.5 bg-surface border border-main rounded-2xl text-xs font-black uppercase tracking-widest text-main shadow-soft inline-flex items-center gap-2 hover:border-emerald-500"
          >
            <Icon icon={ArrowLeft} size={15} /> {t('back')}
          </button>

          <button
            type="button"
            onClick={() => setLanguage(lang() === 'id' ? 'jv' : 'id')}
            class="px-4 py-2.5 bg-surface border border-main rounded-2xl text-xs font-black text-main shadow-soft inline-flex items-center gap-2"
          >
            <Icon icon={Globe} size={15} class="text-emerald-600" />
            {lang() === 'id' ? 'Bahasa Indonesia' : 'Basa Jawa'}
          </button>
        </div>

        <Show
        when={patient()}
        fallback={
          <div class="bg-surface border border-main rounded-[2rem] p-12 text-center space-y-4 shadow-soft">
            <p class="text-xl font-black text-main">{t('not_found')}</p>
            <button
              type="button"
              onClick={() => navigate('/patients')}
              class="px-6 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest"
            >
              {t('back')}
            </button>
          </div>
        }
      >
        {(p) => (
          <>
            <div class="bg-emerald-700 text-white rounded-[2.5rem] p-6 sm:p-8 shadow-glow card-texture flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div class="space-y-2">
                <p class="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-100">
                  {t('welcome')} &bull; {t('patient_portal')}
                </p>
                <h1 class="text-2xl sm:text-3xl font-black tracking-tight">{p().name}</h1>
                <div class="flex flex-wrap items-center gap-4 text-xs font-bold text-emerald-100">
                  <span class="inline-flex items-center gap-1.5">
                    <Icon icon={Phone} size={14} /> {p().phone}
                  </span>
                  <span class="inline-flex items-center gap-1.5">
                    <Icon icon={MapPin} size={14} /> {p().address}
                  </span>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-3">
                <div class="px-4 py-3 bg-white/15 rounded-2xl text-center">
                  <p class="text-[10px] font-black uppercase text-emerald-100">{t('age')}</p>
                  <p class="text-base font-black">{calcAge(p().dob)}</p>
                </div>
                <div class="px-4 py-3 bg-white/15 rounded-2xl text-center">
                  <p class="text-[10px] font-black uppercase text-emerald-100">BPJS</p>
                  <p class="text-base font-black">{p().bpjsNumber ? 'Aktif' : 'Umum'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCard(true)}
                  class="px-5 py-3.5 bg-white text-emerald-800 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-50"
                >
                  <Icon icon={CreditCard} size={16} /> {t('digital_card')}
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div class="lg:col-span-7 space-y-5">
                <HistoryChart data={chartData()} />
              </div>

              <div class="lg:col-span-5 bg-surface border border-main rounded-[2rem] p-6 shadow-soft space-y-4">
                <h2 class="text-sm font-black uppercase tracking-widest text-muted flex items-center gap-2">
                  <Icon icon={Stethoscope} size={16} class="text-emerald-600" /> {t('visit_history')}
                </h2>

                <div class="space-y-3">
                  <For
                    each={patientVisits()}
                    fallback={
                      <p class="text-xs font-bold text-muted py-8 text-center">
                        Belum ada riwayat kunjungan tercatat.
                      </p>
                    }
                  >
                    {(visit) => (
                      <div class="p-4 rounded-2xl bg-input border border-main space-y-2">
                        <div class="flex items-center justify-between text-xs font-black">
                          <span class="text-emerald-600 flex items-center gap-1.5">
                            <Icon icon={Calendar} size={13} /> {visit.date}
                          </span>
                          <span class="px-2.5 py-0.5 rounded-lg bg-surface border border-main text-[10px] uppercase text-main">
                            {visit.status}
                          </span>
                        </div>
                        <p class="text-sm font-black text-main">{visit.diagnosis || 'Pemeriksaan Klinis'}</p>
                        <p class="text-xs font-medium text-muted">{visit.symptoms || 'Kontrol kesehatan rutin'}</p>
                        <Show when={visit.vitals?.bloodPressure}>
                          <div class="flex items-center gap-3 pt-1 text-[11px] font-bold text-muted">
                            <span class="inline-flex items-center gap-1 text-emerald-600">
                              <Icon icon={HeartPulse} size={12} /> TD: {visit.vitals?.bloodPressure}
                            </span>
                            <span class="inline-flex items-center gap-1">
                              <Icon icon={ShieldCheck} size={12} /> {visit.paymentType}
                            </span>
                          </div>
                        </Show>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </div>

            <Show when={showCard()}>
              <DigitalCardModal patient={p()} onClose={() => setShowCard(false)} />
            </Show>
          </>
        )}
        </Show>
      </div>
    </div>
  );
}

export default PatientPortal;
