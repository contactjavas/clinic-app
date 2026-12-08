import { Show } from 'solid-js';
import { CheckCircle2, AlertCircle, Activity, FileText, Loader2, Info } from 'lucide';
import type { BiometricPatientData } from './BiometricAuth';
import Icon from '../common/Icon';

interface BpjsParticipantCardProps {
  participant: BiometricPatientData;
  sepCount: number;
  registering: boolean;
  issuingSep: boolean;
  onOpenHistory: () => void;
  onRegisterQueue: () => void;
  onIssueSep: () => void;
}

export function BpjsParticipantCard(props: BpjsParticipantCardProps) {
  const isActive = () => props.participant.status === 'AKTIF';

  return (
    <div data-component="BpjsParticipantCard" class="mt-8 animate-fade-in relative z-10 space-y-4">
      <Show when={props.participant.notice}>
        <div class="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 text-xs font-bold flex items-start gap-2.5">
          <Icon icon={Info} size={16} class="shrink-0 mt-0.5" />
          <span>{props.participant.notice}</span>
        </div>
      </Show>

      <div
        class={`p-6 sm:p-8 rounded-[2.5rem] border-2 flex flex-col gap-6 ${
          isActive() ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-rose-500/5 border-rose-500/20'
        }`}
      >
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-main/20 pb-5">
          <div class="flex items-center gap-4">
            <div
              class={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-soft ${
                isActive() ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
              }`}
            >
              <Icon icon={isActive() ? CheckCircle2 : AlertCircle} size={30} />
            </div>
            <div>
              <div class="flex items-center gap-2">
                <p
                  class={`text-[10px] font-black uppercase tracking-[0.2em] ${
                    isActive() ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  Status Peserta
                </p>
                <span class="px-2 py-0.5 rounded-md bg-surface border border-main text-[9px] font-black uppercase text-muted">
                  {props.participant.mode}
                </span>
              </div>
              <h3 class="text-2xl sm:text-3xl font-black tracking-tighter text-main">
                {props.participant.status}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => props.onOpenHistory()}
            class="px-5 py-3 bg-surface border border-main text-main rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-surface-hover transition-all shadow-soft"
          >
            Lihat Histori SEP ({props.sepCount})
          </button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5">
          <div class="space-y-1">
            <p class="text-[10px] text-muted uppercase font-black tracking-widest">Nama Lengkap</p>
            <p class="text-lg sm:text-xl font-black text-main tracking-tight">{props.participant.name}</p>
          </div>
          <div class="space-y-1">
            <p class="text-[10px] text-muted uppercase font-black tracking-widest">Nomor Peserta</p>
            <p class="text-lg sm:text-xl font-black text-main tracking-tight font-mono">
              {props.participant.insuranceNumber}
            </p>
          </div>
          <div class="space-y-1">
            <p class="text-[10px] text-muted uppercase font-black tracking-widest">Jenis Peserta / Kelas</p>
            <p class="text-main font-bold text-sm">
              {props.participant.type} &bull; <span class="text-emerald-500">{props.participant.kelas}</span>
            </p>
          </div>
          <div class="space-y-1">
            <p class="text-[10px] text-muted uppercase font-black tracking-widest">Faskes Tingkat 1</p>
            <p class="text-main font-bold text-sm">{props.participant.faskes}</p>
          </div>
        </div>

        <div class="flex flex-col md:flex-row gap-4 pt-5 border-t border-main/20">
          <button
            type="button"
            disabled={props.registering}
            class="flex-1 px-6 py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-glow flex items-center justify-center gap-2.5 active:scale-[0.98] disabled:opacity-60"
            onClick={() => props.onRegisterQueue()}
          >
            <Icon
              icon={props.registering ? Loader2 : Activity}
              size={18}
              class={props.registering ? 'animate-spin' : ''}
            />
            {props.registering ? 'Mendaftarkan...' : 'Daftarkan Antrian BPJS'}
          </button>
          <button
            type="button"
            disabled={props.issuingSep}
            onClick={() => props.onIssueSep()}
            class="flex-1 px-6 py-4 bg-surface text-emerald-600 border-2 border-emerald-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-500/10 transition-all flex items-center justify-center gap-2.5 active:scale-[0.98] disabled:opacity-60"
          >
            <Icon
              icon={props.issuingSep ? Loader2 : FileText}
              size={18}
              class={props.issuingSep ? 'animate-spin' : ''}
            />
            {props.issuingSep ? 'Menerbitkan...' : 'Terbitkan SEP Manual'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default BpjsParticipantCard;
