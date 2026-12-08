import { Show, createMemo, createSignal } from 'solid-js';
import { Loader2, BarChart2, ShieldAlert, ClipboardList } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { clearAppBarOverride, setAppBarOverride } from '../services/appBarService';
import {
  getHealthInsights,
  getPatientRiskScore,
  type RiskAssessment,
  type ScribeSummary,
} from '../services/geminiService';
import { VisitStatus, type LabResults } from '../types';
import RecordSidebar, { type EnrichedVisit } from '../components/medical-records/RecordSidebar';
import RecordDetail from '../components/medical-records/RecordDetail';
import { showToast } from '../services/toastService';
import { notifyPharmacySync } from '../services/storageSyncService';
import Icon from '../components/common/Icon';

export function MedicalRecords() {
  const store = useClinicStore();
  const initialVisit = store.visits()[4] ?? store.visits()[0] ?? null;

  const [searchTerm, setSearchTerm] = createSignal('');
  const [selectedVisitId, setSelectedVisitId] = createSignal<string | null>(initialVisit?.id ?? null);
  const [viewMode, setViewMode] = createSignal<'LIST' | 'DETAIL'>('LIST');
  const [isUpdating, setIsUpdating] = createSignal(false);
  const [showAdvancedAnalytics, setShowAdvancedAnalytics] = createSignal(false);

  const [riskData, setRiskData] = createSignal<RiskAssessment | null>(null);
  const [isRiskLoading, setIsRiskLoading] = createSignal(false);
  const [insight, setInsight] = createSignal<string | null>(null);
  const [isInsightLoading, setIsInsightLoading] = createSignal(false);

  const [symptomsText, setSymptomsText] = createSignal(initialVisit?.symptoms || '');
  const [diagnosisText, setDiagnosisText] = createSignal(initialVisit?.diagnosis || '');
  const [currentPrescription, setCurrentPrescription] = createSignal<string[]>(
    initialVisit?.prescription || []
  );
  const [labData, setLabData] = createSignal<LabResults>(initialVisit?.labResults || {});
  const [doctorSignature, setDoctorSignature] = createSignal<string | null>(
    initialVisit?.signature || null
  );

  const visits = createMemo<EnrichedVisit[]>(() => {
    const q = searchTerm().trim().toLowerCase();
    const patients = store.patients();
    const doctors = store.doctors();

    return store
      .visits()
      .map((v) => ({
        ...v,
        patient: patients.find((p) => p.id === v.patientId),
        doctor: doctors.find((d) => d.id === v.doctorId),
      }))
      .filter(
        (v) =>
          !q ||
          (v.patient?.name ?? '').toLowerCase().includes(q) ||
          (v.diagnosis ?? '').toLowerCase().includes(q)
      );
  });

  const selectedVisit = createMemo(
    () => visits().find((v) => v.id === selectedVisitId()) ?? null
  );

  const analyticData = createMemo(() => {
    const current = selectedVisit();
    if (!current) return [];
    return store
      .visits()
      .filter((v) => v.patientId === current.patientId && v.labResults)
      .map((v) => ({
        date: v.date,
        bloodSugar: v.labResults?.bloodSugar || 0,
        cholesterol: v.labResults?.cholesterol || 0,
        uricAcid: v.labResults?.uricAcid || 0,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  });

  const exitDetailMode = () => {
    setViewMode('LIST');
    clearAppBarOverride('/medical-records');
  };

  const handleSelectVisit = (id: string) => {
    setSelectedVisitId(id);
    const nextVisit = visits().find((v) => v.id === id);
    if (nextVisit) {
      setSymptomsText(nextVisit.symptoms || '');
      setDiagnosisText(nextVisit.diagnosis || '');
      setCurrentPrescription(nextVisit.prescription || []);
      setLabData(nextVisit.labResults || {});
      setDoctorSignature(nextVisit.signature || null);
      setRiskData(null);
      setInsight(null);
      void store.logAction(
        'VIEW',
        'Medical Record',
        `Melihat rekam medis pasien: ${nextVisit.patient?.name ?? id}`
      );
    }
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setViewMode('DETAIL');
      setAppBarOverride({
        pathname: '/medical-records',
        title: nextVisit?.patient?.name ?? 'Detail Rekam Medis',
        subtitle: 'Rekam Medis',
        backLabel: 'Kembali ke daftar pasien',
        onBack: exitDetailMode,
      });
    }
  };

  const handleCalculateRisk = async () => {
    const current = selectedVisit();
    if (!current) return;
    setIsRiskLoading(true);
    const score = await getPatientRiskScore(analyticData());
    setRiskData(score);
    setIsRiskLoading(false);
    void store.logAction(
      'AI_RISK_ASSESS',
      'Gemini AI',
      `Melakukan penilaian risiko AI untuk pasien ${current.patient?.name ?? current.id}`
    );
  };

  const handleAnalyzeInsight = async () => {
    const current = selectedVisit();
    if (!current || isInsightLoading()) return;
    setIsInsightLoading(true);
    const context = `Pasien: ${current.patient?.name}. Keluhan: ${symptomsText()}. Diagnosa awal: ${diagnosisText()}. Vitals: ${JSON.stringify(current.vitals ?? {})}. Lab: ${JSON.stringify(labData())}.`;
    const result = await getHealthInsights(context);
    setInsight(result);
    setIsInsightLoading(false);
  };

  const handleScribeComplete = (summary: ScribeSummary) => {
    if (summary.symptoms) setSymptomsText(summary.symptoms);
    if (summary.diagnosis) setDiagnosisText(summary.diagnosis);
    if (Array.isArray(summary.prescription) && summary.prescription.length > 0) {
      setCurrentPrescription((prev) => Array.from(new Set([...prev, ...summary.prescription])));
    }
  };

  const handleSaveVisit = async () => {
    const visitId = selectedVisitId();
    if (!visitId) return;
    if (!doctorSignature()) {
      showToast('Harap bubuhkan tanda tangan dokter sebelum menyimpan rekam medis.', 'warning');
      return;
    }

    setIsUpdating(true);
    try {
      await store.updateVisit(visitId, {
        status: VisitStatus.PHARMACY,
        symptoms: symptomsText(),
        diagnosis: diagnosisText(),
        prescription: currentPrescription(),
        labResults: labData(),
        signature: doctorSignature() ?? undefined,
      });
      await store.logAction('UPDATE', 'Visit', `Menyelesaikan pemeriksaan klinis ${visitId}`);
      notifyPharmacySync(visitId);
      showToast('Diagnosa selesai. Data telah dikirim ke Farmasi.', 'success');
      setSelectedVisitId(null);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        exitDetailMode();
      }
    } catch {
      showToast('Gagal menyimpan rekam medis.', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div data-component="MedicalRecords" class="max-w-[1600px] mx-auto space-y-6 pb-20 md:pb-6">
      <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class={viewMode() === 'DETAIL' ? 'hidden lg:block' : 'block'}>
          <h1 class="text-2xl md:text-3xl font-extrabold text-main tracking-tight">Clinical Workspace</h1>
          <p class="text-muted font-medium text-sm">Integrasi Diagnosa &amp; Analisis Lab Lanjutan.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCalculateRisk}
            disabled={isRiskLoading() || !selectedVisit()}
            class="flex-1 sm:flex-none px-4 py-3 rounded-2xl border transition-all flex items-center justify-center gap-2 font-black text-[10px] uppercase tracking-widest bg-rose-500/10 text-rose-600 border-rose-500/20 hover:bg-rose-500/20 disabled:opacity-50"
          >
            <Show
              when={isRiskLoading()}
              fallback={
                <>
                  <Icon icon={ShieldAlert} size={16} /> Cek Risiko AI
                </>
              }
            >
              <Icon icon={Loader2} size={16} class="animate-spin" />
            </Show>
          </button>
          <button
            type="button"
            onClick={() => setShowAdvancedAnalytics((prev) => !prev)}
            class={`flex-1 sm:flex-none px-4 py-3 rounded-2xl border transition-all flex items-center justify-center gap-2 font-black text-[10px] uppercase tracking-widest ${
              showAdvancedAnalytics()
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-surface border-main text-muted hover:text-emerald-600'
            }`}
          >
            <Icon icon={BarChart2} size={16} /> {showAdvancedAnalytics() ? 'Tutup Analisis' : 'Analisis Lab'}
          </button>
        </div>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:h-[calc(100vh-210px)] min-h-[500px]">
        <div class={`${viewMode() === 'DETAIL' ? 'hidden lg:block' : 'block'} lg:col-span-3 overflow-hidden`}>
          <RecordSidebar
            visits={visits()}
            selectedId={selectedVisitId()}
            onSelect={handleSelectVisit}
            searchTerm={searchTerm()}
            onSearchChange={setSearchTerm}
          />
        </div>

        <div class={`${viewMode() === 'LIST' ? 'hidden lg:block' : 'block'} lg:col-span-9 overflow-hidden`}>
          <Show
            when={selectedVisit()}
            fallback={
              <div class="h-full min-h-[300px] bg-surface rounded-[2.5rem] border-2 border-dashed border-main flex flex-col items-center justify-center text-muted p-8 text-center">
                <Icon icon={ClipboardList} size={48} class="mb-4 opacity-20" />
                <p class="font-bold">Pilih pasien untuk memulai pemeriksaan.</p>
              </div>
            }
          >
            {(visit) => (
              <RecordDetail
                visit={visit()}
                riskData={riskData()}
                isRiskLoading={isRiskLoading()}
                showAdvancedAnalytics={showAdvancedAnalytics()}
                symptoms={symptomsText()}
                setSymptoms={setSymptomsText}
                diagnosis={diagnosisText()}
                setDiagnosis={setDiagnosisText}
                prescription={currentPrescription()}
                setPrescription={setCurrentPrescription}
                labData={labData()}
                setLabData={(k, v) => setLabData((prev) => ({ ...prev, [k]: v }))}
                onScribe={handleScribeComplete}
                onAnalyze={handleAnalyzeInsight}
                isInsightLoading={isInsightLoading()}
                insight={insight()}
                onSave={handleSaveVisit}
                isUpdating={isUpdating()}
                onSign={setDoctorSignature}
                hasSignature={Boolean(doctorSignature())}
                analyticData={analyticData()}
              />
            )}
          </Show>
        </div>
      </div>
    </div>
  );
}

export default MedicalRecords;
