import { Show, createMemo, createSignal } from 'solid-js';
import { Search, Plus, Filter } from 'lucide';
import { useNavigate } from '../services/router';
import { useClinicStore } from '../services/clinicStore';
import { COLORS } from '../constants';
import DigitalCardModal from '../components/patients/DigitalCardModal';
import PatientTable from '../components/patients/PatientTable';
import PatientMobileList from '../components/patients/PatientMobileList';
import Icon from '../components/common/Icon';
import type { Patient } from '../types';

export function Patients() {
  const navigate = useNavigate();
  const store = useClinicStore();
  const [searchTerm, setSearchTerm] = createSignal('');
  const [bpjsOnly, setBpjsOnly] = createSignal(false);
  const [selectedPatient, setSelectedPatient] = createSignal<Patient | null>(null);

  const filteredPatients = createMemo(() => {
    const q = searchTerm().trim().toLowerCase();
    return store.patients().filter((p) => {
      if (bpjsOnly() && !p.bpjsNumber) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.nik.includes(q) ||
        (p.bpjsNumber ?? '').includes(q)
      );
    });
  });

  return (
    <div data-component="Patients" class="max-w-[1400px] mx-auto space-y-6 md:space-y-8 pb-10">
      <header class="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="text-center md:text-left">
          <h1 class="text-3xl font-extrabold text-main tracking-tight">Database Pasien</h1>
          <p class="text-muted font-medium mt-1">Total {store.patients().length} pasien terdaftar di sistem.</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/patients/add')}
          class="flex items-center justify-center gap-2 px-6 py-4 rounded-[1.5rem] text-white font-black text-sm shadow-glow transition-all hover:bg-emerald-700 active:scale-95"
          style={{ 'background-color': COLORS.primary }}
        >
          <Icon icon={Plus} size={20} /> Tambah Pasien Baru
        </button>
      </header>

      <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div class="md:col-span-9 relative">
          <Icon icon={Search} size={20} class="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Cari NAMA, NIK, atau NO. BPJS pasien..."
            class="w-full pl-14 pr-6 py-4 rounded-[1.5rem] bg-surface border border-main focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all font-medium text-main placeholder:text-muted"
            value={searchTerm()}
            onInput={(e) => setSearchTerm(e.currentTarget.value)}
          />
        </div>
        <div class="md:col-span-3 flex gap-2">
          <button
            type="button"
            onClick={() => setBpjsOnly((prev) => !prev)}
            class={`flex-1 border rounded-[1.5rem] px-4 py-4 flex items-center justify-center gap-2 font-bold text-sm transition-all shadow-soft ${
              bpjsOnly()
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-surface border-main text-main hover:bg-surface-hover'
            }`}
          >
            <Icon icon={Filter} size={18} /> {bpjsOnly() ? 'Filter: BPJS' : 'Semua Pasien'}
          </button>
        </div>
      </div>

      <PatientTable patients={filteredPatients()} onOpenCard={setSelectedPatient} />
      <PatientMobileList patients={filteredPatients()} onOpenCard={setSelectedPatient} />

      <Show when={selectedPatient()}>
        {(patient) => <DigitalCardModal patient={patient()} onClose={() => setSelectedPatient(null)} />}
      </Show>
    </div>
  );
}

export default Patients;
