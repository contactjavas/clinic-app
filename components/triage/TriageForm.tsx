import { For, Show, createSignal } from 'solid-js';
import { Activity, Thermometer, User, Heart, Send } from 'lucide';
import { TriagePriority, type VitalSigns } from '../../types';
import Icon from '../common/Icon';

export interface TriageSavePayload {
  priority: TriagePriority;
  vitals: VitalSigns;
}

interface TriageFormProps {
  patientName: string;
  initialVitals?: VitalSigns;
  initialPriority?: TriagePriority;
  symptoms?: string;
  onSave: (data: TriageSavePayload) => void;
}

const PRIORITY_COLORS: Record<TriagePriority, string> = {
  [TriagePriority.RED]: 'bg-rose-600 border-rose-600 text-white',
  [TriagePriority.YELLOW]: 'bg-amber-500 border-amber-500 text-white',
  [TriagePriority.GREEN]: 'bg-emerald-600 border-emerald-600 text-white',
};

const PRIORITIES: TriagePriority[] = [
  TriagePriority.RED,
  TriagePriority.YELLOW,
  TriagePriority.GREEN,
];

export function TriageForm(props: TriageFormProps) {
  const v = props.initialVitals;
  const [priority, setPriority] = createSignal<TriagePriority>(
    props.initialPriority ?? TriagePriority.GREEN
  );
  const [temperature, setTemperature] = createSignal<number>(v?.temperature ?? 36.5);
  const [bloodPressure, setBloodPressure] = createSignal<string>(v?.bloodPressure || '120/80');
  const [spo2, setSpo2] = createSignal<number>(v?.spo2 ?? 98);
  const [heartRate, setHeartRate] = createSignal<number>(v?.heartRate ?? 80);
  const [respiratoryRate, setRespiratoryRate] = createSignal<number>(v?.respiratoryRate ?? 20);
  const [gcs, setGcs] = createSignal<string>(v?.gcs || 'E4V5M6');
  const [painScore, setPainScore] = createSignal<number>(v?.painScore ?? 0);
  const [weight, setWeight] = createSignal<string>(v?.weight !== undefined ? String(v.weight) : '');
  const [height, setHeight] = createSignal<string>(v?.height !== undefined ? String(v.height) : '');

  const handleSubmit = (e: SubmitEvent) => {
    e.preventDefault();
    props.onSave({
      priority: priority(),
      vitals: {
        weight: weight() ? Number(weight()) : undefined,
        height: height() ? Number(height()) : undefined,
        temperature: temperature(),
        bloodPressure: bloodPressure().trim() || undefined,
        spo2: spo2(),
        heartRate: heartRate(),
        respiratoryRate: respiratoryRate(),
        gcs: gcs().trim() || undefined,
        painScore: painScore(),
      },
    });
  };

  return (
    <form
      data-component="TriageForm"
      onSubmit={handleSubmit}
      class="bg-surface rounded-[2.5rem] border border-main shadow-soft h-full flex flex-col overflow-hidden animate-fade-in"
    >
      <div class="p-6 md:p-8 border-b border-main flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-input/20">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-surface border border-main flex items-center justify-center text-emerald-600 shadow-soft shrink-0">
            <Icon icon={User} size={28} />
          </div>
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-main">{props.patientName}</h2>
            <p class="text-xs font-bold text-muted uppercase tracking-widest mt-1">
              Tanda Vital Awal Termuat Otomatis
            </p>
            <Show when={props.symptoms}>
              <p class="text-xs font-semibold text-emerald-600 mt-1">
                Keluhan: {props.symptoms}
              </p>
            </Show>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <For each={PRIORITIES}>
            {(p) => (
              <button
                type="button"
                onClick={() => setPriority(p)}
                class={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border-2 transition-all ${
                  priority() === p ? PRIORITY_COLORS[p] : 'bg-surface border-main text-muted hover:border-main'
                }`}
              >
                {p}
              </button>
            )}
          </For>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto p-6 sm:p-10 space-y-8 scrollbar-thin">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">Suhu (°C)</label>
            <div class="relative">
              <input
                type="number"
                step="0.1"
                class="w-full pl-12 pr-4 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface font-black text-main transition-all"
                value={temperature()}
                onInput={(e) => setTemperature(parseFloat(e.currentTarget.value) || 0)}
              />
              <Icon icon={Thermometer} size={20} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">Tensi (mmHg)</label>
            <div class="relative">
              <input
                type="text"
                class="w-full pl-12 pr-4 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface font-black text-main transition-all"
                placeholder="120/80"
                value={bloodPressure()}
                onInput={(e) => setBloodPressure(e.currentTarget.value)}
              />
              <Icon icon={Activity} size={20} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">SpO2 (%)</label>
            <div class="relative">
              <input
                type="number"
                class="w-full pl-12 pr-4 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface font-black text-main transition-all"
                value={spo2()}
                onInput={(e) => setSpo2(parseInt(e.currentTarget.value, 10) || 0)}
              />
              <div class="absolute left-4 top-1/2 -translate-y-1/2 text-muted font-bold text-xs">O2</div>
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">Nadi (bpm)</label>
            <div class="relative">
              <input
                type="number"
                class="w-full pl-12 pr-4 py-4 rounded-2xl bg-input border-2 border-transparent focus:border-emerald-500 focus:bg-surface font-black text-main transition-all"
                value={heartRate()}
                onInput={(e) => setHeartRate(parseInt(e.currentTarget.value, 10) || 0)}
              />
              <Icon icon={Heart} size={20} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div class="space-y-4">
            <h3 class="text-[10px] font-black text-muted uppercase tracking-widest">Respirasi &amp; Antropometri</h3>
            <div class="grid grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="text-[9px] font-bold text-muted">RR (/min)</label>
                <input
                  type="number"
                  class="w-full p-3 bg-input rounded-xl font-bold text-main"
                  value={respiratoryRate()}
                  onInput={(e) => setRespiratoryRate(parseInt(e.currentTarget.value, 10) || 0)}
                />
              </div>
              <div class="space-y-1">
                <label class="text-[9px] font-bold text-muted">GCS</label>
                <input
                  type="text"
                  class="w-full p-3 bg-input rounded-xl font-bold text-main"
                  value={gcs()}
                  onInput={(e) => setGcs(e.currentTarget.value)}
                />
              </div>
              <div class="space-y-1">
                <label class="text-[9px] font-bold text-muted">Berat (kg)</label>
                <input
                  type="number"
                  class="w-full p-3 bg-input rounded-xl font-bold text-main"
                  placeholder="-"
                  value={weight()}
                  onInput={(e) => setWeight(e.currentTarget.value)}
                />
              </div>
              <div class="space-y-1">
                <label class="text-[9px] font-bold text-muted">Tinggi (cm)</label>
                <input
                  type="number"
                  class="w-full p-3 bg-input rounded-xl font-bold text-main"
                  placeholder="-"
                  value={height()}
                  onInput={(e) => setHeight(e.currentTarget.value)}
                />
              </div>
            </div>
          </div>

          <div class="md:col-span-2 space-y-4">
            <h3 class="text-[10px] font-black text-muted uppercase tracking-widest">Tingkat Nyeri (0-10)</h3>
            <div class="flex items-center gap-4 bg-input p-6 rounded-2xl">
              <input
                type="range"
                min="0"
                max="10"
                class="flex-1 accent-emerald-600"
                value={painScore()}
                onInput={(e) => setPainScore(parseInt(e.currentTarget.value, 10) || 0)}
              />
              <span
                class={`text-2xl font-black w-10 text-center ${
                  painScore() > 6 ? 'text-rose-500' : 'text-emerald-600'
                }`}
              >
                {painScore()}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="p-6 sm:p-8 bg-input/20 border-t border-main">
        <button
          type="submit"
          class="w-full py-5 bg-emerald-600 text-white rounded-[1.5rem] font-black text-sm uppercase tracking-widest shadow-glow flex items-center justify-center gap-3 transition-all active:scale-95"
        >
          <Icon icon={Send} size={20} /> Kirim ke Meja Dokter
        </button>
      </div>
    </form>
  );
}

export default TriageForm;
