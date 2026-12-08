import { For, Show, createMemo } from 'solid-js';
import { User, ClipboardList, Pill, Trash2, Loader2, Send, CheckCircle2 } from 'lucide';
import { useClinicStore } from '../../services/clinicStore';
import type { LabResults } from '../../types';
import type { IcdSuggestion, RiskAssessment, ScribeSummary } from '../../services/geminiService';
import type { EnrichedVisit } from './RecordSidebar';
import VitalsGrid from './VitalsGrid';
import LabResultsPanel from './LabResultsPanel';
import HistoryChart from './HistoryChart';
import AiScribe from './AiScribe';
import AiAnalysisPanel from './AiAnalysisPanel';
import AiRiskPanel from './AiRiskPanel';
import SignaturePad from '../common/SignaturePad';
import AdvancedAnalytics, { type AnalyticsDataPoint } from './AdvancedAnalytics';
import Icon from '../common/Icon';

interface RecordDetailProps {
  visit: EnrichedVisit;
  riskData: RiskAssessment | null;
  isRiskLoading: boolean;
  showAdvancedAnalytics: boolean;
  symptoms: string;
  setSymptoms: (v: string) => void;
  diagnosis: string;
  setDiagnosis: (v: string) => void;
  prescription: string[];
  setPrescription: (v: string[]) => void;
  labData: LabResults;
  setLabData: (k: keyof LabResults, v: number) => void;
  onScribe: (s: ScribeSummary) => void;
  onAnalyze: () => void;
  isInsightLoading: boolean;
  insight: string | null;
  onSave: () => void;
  isUpdating: boolean;
  onSign: (sig: string | null) => void;
  hasSignature: boolean;
  analyticData: AnalyticsDataPoint[];
}

export function RecordDetail(props: RecordDetailProps) {
  const store = useClinicStore();

  const bmi = createMemo(() => {
    const w = props.visit.vitals?.weight;
    const h = props.visit.vitals?.height;
    if (!w || !h) return '22.5';
    const meters = h / 100;
    return (w / (meters * meters)).toFixed(1);
  });

  const resolveMedName = (pid: string) =>
    store.medicines().find((m) => m.id === pid)?.name || pid;

  const handleSelectIcd = (item: IcdSuggestion) => {
    const label = `${item.code} - ${item.description}`;
    props.setDiagnosis(props.diagnosis ? `${props.diagnosis}\n${label}` : label);
  };

  return (
    <div
      data-component="RecordDetail"
      class="bg-surface rounded-[2.5rem] border border-main shadow-sm flex flex-col h-full overflow-hidden"
    >
      <div class="p-6 md:p-8 border-b border-main flex flex-col md:flex-row md:items-center justify-between gap-6 bg-input/20">
        <div class="flex items-center gap-5">
          <div class="w-16 h-16 rounded-[1.5rem] bg-surface border border-main flex items-center justify-center text-emerald-600 shadow-soft">
            <Icon icon={User} size={32} />
          </div>
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-main leading-tight">{props.visit.patient?.name}</h2>
            <p class="text-xs font-bold text-muted uppercase mt-1">
              Lahir: {props.visit.patient?.dob} &bull; {props.visit.patient?.nik}
            </p>
          </div>
        </div>
        <div class="text-left md:text-right">
          <p class="text-3xl font-black text-emerald-600 leading-none tracking-tighter">
            {props.visit.queueNumber}
          </p>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-6 md:p-10 space-y-10 scrollbar-thin">
        <div class="grid grid-cols-1 xl:grid-cols-12 gap-8">
          <div class="xl:col-span-7 space-y-10">
            <Show when={props.riskData || props.isRiskLoading}>
              <AiRiskPanel data={props.riskData} isLoading={props.isRiskLoading} />
            </Show>

            <Show
              when={!props.showAdvancedAnalytics}
              fallback={<AdvancedAnalytics data={props.analyticData} />}
            >
              <AiScribe onScribeComplete={props.onScribe} />
              <VitalsGrid vitals={props.visit.vitals} bmi={bmi()} />
              <LabResultsPanel
                visitId={props.visit.id}
                results={props.labData}
                onUpdate={props.setLabData}
              />

              <section class="space-y-4">
                <div class="flex items-center gap-3 text-emerald-600 font-black text-[10px] uppercase tracking-widest">
                  <Icon icon={ClipboardList} size={20} /> Subjective &amp; Assessment
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <textarea
                    value={props.symptoms}
                    onInput={(e) => props.setSymptoms(e.currentTarget.value)}
                    class="w-full bg-input p-6 rounded-[2rem] border border-main text-sm font-medium text-main focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    rows={4}
                    placeholder="Subjective..."
                  />
                  <textarea
                    value={props.diagnosis}
                    onInput={(e) => props.setDiagnosis(e.currentTarget.value)}
                    class="w-full bg-input p-6 rounded-[2rem] border border-main text-sm font-black text-main focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    rows={4}
                    placeholder="Assessment..."
                  />
                </div>
              </section>
            </Show>
          </div>

          <div class="xl:col-span-5 space-y-8">
            <HistoryChart data={props.analyticData} />

            <section class="space-y-4">
              <div class="flex items-center gap-3 text-emerald-600 font-black text-[10px] uppercase tracking-widest">
                <Icon icon={Pill} size={20} /> Plan (Resep Obat)
              </div>
              <div class="space-y-3">
                <For each={props.prescription}>
                  {(pid) => (
                    <div class="flex items-center justify-between p-4 bg-surface border border-main rounded-2xl group">
                      <span class="font-bold text-main">{resolveMedName(pid)}</span>
                      <button
                        type="button"
                        onClick={() => props.setPrescription(props.prescription.filter((id) => id !== pid))}
                        aria-label={`Hapus obat ${resolveMedName(pid)}`}
                        class="p-2 text-muted hover:text-rose-500 transition-colors"
                      >
                        <Icon icon={Trash2} size={16} />
                      </button>
                    </div>
                  )}
                </For>

                <select
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    if (val && !props.prescription.includes(val)) {
                      props.setPrescription([...props.prescription, val]);
                    }
                    e.currentTarget.value = '';
                  }}
                  class="w-full py-4 px-6 border-2 border-dashed border-main rounded-[1.5rem] text-muted font-bold text-sm bg-transparent outline-none focus:border-emerald-500"
                >
                  <option value="" disabled selected>
                    + Tambah Obat
                  </option>
                  <For each={store.medicines()}>
                    {(m) => <option value={m.id}>{m.name}</option>}
                  </For>
                </select>
              </div>
            </section>

            <SignaturePad onSave={props.onSign} onClear={() => props.onSign(null)} />

            <Show when={props.hasSignature}>
              <div class="flex items-center gap-2 text-emerald-600 text-[9px] font-black uppercase tracking-widest justify-center">
                <Icon icon={CheckCircle2} size={14} /> Tanda tangan terekam
              </div>
            </Show>

            <AiAnalysisPanel
              onAnalyze={props.onAnalyze}
              isLoading={props.isInsightLoading}
              insight={props.insight}
              symptoms={props.symptoms}
              labResults={props.labData as Record<string, unknown>}
              onSelectIcd={handleSelectIcd}
            />
          </div>
        </div>
      </div>

      <div class="p-6 bg-input/20 border-t border-main flex gap-4">
        <button
          type="button"
          onClick={() => props.onSave()}
          disabled={props.isUpdating}
          class="flex-1 py-5 bg-emerald-600 text-white rounded-[1.5rem] font-black text-sm uppercase tracking-widest shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-3 active:scale-[0.98] transition-all hover:bg-emerald-700 disabled:opacity-50"
        >
          <Show
            when={props.isUpdating}
            fallback={
              <>
                <Icon icon={Send} size={18} /> Simpan Diagnosa &amp; Resep
              </>
            }
          >
            <Icon icon={Loader2} size={20} class="animate-spin" />
          </Show>
        </button>
      </div>
    </div>
  );
}

export default RecordDetail;
