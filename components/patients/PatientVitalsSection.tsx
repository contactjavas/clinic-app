import { For } from 'solid-js';
import { Scale, Ruler, Thermometer, Activity, Building2, Stethoscope } from 'lucide';
import type { Branch, Doctor } from '../../types';
import Icon from '../common/Icon';

export interface PatientVitalsValues {
  branchId: string;
  doctorId: string;
  weight: string;
  height: string;
  temp: string;
  systolic: string;
  diastolic: string;
  complaint: string;
}

interface PatientVitalsSectionProps {
  values: PatientVitalsValues;
  branches: Branch[];
  doctors: Doctor[];
  onChange: <K extends keyof PatientVitalsValues>(field: K, value: string) => void;
}

export function PatientVitalsSection(props: PatientVitalsSectionProps) {
  return (
    <div
      data-component="PatientVitalsSection"
      class="lg:col-span-5 space-y-6 p-6 sm:p-8 bg-input/50 rounded-[2rem] border border-main"
    >
      <h3 class="text-xs font-black text-muted uppercase tracking-widest flex items-center gap-2">
        <Icon icon={Scale} size={14} /> Tujuan Poli &amp; Tanda Vital
      </h3>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
        <div class="space-y-1.5">
          <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1 flex items-center gap-1.5">
            <Icon icon={Building2} size={12} /> Cabang Klinik
          </label>
          <select
            value={props.values.branchId}
            onChange={(e) => props.onChange('branchId', e.currentTarget.value)}
            class="w-full px-4 py-3 rounded-xl border border-main bg-surface font-bold text-sm text-main shadow-soft focus:ring-2 focus:ring-emerald-500"
          >
            <For each={props.branches}>
              {(b) => <option value={b.id}>{b.name}</option>}
            </For>
          </select>
        </div>

        <div class="space-y-1.5">
          <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1 flex items-center gap-1.5">
            <Icon icon={Stethoscope} size={12} /> Dokter Tujuan
          </label>
          <select
            value={props.values.doctorId}
            onChange={(e) => props.onChange('doctorId', e.currentTarget.value)}
            class="w-full px-4 py-3 rounded-xl border border-main bg-surface font-bold text-sm text-main shadow-soft focus:ring-2 focus:ring-emerald-500"
          >
            <For each={props.doctors}>
              {(d) => (
                <option value={d.id}>
                  {d.name} ({d.specialization}){d.isAvailable ? '' : ' · Off'}
                </option>
              )}
            </For>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">Berat (kg)</label>
          <div class="relative">
            <input
              type="number"
              value={props.values.weight}
              onInput={(e) => props.onChange('weight', e.currentTarget.value)}
              class="w-full pl-12 pr-4 py-3 rounded-xl border-none bg-surface font-black text-main shadow-soft focus:ring-2 focus:ring-emerald-500"
              placeholder="0"
            />
            <Icon icon={Scale} size={18} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          </div>
        </div>

        <div class="space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">Tinggi (cm)</label>
          <div class="relative">
            <input
              type="number"
              value={props.values.height}
              onInput={(e) => props.onChange('height', e.currentTarget.value)}
              class="w-full pl-12 pr-4 py-3 rounded-xl border-none bg-surface font-black text-main shadow-soft focus:ring-2 focus:ring-emerald-500"
              placeholder="0"
            />
            <Icon icon={Ruler} size={18} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          </div>
        </div>

        <div class="space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">Suhu (°C)</label>
          <div class="relative">
            <input
              type="number"
              step="0.1"
              value={props.values.temp}
              onInput={(e) => props.onChange('temp', e.currentTarget.value)}
              class="w-full pl-12 pr-4 py-3 rounded-xl border-none bg-surface font-black text-main shadow-soft focus:ring-2 focus:ring-emerald-500"
              placeholder="36.5"
            />
            <Icon icon={Thermometer} size={18} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          </div>
        </div>

        <div class="space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">Tensi (mmHg)</label>
          <div class="relative flex items-center bg-surface rounded-xl shadow-soft px-3">
            <Icon icon={Activity} size={18} class="text-muted shrink-0" />
            <input
              type="text"
              value={props.values.systolic}
              onInput={(e) => props.onChange('systolic', e.currentTarget.value)}
              class="w-12 text-center py-3 border-none bg-transparent font-black text-main focus:ring-0"
              placeholder="120"
            />
            <span class="text-muted">/</span>
            <input
              type="text"
              value={props.values.diastolic}
              onInput={(e) => props.onChange('diastolic', e.currentTarget.value)}
              class="w-12 text-center py-3 border-none bg-transparent font-black text-main focus:ring-0"
              placeholder="80"
            />
          </div>
        </div>
      </div>

      <div class="space-y-2">
        <label class="text-[10px] font-black text-muted uppercase tracking-widest px-1">
          Keluhan Utama / Alasan Kunjungan
        </label>
        <textarea
          rows={3}
          value={props.values.complaint}
          onInput={(e) => props.onChange('complaint', e.currentTarget.value)}
          class="w-full p-4 rounded-xl border-none bg-surface font-bold text-main shadow-soft focus:ring-2 focus:ring-emerald-500 placeholder:text-muted/50"
          placeholder="Contoh: Batuk pilek sudah 3 hari..."
        />
      </div>
    </div>
  );
}

export default PatientVitalsSection;
