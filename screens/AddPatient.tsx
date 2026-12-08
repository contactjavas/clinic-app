import { createMemo, createSignal } from 'solid-js';
import { ArrowLeft, Save, Scan } from 'lucide';
import { useNavigate } from '../services/router';
import { useClinicStore } from '../services/clinicStore';
import { showToast } from '../services/toastService';
import BiometricAuth, { type BiometricPatientData } from '../components/bpjs/BiometricAuth';
import PatientIdentitySection from '../components/patients/PatientIdentitySection';
import PatientVitalsSection from '../components/patients/PatientVitalsSection';
import Icon from '../components/common/Icon';

interface PatientFormState {
  name: string;
  nik: string;
  gender: 'L' | 'P';
  dob: string;
  phone: string;
  bpjs: string;
  address: string;
  branchId: string;
  doctorId: string;
  height: string;
  weight: string;
  temp: string;
  systolic: string;
  diastolic: string;
  complaint: string;
}

export function AddPatient() {
  const navigate = useNavigate();
  const store = useClinicStore();
  const [isBioOpen, setIsBioOpen] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
  const defaultBranchId = store.branches()[0]?.id ?? 'BR-01';
  const defaultDoctorId =
    store.doctors().find((d) => d.isAvailable)?.id ?? store.doctors()[0]?.id ?? 'D001';

  const [formData, setFormData] = createSignal<PatientFormState>({
    name: '',
    nik: '',
    gender: 'L',
    dob: '',
    phone: '',
    bpjs: '',
    address: '',
    branchId: defaultBranchId,
    doctorId: defaultDoctorId,
    height: '',
    weight: '',
    temp: '',
    systolic: '',
    diastolic: '',
    complaint: '',
  });
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [touched, setTouched] = createSignal<Record<string, boolean>>({});

  const validate = (name: string, value: string) => {
    if (name === 'name' && value.trim().length < 3) return 'Nama minimal 3 karakter';
    if (name === 'nik' && !/^\d{16}$/.test(value.trim())) return 'NIK harus 16 digit angka';
    if (name === 'phone' && !/^08\d{8,11}$/.test(value.trim())) return 'Format HP tidak valid (08xxx)';
    if (name === 'dob' && !value) return 'Tanggal lahir wajib diisi';
    return '';
  };

  const updateField = <K extends keyof PatientFormState>(name: K, value: PatientFormState[K]) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (touched()[name]) {
      const error = validate(name, String(value));
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (name: keyof PatientFormState) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validate(name, String(formData()[name]));
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const isFormValid = createMemo(() => {
    const f = formData();
    const essential: Array<keyof PatientFormState> = ['name', 'nik', 'dob', 'phone'];
    return essential.every((key) => !validate(key, String(f[key])));
  });

  const handleSave = async () => {
    if (!isFormValid() || saving()) {
      showToast('Harap perbaiki kesalahan pada formulir sebelum menyimpan.', 'warning');
      return;
    }

    setSaving(true);
    const f = formData();
    try {
      const bp = f.systolic && f.diastolic ? `${f.systolic}/${f.diastolic}` : undefined;
      await store.createPatient({
        name: f.name.trim(),
        nik: f.nik.trim(),
        dob: f.dob,
        gender: f.gender,
        phone: f.phone.trim(),
        bpjsNumber: f.bpjs.trim() || undefined,
        address: f.address.trim() || 'Moyudan, Sleman',
        complaint: f.complaint.trim() || undefined,
        branchId: f.branchId || defaultBranchId,
        doctorId: f.doctorId || defaultDoctorId,
        vitals: {
          weight: f.weight ? Number(f.weight) : undefined,
          height: f.height ? Number(f.height) : undefined,
          temperature: f.temp ? Number(f.temp) : undefined,
          bloodPressure: bp,
        },
        createVisit: true,
      });
      await store.logAction('CREATE_PATIENT', 'PATIENTS', `Mendaftarkan pasien baru ${f.name.trim()}`);
      showToast('Pasien berhasil terdaftar & masuk antrian!', 'success');
      navigate('/patients');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan pasien.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBiometricVerified = (data: BiometricPatientData) => {
    setFormData((prev) => ({
      ...prev,
      name: data.name || prev.name,
      nik: data.insuranceNumber.padEnd(16, '0').slice(0, 16),
      bpjs: data.insuranceNumber || prev.bpjs,
      address: data.faskes || prev.address,
    }));
    setErrors({});
    setTouched({ name: true, nik: true });
    showToast(`Data pasien ${data.name} berhasil dimuat melalui Biometrik.`, 'success');
  };

  return (
    <div data-component="AddPatient" class="max-w-4xl mx-auto space-y-6 md:space-y-8 pb-20">
      <header class="flex flex-wrap items-center justify-between gap-3 sm:gap-4 lg:py-2">
        <button
          type="button"
          onClick={() => navigate('/patients')}
          aria-label="Kembali ke daftar pasien"
          class="hidden lg:inline-flex p-3 rounded-2xl bg-surface border border-main text-main hover:bg-surface-hover transition-all shadow-soft active:scale-95"
        >
          <Icon icon={ArrowLeft} size={24} />
        </button>
        <div class="flex-1 min-w-0">
          <h1 class="hidden lg:block text-2xl font-black text-main tracking-tight">
            Registrasi &amp; Pemeriksaan Awal
          </h1>
          <p class="text-xs sm:text-sm font-medium text-muted">
            Input data identitas, poli tujuan, dan tanda-tanda vital pasien.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsBioOpen(true)}
          class="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 bg-emerald-500/10 text-emerald-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-600 hover:text-white transition-all border border-emerald-500/20 shadow-soft"
        >
          <Icon icon={Scan} size={18} /> Scan Biometrik
        </button>
      </header>

      <div class="bg-surface rounded-[2.5rem] border border-main shadow-soft overflow-hidden animate-fade-in">
        <div class="p-6 sm:p-8 md:p-12 space-y-10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <PatientIdentitySection
              values={formData()}
              errors={errors()}
              touched={touched()}
              onChange={(field, val) =>
                updateField(field, (field === 'gender' ? (val === 'P' ? 'P' : 'L') : val) as PatientFormState[typeof field])
              }
              onBlur={handleBlur}
            />
            <PatientVitalsSection
              values={formData()}
              branches={store.branches()}
              doctors={store.doctors()}
              onChange={(field, val) => updateField(field, val)}
            />
          </div>
        </div>

        <div class="p-6 sm:p-8 md:p-10 bg-surface border-t border-main flex gap-4">
          <button
            type="button"
            onClick={() => navigate('/patients')}
            class="flex-1 py-4 sm:py-5 bg-input border border-main text-muted rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-surface-hover transition-all"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!isFormValid() || saving()}
            class={`flex-1 py-4 sm:py-5 rounded-3xl font-black text-xs uppercase tracking-widest shadow-glow transition-all flex items-center justify-center gap-3 active:scale-[0.98] ${
              isFormValid() && !saving()
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-input text-muted cursor-not-allowed opacity-50'
            }`}
          >
            <Icon icon={Save} size={18} /> {saving() ? 'Menyimpan...' : 'Simpan & Masuk Antrian'}
          </button>
        </div>
      </div>

      <BiometricAuth
        isOpen={isBioOpen()}
        onClose={() => setIsBioOpen(false)}
        onVerified={handleBiometricVerified}
      />
    </div>
  );
}

export default AddPatient;
