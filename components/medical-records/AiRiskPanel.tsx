import { For, Show } from 'solid-js';
import { ShieldAlert, TrendingUp, CheckCircle, AlertTriangle } from 'lucide';
import type { RiskAssessment } from '../../services/geminiService';
import Icon from '../common/Icon';

interface AiRiskPanelProps {
  data: RiskAssessment | null;
  isLoading: boolean;
}

export function AiRiskPanel(props: AiRiskPanelProps) {
  const scoreColor = () => {
    const score = props.data?.score ?? 0;
    if (score < 4) return 'text-emerald-500';
    if (score < 7) return 'text-amber-500';
    return 'text-rose-500';
  };

  return (
    <Show
      when={!props.isLoading}
      fallback={
        <div
          data-component="AiRiskPanel"
          class="bg-surface p-8 rounded-[3rem] border border-main animate-pulse flex flex-col items-center gap-4"
        >
          <div class="w-16 h-16 bg-input rounded-full" />
          <div class="h-4 w-32 bg-input rounded" />
        </div>
      }
    >
      <Show when={props.data}>
        {(data) => (
          <div
            data-component="AiRiskPanel"
            class="bg-surface p-6 sm:p-8 rounded-[3rem] border border-main shadow-glow space-y-6 animate-fade-in"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 bg-rose-500/10 text-rose-500 rounded-xl flex items-center justify-center">
                  <Icon icon={ShieldAlert} size={20} />
                </div>
                <h4 class="font-black text-main text-sm uppercase tracking-widest">AI Patient Risk Score</h4>
              </div>
              <span class={`text-3xl font-black ${scoreColor()}`}>{data().score}/10</span>
            </div>

            <div class="p-4 bg-input rounded-2xl border border-main flex items-center gap-3">
              <Icon icon={TrendingUp} size={18} class={scoreColor()} />
              <div>
                <p class="text-[10px] font-black text-muted uppercase tracking-widest">Status Risiko</p>
                <p class={`font-black uppercase text-xs ${scoreColor()}`}>{data().level} RISK</p>
              </div>
            </div>

            <div class="space-y-4">
              <div>
                <p class="text-[9px] font-black text-muted uppercase tracking-widest mb-2 px-1">
                  Temuan Klinis
                </p>
                <div class="space-y-2">
                  <For each={data().findings}>
                    {(finding) => (
                      <div class="flex items-start gap-2 text-xs font-bold text-main">
                        <Icon icon={AlertTriangle} size={12} class="mt-0.5 text-amber-500 shrink-0" />
                        <span>{finding}</span>
                      </div>
                    )}
                  </For>
                </div>
              </div>

              <div>
                <p class="text-[9px] font-black text-muted uppercase tracking-widest mb-2 px-1">
                  Rekomendasi Tindakan
                </p>
                <div class="space-y-2">
                  <For each={data().recommendations}>
                    {(rec) => (
                      <div class="flex items-start gap-2 text-xs font-medium text-muted">
                        <Icon icon={CheckCircle} size={12} class="mt-0.5 text-emerald-500 shrink-0" />
                        <span>{rec}</span>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </div>
          </div>
        )}
      </Show>
    </Show>
  );
}

export default AiRiskPanel;
