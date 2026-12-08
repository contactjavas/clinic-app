import { Show } from 'solid-js';
import { AlertCircle, User } from 'lucide';
import Icon from '../common/Icon';

export interface PatientIdentityValues {
  name: string;
  nik: string;
  gender: 'L' | 'P';
  dob: string;
  phone: string;
  address: string;
}

interface PatientIdentitySectionProps {
  values: PatientIdentityValues;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  onChange: (field: keyof PatientIdentityValues, value: string) => void;
  onBlur: (field: keyof PatientIdentityValues) => void;
}

export function PatientIdentitySection(props: PatientIdentitySectionProps) {
  const inputClass = (name: string) =>
    `w-full px-6 py-4 rounded-2xl bg-input border-2 transition-all font-bold text-main placeholder:text-muted focus:outline-none ${
      props.touched[name] && props.errors[name]
        ? 'border-rose-500 bg-rose-50/10'
        : props.touched[name] && !props.errors[name]
          ? 'border-emerald-500/50'
          : 'border-transparent focus:border-emerald-500/50 focus:bg-surface'
    }`;

  return (
    <div data-component="PatientIdentitySection" class="lg:col-span-7 space-y-6">
      <h3 class="text-xs font-black text-muted uppercase tracking-widest flex items-center gap-2">
        <Icon icon={User} size={14} /> Informasi Identitas
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="md:col-span-2 space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-[0.2em] px-2 block">
            Nama Lengkap Pasien *
          </label>
          <input
            type="text"
            value={props.values.name}
            onInput={(e) => props.onChange('name', e.currentTarget.value)}
            onBlur={() => props.onBlur('name')}
            class={inputClass('name')}
            placeholder="Sesuai KTP"
          />
          <Show when={props.touched.name && props.errors.name}>
            <p class="text-[10px] font-bold text-rose-500 px-2 flex items-center gap-1">
              <Icon icon={AlertCircle} size={10} /> {props.errors.name}
            </p>
          </Show>
        </div>

        <div class="space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-[0.2em] px-2 block">
            Nomor NIK *
          </label>
          <input
            type="text"
            maxlength={16}
            value={props.values.nik}
            onInput={(e) => props.onChange('nik', e.currentTarget.value)}
            onBlur={() => props.onBlur('nik')}
            class={inputClass('nik')}
            placeholder="16 Digit NIK"
          />
          <Show when={props.touched.nik && props.errors.nik}>
            <p class="text-[10px] font-bold text-rose-500 px-2">{props.errors.nik}</p>
          </Show>
        </div>

        <div class="space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-[0.2em] px-2 block">
            Tanggal Lahir *
          </label>
          <input
            type="date"
            value={props.values.dob}
            onInput={(e) => props.onChange('dob', e.currentTarget.value)}
            onBlur={() => props.onBlur('dob')}
            class={inputClass('dob')}
          />
        </div>

        <div class="space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-[0.2em] px-2 block">
            Jenis Kelamin
          </label>
          <div class="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => props.onChange('gender', 'L')}
              class={`py-4 rounded-2xl font-black text-xs uppercase border-2 transition-all ${
                props.values.gender === 'L'
                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600'
                  : 'bg-input border-transparent text-muted'
              }`}
            >
              Laki-laki
            </button>
            <button
              type="button"
              onClick={() => props.onChange('gender', 'P')}
              class={`py-4 rounded-2xl font-black text-xs uppercase border-2 transition-all ${
                props.values.gender === 'P'
                  ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600'
                  : 'bg-input border-transparent text-muted'
              }`}
            >
              Perempuan
            </button>
          </div>
        </div>

        <div class="space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-[0.2em] px-2 block">
            WhatsApp/HP *
          </label>
          <input
            type="tel"
            value={props.values.phone}
            onInput={(e) => props.onChange('phone', e.currentTarget.value)}
            onBlur={() => props.onBlur('phone')}
            class={inputClass('phone')}
            placeholder="08..."
          />
          <Show when={props.touched.phone && props.errors.phone}>
            <p class="text-[10px] font-bold text-rose-500 px-2">{props.errors.phone}</p>
          </Show>
        </div>

        <div class="md:col-span-2 space-y-2">
          <label class="text-[10px] font-black text-muted uppercase tracking-[0.2em] px-2 block">
            Alamat Domisili
          </label>
          <input
            type="text"
            value={props.values.address}
            onInput={(e) => props.onChange('address', e.currentTarget.value)}
            class={inputClass('address')}
            placeholder="Jl. Moyudan, Sleman"
          />
        </div>
      </div>
    </div>
  );
}

export default PatientIdentitySection;
