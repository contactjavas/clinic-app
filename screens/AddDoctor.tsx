import { Show, createMemo, createSignal } from 'solid-js';
import { ArrowLeft, Save, UserPlus, ShieldCheck, AlertCircle } from 'lucide';
import { useNavigate } from '../services/router';
import { useClinicStore } from '../services/clinicStore';
import { showToast } from '../services/toastService';
import Icon from '../components/common/Icon';

interface DoctorFormState {
  name: string;
  specialization: string;
  sip: string;
  email: string;
  phone: string;
}

export function AddDoctor() {
  const navigate = useNavigate();
  const store = useClinicStore();
  const [saving, setSaving] = createSignal(false);
  const [formData, setFormData] = createSignal<DoctorFormState>({
    name: '',
    specialization: '',
    sip: '',
    email: '',
    phone: '',
  });
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [touched, setTouched] = createSignal<Record<string, boolean>>({});

  const validate = (name: keyof DoctorFormState, value: string) => {
    if (!value.trim() && name !== 'email' && name !== 'phone') return 'Wajib diisi';
    if (name === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Format email salah';
    if (name === 'phone' && value && value.trim().length < 6) return 'Nomor telepon terlalu pendek';
    if (name === 'sip' && value.trim().length < 5) return 'Format SIP tidak valid';
    return '';
  };

  const updateField = (name: keyof DoctorFormState, value: string) => {
    setFormData((p) => ({ ...p, [name]: value }));
    if (touched()[name]) {
      setErrors((p) => ({ ...p, [name]: validate(name, value) }));
    }
  };

  const handleBlur = (name: keyof DoctorFormState) => {
    setTouched((p) => ({ ...p, [name]: true }));
    setErrors((p) => ({ ...p, [name]: validate(name, formData()[name]) }));
  };

  const isFormValid = createMemo(() => {
    const f = formData();
    return Boolean(
      f.name.trim() &&
        f.specialization.trim() &&
        f.sip.trim().length >= 5 &&
        !validate('email', f.email) &&
        !validate('phone', f.phone)
    );
  });

  const handleSave = async () => {
    if (!isFormValid() || saving()) return;
    setSaving(true);
    const f = formData();
    try {
      await store.createDoctor({
        name: f.name.trim(),
        specialization: f.specialization.trim(),
        sip: f.sip.trim(),
        email: f.email.trim() || undefined,
        phone: f.phone.trim() || undefined,
      });
      await store.logAction('CREATE_DOCTOR', 'DOCTORS', `Menambahkan dokter ${f.name.trim()}`);
      showToast('Profil Dokter berhasil disimpan!', 'success');
      navigate('/doctors');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan dokter.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputClass = (name: string) =>
    `w-full px-6 py-4 rounded-2xl bg-input border-2 transition-all font-bold text-main placeholder:text-muted focus:outline-none ${
      touched()[name] && errors()[name]
        ? 'border-rose-500 bg-rose-50/10'
        : touched()[name] && !errors()[name]
        ? 'border-emerald-500/50'
        : 'border-transparent focus:border-emerald-500/50 focus:bg-surface'
    }`;

  return (
    <div data-component="AddDoctor" class="max-w-2xl mx-auto space-y-8 pb-20">
      <header class="flex items-center gap-4 lg:py-2">
        <button
          type="button"
          onClick={() => navigate('/doctors')}
          aria-label="Kembali ke daftar dokter"
          class="hidden lg:inline-flex p-3 rounded-2xl bg-surface border border-main text-main hover:bg-surface-hover transition-all shadow-soft active:scale-95"
        >
          <Icon icon={ArrowLeft} size={24} />
        </button>
        <div>
          <h1 class="hidden lg:block text-2xl font-black text-main tracking-tight">Daftarkan Dokter Baru</h1>
          <p class="text-xs sm:text-sm font-medium text-muted">
            Tambahkan tenaga medis ke dalam sistem klinik.
          </p>
        </div>
      </header>

      <div class="bg-surface rounded-[2.5rem] border border-main shadow-soft p-6 sm:p-8 md:p-12 animate-fade-in space-y-10">
        <div class="flex justify-center">
          <div class="w-24 h-24 rounded-[2rem] bg-emerald-500/10 text-emerald-600 flex items-center justify-center shadow-inner">
            <Icon icon={UserPlus} size={40} />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="md:col-span-2 space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">
              Nama Lengkap &amp; Gelar *
            </label>
            <input
              type="text"
              value={formData().name}
              onInput={(e) => updateField('name', e.currentTarget.value)}
              onBlur={() => handleBlur('name')}
              class={inputClass('name')}
              placeholder="Contoh: dr. Bambang Pamungkas, Sp.A"
            />
            <Show when={touched().name && errors().name}>
              <p class="text-[10px] font-bold text-rose-500 px-2 flex items-center gap-1">
                <Icon icon={AlertCircle} size={10} /> {errors().name}
              </p>
            </Show>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">Spesialisasi *</label>
            <input
              type="text"
              value={formData().specialization}
              onInput={(e) => updateField('specialization', e.currentTarget.value)}
              onBlur={() => handleBlur('specialization')}
              class={inputClass('specialization')}
              placeholder="Contoh: Poli Gigi"
            />
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">Nomor SIP *</label>
            <input
              type="text"
              value={formData().sip}
              onInput={(e) => updateField('sip', e.currentTarget.value)}
              onBlur={() => handleBlur('sip')}
              class={inputClass('sip')}
              placeholder="SIP/XXXX/XXX"
            />
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">
              Email Profesional
            </label>
            <input
              type="email"
              value={formData().email}
              onInput={(e) => updateField('email', e.currentTarget.value)}
              onBlur={() => handleBlur('email')}
              class={inputClass('email')}
              placeholder="dokter@aisiyah.com"
            />
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black text-muted uppercase tracking-widest px-2">
              Telepon / WhatsApp
            </label>
            <input
              type="tel"
              value={formData().phone}
              onInput={(e) => updateField('phone', e.currentTarget.value)}
              onBlur={() => handleBlur('phone')}
              class={inputClass('phone')}
              placeholder="08..."
            />
          </div>
        </div>

        <div class="p-6 rounded-2xl bg-input border border-main flex items-center gap-4">
          <Icon icon={ShieldCheck} size={24} class="text-emerald-500 shrink-0" />
          <p class="text-[11px] font-medium text-muted leading-relaxed">
            Pastikan nomor SIP yang didaftarkan valid dan masih berlaku sesuai dengan ketentuan Dinas Kesehatan setempat.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={!isFormValid() || saving()}
          class={`w-full py-5 rounded-[1.5rem] font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-3 active:scale-[0.98] ${
            isFormValid() && !saving()
              ? 'bg-emerald-600 text-white shadow-glow hover:bg-emerald-700'
              : 'bg-input text-muted cursor-not-allowed opacity-50'
          }`}
        >
          <Icon icon={Save} size={18} /> {saving() ? 'Menyimpan...' : 'Daftarkan Dokter'}
        </button>
      </div>
    </div>
  );
}

export default AddDoctor;
