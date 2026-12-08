import { For, Show } from 'solid-js';
import { User, CreditCard, ExternalLink } from 'lucide';
import type { Patient } from '../../types';
import { useNavigate } from '../../services/router';
import Icon from '../common/Icon';

interface PatientTableProps {
  patients: Patient[];
  onOpenCard: (patient: Patient) => void;
}

export function PatientTable(props: PatientTableProps) {
  const navigate = useNavigate();

  return (
    <div
      data-component="PatientTable"
      class="hidden md:block bg-surface rounded-[2.5rem] border border-main shadow-soft overflow-hidden"
    >
      <div class="overflow-x-auto">
        <table class="w-full text-left">
          <thead>
            <tr class="bg-surface-hover border-b border-main text-muted text-[10px] font-bold uppercase tracking-[0.2em]">
              <th class="px-8 py-6">Pasien &amp; Identitas</th>
              <th class="px-8 py-6">Data Kelahiran</th>
              <th class="px-8 py-6">Kontak &amp; Alamat</th>
              <th class="px-8 py-6">No. BPJS</th>
              <th class="px-8 py-6 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-main">
            <For each={props.patients}>
              {(patient) => (
                <tr class="hover:bg-surface-hover/50 transition-colors group">
                  <td class="px-8 py-6">
                    <div class="flex items-center gap-4">
                      <div class="w-10 h-10 rounded-xl bg-input flex items-center justify-center text-muted group-hover:bg-emerald-500/10 group-hover:text-emerald-600 transition-colors">
                        <Icon icon={User} size={18} />
                      </div>
                      <div>
                        <div class="font-extrabold text-main">{patient.name}</div>
                        <div class="text-[10px] font-bold text-muted tracking-wider mt-0.5">{patient.nik}</div>
                      </div>
                    </div>
                  </td>
                  <td class="px-8 py-6">
                    <div class="text-sm font-bold text-main">{patient.dob}</div>
                    <div class="text-[10px] font-bold text-muted uppercase tracking-tighter mt-1">
                      {patient.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                    </div>
                  </td>
                  <td class="px-8 py-6">
                    <div class="text-sm font-bold text-main">{patient.phone}</div>
                    <div class="text-[10px] font-medium text-muted max-w-[180px] truncate mt-1">{patient.address}</div>
                  </td>
                  <td class="px-8 py-6">
                    <Show
                      when={patient.bpjsNumber}
                      fallback={
                        <span class="text-[10px] font-bold text-muted/30 uppercase italic">Non-BPJS</span>
                      }
                    >
                      <div class="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-600 rounded-lg text-[10px] font-black uppercase tracking-wider border border-emerald-500/20">
                        {patient.bpjsNumber}
                      </div>
                    </Show>
                  </td>
                  <td class="px-8 py-6 text-center">
                    <div class="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => props.onOpenCard(patient)}
                        class="p-2 text-muted hover:text-emerald-600 transition-colors"
                        title="Digital Card"
                      >
                        <Icon icon={CreditCard} size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/portal/${encodeURIComponent(patient.id)}`)}
                        class="p-2 text-muted hover:text-main transition-colors"
                        title="Portal Pasien"
                      >
                        <Icon icon={ExternalLink} size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PatientTable;
