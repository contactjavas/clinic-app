import { Scale, Ruler, Activity, Thermometer } from 'lucide';
import type { VitalSigns } from '../../types';
import Icon from '../common/Icon';

interface VitalsGridProps {
  vitals?: VitalSigns;
  bmi: string | null;
}

export function VitalsGrid(props: VitalsGridProps) {
  return (
    <section data-component="VitalsGrid">
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-black text-xs uppercase tracking-widest text-muted">
          Tanda-tanda Vital (Input Admin)
        </h3>
        <div class="px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-lg text-[10px] font-black uppercase">
          Normal
        </div>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        <div class="bg-input p-4 rounded-2xl border border-main text-center">
          <Icon icon={Scale} size={16} class="mx-auto text-muted mb-2" />
          <p class="text-[10px] font-bold text-muted uppercase mb-1">Berat</p>
          <p class="text-lg font-black text-main">
            {props.vitals?.weight ?? 0} <span class="text-xs font-bold text-muted">kg</span>
          </p>
        </div>
        <div class="bg-input p-4 rounded-2xl border border-main text-center">
          <Icon icon={Ruler} size={16} class="mx-auto text-muted mb-2" />
          <p class="text-[10px] font-bold text-muted uppercase mb-1">Tinggi</p>
          <p class="text-lg font-black text-main">
            {props.vitals?.height ?? 0} <span class="text-xs font-bold text-muted">cm</span>
          </p>
        </div>
        <div class="bg-input p-4 rounded-2xl border border-main text-center">
          <Icon icon={Activity} size={16} class="mx-auto text-muted mb-2" />
          <p class="text-[10px] font-bold text-muted uppercase mb-1">BMI</p>
          <p class="text-lg font-black text-emerald-600">{props.bmi ?? '-'}</p>
        </div>
        <div class="bg-input p-4 rounded-2xl border border-main text-center">
          <Icon icon={Thermometer} size={16} class="mx-auto text-muted mb-2" />
          <p class="text-[10px] font-bold text-muted uppercase mb-1">Suhu</p>
          <p class="text-lg font-black text-main">{props.vitals?.temperature ?? 36.5}°C</p>
        </div>
        <div class="bg-input p-4 rounded-2xl border border-main text-center col-span-2 md:col-span-1">
          <Icon icon={Activity} size={16} class="mx-auto text-muted mb-2" />
          <p class="text-[10px] font-bold text-muted uppercase mb-1">Tensi</p>
          <p class="text-lg font-black text-main">{props.vitals?.bloodPressure ?? '120/80'}</p>
        </div>
      </div>
    </section>
  );
}

export default VitalsGrid;
