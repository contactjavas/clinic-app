import { For } from 'solid-js';
import { Search, ChevronRight } from 'lucide';
import type { Doctor, Patient, Visit } from '../../types';
import Icon from '../common/Icon';

export interface EnrichedVisit extends Visit {
  patient?: Patient;
  doctor?: Doctor;
}

interface RecordSidebarProps {
  visits: EnrichedVisit[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  searchTerm: string;
  onSearchChange: (val: string) => void;
}

export function RecordSidebar(props: RecordSidebarProps) {
  return (
    <div data-component="RecordSidebar" class="flex flex-col gap-4 overflow-hidden h-full">
      <div class="bg-surface p-4 rounded-[1.5rem] border border-main shadow-sm flex items-center gap-3">
        <Icon icon={Search} size={20} class="text-muted" />
        <input
          type="text"
          placeholder="Cari pasien..."
          class="flex-1 bg-transparent border-none focus:ring-0 focus:outline-none text-sm font-semibold text-main placeholder:text-muted"
          value={props.searchTerm}
          onInput={(e) => props.onSearchChange(e.currentTarget.value)}
        />
      </div>
      <div class="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
        <For each={props.visits}>
          {(visit) => {
            const isSelected = () => props.selectedId === visit.id;
            return (
              <button
                type="button"
                onClick={() => props.onSelect(visit.id)}
                class={`w-full text-left p-5 rounded-[2.5rem] border transition-all duration-300 ${
                  isSelected()
                    ? 'bg-emerald-600 border-emerald-600 shadow-lg text-white'
                    : 'bg-surface border-main hover:border-emerald-500 group text-main'
                }`}
              >
                <div class="flex justify-between items-start mb-3">
                  <div
                    class={`px-3 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest ${
                      isSelected() ? 'bg-white/20 text-white' : 'bg-input text-muted'
                    }`}
                  >
                    {visit.date}
                  </div>
                  <span
                    class={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase ${
                      isSelected() ? 'bg-emerald-400/30 text-emerald-50' : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {visit.status}
                  </span>
                </div>
                <h4 class="font-extrabold text-base truncate mb-1">{visit.patient?.name}</h4>
                <div
                  class={`mt-4 pt-4 border-t flex items-center justify-between ${
                    isSelected() ? 'border-white/10' : 'border-main'
                  }`}
                >
                  <span class="text-[10px] font-bold uppercase tracking-wider">No: {visit.queueNumber}</span>
                  <Icon icon={ChevronRight} size={14} class={isSelected() ? 'text-white' : 'text-muted'} />
                </div>
              </button>
            );
          }}
        </For>
      </div>
    </div>
  );
}

export default RecordSidebar;
