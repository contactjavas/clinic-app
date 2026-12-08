import { For, Show } from 'solid-js';
import { User, CreditCard, ExternalLink } from 'lucide';
import type { Patient } from '../../types';
import { useNavigate } from '../../services/router';
import Icon from '../common/Icon';

interface PatientMobileListProps {
  patients: Patient[];
  onOpenCard: (patient: Patient) => void;
}

export function PatientMobileList(props: PatientMobileListProps) {
  const navigate = useNavigate();

  return (
    <div data-component="PatientMobileList" class="md:hidden space-y-4">
      <For each={props.patients}>
        {(patient) => (
          <div class="bg-surface p-6 rounded-[2rem] border border-main shadow-soft space-y-4">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Icon icon={User} size={20} />
                </div>
                <div>
                  <h4 class="font-bold text-main">{patient.name}</h4>
                  <p class="text-[10px] font-bold text-muted uppercase">{patient.nik}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => props.onOpenCard(patient)}
                  class="p-2 text-muted hover:text-emerald-600"
                  aria-label="Kartu Digital"
                >
                  <Icon icon={CreditCard} size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/portal/${encodeURIComponent(patient.id)}`)}
                  class="p-2 text-muted hover:text-main"
                  aria-label="Portal Pasien"
                >
                  <Icon icon={ExternalLink} size={18} />
                </button>
              </div>
            </div>
            <div class="pt-4 border-t border-main grid grid-cols-2 gap-4">
              <div>
                <p class="text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Status BPJS</p>
                <Show
                  when={patient.bpjsNumber}
                  fallback={<span class="text-[10px] font-bold text-muted italic">UMUM</span>}
                >
                  <span class="text-[10px] font-black text-emerald-600">{patient.bpjsNumber}</span>
                </Show>
              </div>
              <div class="text-right">
                <p class="text-[9px] font-bold text-muted uppercase tracking-widest mb-1">Telepon</p>
                <p class="text-[10px] font-bold text-main">{patient.phone}</p>
              </div>
            </div>
          </div>
        )}
      </For>
    </div>
  );
}

export default PatientMobileList;
