import { For, Show } from 'solid-js';
import { FileCheck2, X } from 'lucide';
import type { BpjsSepRecord } from '../../types';
import Icon from '../common/Icon';

interface BpjsHistoryModalProps {
  isOpen: boolean;
  participantName: string;
  bpjsNumber: string;
  seps: BpjsSepRecord[];
  onClose: () => void;
}

export function BpjsHistoryModal(props: BpjsHistoryModalProps) {
  return (
    <Show when={props.isOpen}>
      <div
        data-component="BpjsHistoryModal"
        class="fixed inset-0 z-[140] bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div class="bg-surface border border-main rounded-[2rem] w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden shadow-glow">
          <div class="p-5 sm:p-6 border-b border-main flex items-center justify-between gap-3">
            <div>
              <p class="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                Riwayat SEP &amp; Klaim BPJS
              </p>
              <h3 class="text-lg font-black text-main">{props.participantName}</h3>
              <p class="text-xs font-mono font-bold text-muted">{props.bpjsNumber}</p>
            </div>
            <button
              type="button"
              onClick={() => props.onClose()}
              aria-label="Tutup riwayat SEP"
              class="p-2 rounded-xl bg-input text-muted hover:text-main"
            >
              <Icon icon={X} size={18} />
            </button>
          </div>

          <div class="p-5 sm:p-6 overflow-y-auto space-y-3">
            <For
              each={props.seps}
              fallback={
                <div class="py-10 text-center text-muted space-y-2">
                  <Icon icon={FileCheck2} size={32} class="mx-auto opacity-30" />
                  <p class="text-sm font-bold">Belum ada riwayat SEP untuk peserta ini.</p>
                </div>
              }
            >
              {(sep) => (
                <div class="p-4 rounded-2xl bg-input border border-main space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono text-xs font-black text-emerald-600">{sep.sepNumber}</span>
                    <span class="px-2.5 py-0.5 rounded-lg bg-surface border border-main text-[10px] font-black uppercase text-muted">
                      {sep.mode}
                    </span>
                  </div>
                  <p class="text-xs font-bold text-main">
                    {sep.poli} &bull; {sep.diagnosis}
                  </p>
                  <p class="text-[11px] font-semibold text-muted">
                    {new Date(sep.createdAt).toLocaleString('id-ID')}
                    {sep.visitId ? ` • Visit ${sep.visitId}` : ''}
                  </p>
                </div>
              )}
            </For>
          </div>
        </div>
      </div>
    </Show>
  );
}

export default BpjsHistoryModal;
