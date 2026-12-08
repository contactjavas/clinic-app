import { For, Show, createSignal } from 'solid-js';
import { Brain, Search, ChevronDown, ChevronUp } from 'lucide';
import { getIcd10Suggestions, type IcdSuggestion } from '../../services/geminiService';
import Icon from '../common/Icon';

interface AiAnalysisPanelProps {
  onAnalyze: () => void;
  isLoading: boolean;
  insight: string | null;
  symptoms: string;
  labResults: Record<string, unknown>;
  onSelectIcd?: (item: IcdSuggestion) => void;
}

export function AiAnalysisPanel(props: AiAnalysisPanelProps) {
  const [icdSuggestions, setIcdSuggestions] = createSignal<IcdSuggestion[]>([]);
  const [isIcdLoading, setIsIcdLoading] = createSignal(false);
  const [showIcd, setShowIcd] = createSignal(false);

  const handleGetIcdSuggestions = async () => {
    setIsIcdLoading(true);
    setShowIcd(true);
    const suggestions = await getIcd10Suggestions(props.symptoms, props.labResults);
    setIcdSuggestions(suggestions);
    setIsIcdLoading(false);
  };

  return (
    <div data-component="AiAnalysisPanel" class="space-y-4">
      <div class="p-6 sm:p-8 rounded-[2.5rem] bg-gradient-to-br from-slate-900 to-slate-800 text-white relative overflow-hidden group">
        <div class="relative z-10">
          <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div class="flex items-center gap-4">
              <div class="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Icon icon={Brain} size={24} />
              </div>
              <div>
                <h4 class="font-black text-lg tracking-tight">Health Insights AI</h4>
                <p class="text-xs font-bold text-emerald-400 uppercase tracking-widest">
                  Analisis Vitals &amp; Keluhan
                </p>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleGetIcdSuggestions}
                disabled={isIcdLoading()}
                class="px-4 py-2.5 bg-white/5 hover:bg-white/10 backdrop-blur-md rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/10 flex items-center gap-2"
              >
                <Show
                  when={!isIcdLoading()}
                  fallback={<span>Searching...</span>}
                >
                  <Icon icon={Search} size={14} /> Sugesti ICD-10
                </Show>
              </button>
              <button
                type="button"
                onClick={() => props.onAnalyze()}
                disabled={props.isLoading}
                class="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-xs font-black transition-all shadow-lg shadow-emerald-900/40"
              >
                {props.isLoading ? 'Menganalisis...' : 'Analisis AI'}
              </button>
            </div>
          </div>

          <Show when={props.insight}>
            <div class="p-6 bg-white/5 rounded-2xl border border-white/10 text-slate-300 text-sm leading-relaxed whitespace-pre-line animate-fade-in mb-4">
              {props.insight}
            </div>
          </Show>

          <Show when={showIcd()}>
            <div class="mt-4 animate-fade-in overflow-hidden border-t border-white/10 pt-6">
              <div class="flex items-center justify-between mb-4">
                <h5 class="text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                  Saran ICD-10 Berdasarkan AI
                </h5>
                <button
                  type="button"
                  onClick={() => setShowIcd((prev) => !prev)}
                  class="text-slate-400"
                  aria-label="Toggle ICD-10"
                >
                  <Icon icon={showIcd() ? ChevronUp : ChevronDown} size={16} />
                </button>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Show
                  when={!isIcdLoading()}
                  fallback={
                    <>
                      <div class="h-20 bg-white/5 rounded-2xl animate-pulse" />
                      <div class="h-20 bg-white/5 rounded-2xl animate-pulse" />
                      <div class="h-20 bg-white/5 rounded-2xl animate-pulse" />
                    </>
                  }
                >
                  <For each={icdSuggestions()}>
                    {(item) => (
                      <button
                        type="button"
                        onClick={() => props.onSelectIcd?.(item)}
                        class="text-left p-4 bg-white/10 border border-white/5 rounded-2xl hover:border-emerald-500/50 transition-all group"
                      >
                        <div class="flex justify-between items-start mb-2">
                          <span class="px-2 py-0.5 bg-emerald-500 rounded text-[9px] font-black text-white">
                            {item.code}
                          </span>
                          <span
                            class={`text-[8px] font-black uppercase tracking-tighter ${
                              item.confidence === 'High' ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {item.confidence}
                          </span>
                        </div>
                        <p class="text-[11px] font-bold text-slate-200 line-clamp-2 leading-tight group-hover:text-white">
                          {item.description}
                        </p>
                      </button>
                    )}
                  </For>
                </Show>
              </div>
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
}

export default AiAnalysisPanel;
