import { For, Show } from 'solid-js';
import { Microscope, Activity, Droplets, AlertTriangle } from 'lucide';
import type { LabResults } from '../../types';
import Icon from '../common/Icon';
import LabAttachmentsSection from './LabAttachmentsSection';

interface LabResultsPanelProps {
  visitId: string;
  results?: LabResults;
  onUpdate?: (key: keyof LabResults, value: number) => void;
}

const LAB_ITEMS = [
  { key: 'bloodSugar' as keyof LabResults, label: 'Gula Darah', unit: 'mg/dL', icon: Droplets, limit: 140 },
  { key: 'cholesterol' as keyof LabResults, label: 'Kolesterol', unit: 'mg/dL', icon: Droplets, limit: 200 },
  { key: 'uricAcid' as keyof LabResults, label: 'Asam Urat', unit: 'mg/dL', icon: Activity, limit: 7.0 },
  { key: 'hemoglobin' as keyof LabResults, label: 'Hb', unit: 'g/dL', icon: Droplets, limit: 12.0 },
];

export function LabResultsPanel(props: LabResultsPanelProps) {
  return (
    <section data-component="LabResultsPanel" class="space-y-6">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-3 text-emerald-700">
          <Icon icon={Microscope} size={20} />
          <h3 class="font-black text-sm uppercase tracking-widest">Pemeriksaan Lab &amp; Penunjang</h3>
        </div>
        <div class="px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-lg text-[9px] font-black uppercase tracking-widest border border-emerald-500/20">
          Penyimpanan Server Aktif
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <For each={LAB_ITEMS}>
          {(item) => {
            const value = () => props.results?.[item.key];
            const isHigh = () => {
              const v = value();
              return typeof v === 'number' && v > item.limit;
            };
            return (
              <div
                class={`p-5 rounded-[2rem] border transition-all ${
                  isHigh() ? 'bg-rose-500/5 border-rose-500/20' : 'bg-input/50 border-main'
                }`}
              >
                <div class="flex items-center justify-between mb-4">
                  <span
                    class={`p-2 rounded-xl ${
                      isHigh() ? 'bg-rose-500 text-white' : 'bg-surface border border-main text-muted'
                    }`}
                  >
                    <Icon icon={item.icon} size={16} />
                  </span>
                  <Show when={isHigh()}>
                    <Icon icon={AlertTriangle} size={14} class="text-rose-500 animate-pulse" />
                  </Show>
                </div>
                <p class="text-[10px] font-black text-muted uppercase tracking-widest mb-1">{item.label}</p>
                <div class="flex items-baseline gap-1">
                  <input
                    type="number"
                    value={value() ?? ''}
                    onInput={(e) => props.onUpdate?.(item.key, parseFloat(e.currentTarget.value) || 0)}
                    placeholder="0"
                    class="w-full bg-transparent border-none p-0 text-xl font-black text-main focus:ring-0 focus:outline-none placeholder:text-muted/20"
                  />
                  <span class="text-[10px] font-bold text-muted">{item.unit}</span>
                </div>
              </div>
            );
          }}
        </For>
      </div>

      <LabAttachmentsSection visitId={props.visitId} />
    </section>
  );
}

export default LabResultsPanel;
