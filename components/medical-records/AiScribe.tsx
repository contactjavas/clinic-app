import { Show, createSignal, onCleanup } from 'solid-js';
import { Mic, MicOff, Brain, Trash2, Wand2, Loader2 } from 'lucide';
import { summarizeMedicalTranscript, type ScribeSummary } from '../../services/geminiService';
import { showToast } from '../../services/toastService';
import Icon from '../common/Icon';

interface AiScribeProps {
  onScribeComplete: (summary: ScribeSummary) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AiScribe(props: AiScribeProps) {
  const [isActive, setIsActive] = createSignal(false);
  const [transcript, setTranscript] = createSignal('');
  const [isSummarizing, setIsSummarizing] = createSignal(false);

  let recognition: SpeechRecognitionInstance | null = null;

  const releaseRecognition = () => {
    if (recognition) {
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onresult = null;
      recognition.stop();
      recognition = null;
    }
  };

  const stopScribe = () => {
    releaseRecognition();
    setIsActive(false);
  };

  onCleanup(() => {
    releaseRecognition();
  });

  const startScribe = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance }).webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast('Browser tidak mendukung dikte suara. Anda dapat mengetik transkrip langsung di bawah.', 'info');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'id-ID';
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (event) => {
        let added = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          added += event.results[i][0]?.transcript ?? '';
        }
        if (added.trim()) {
          setTranscript((prev) => `${prev} ${added.trim()}`.trim());
        }
      };
      rec.onerror = () => {
        stopScribe();
        showToast('Perekaman suara berhenti. Periksa izin mikrofon.', 'warning');
      };
      rec.onend = () => {
        setIsActive(false);
      };
      rec.start();
      recognition = rec;
      setIsActive(true);
    } catch {
      showToast('Gagal mengaktifkan mikrofon.', 'error');
    }
  };

  const handleSummarize = async () => {
    if (!transcript().trim() || isSummarizing()) return;
    setIsSummarizing(true);
    try {
      const result = await summarizeMedicalTranscript(transcript());
      props.onScribeComplete(result);
      setTranscript('');
      showToast('Catatan SOAP berhasil dibuat dari transkrip.', 'success');
    } catch (err) {
      console.error('Summarization error:', err);
      showToast(err instanceof Error ? err.message : 'Gagal merangkum transkrip.', 'error');
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <div
      data-component="AiScribe"
      class="bg-surface rounded-[2rem] md:rounded-[2.5rem] border border-main p-6 md:p-8 shadow-main space-y-6"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-4">
          <div
            class={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
              isActive() ? 'bg-rose-500 text-white animate-pulse' : 'bg-emerald-500/10 text-emerald-500'
            }`}
          >
            <Icon icon={Brain} size={24} />
          </div>
          <div>
            <h4 class="font-black text-main tracking-tight">AI Medical Scribe</h4>
            <p class="text-[10px] font-bold text-muted uppercase tracking-widest">
              Dictation &amp; Server-Side SOAP Summary
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => (isActive() ? stopScribe() : startScribe())}
          class={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${
            isActive()
              ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20'
              : 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
          }`}
        >
          <Show
            when={isActive()}
            fallback={
              <>
                <Icon icon={Mic} size={14} /> Start Scribe
              </>
            }
          >
            <Icon icon={MicOff} size={14} /> Stop Scribe
          </Show>
        </button>
      </div>

      <textarea
        rows={4}
        value={transcript()}
        onInput={(e) => setTranscript(e.currentTarget.value)}
        placeholder="Klik 'Start Scribe' untuk dikte percakapan atau ketik ringkasan anamnesis di sini..."
        class="w-full bg-input rounded-2xl p-5 border border-main text-sm text-main leading-relaxed focus:outline-none focus:border-emerald-500 placeholder:text-muted/60"
      />

      <Show when={transcript().trim() && !isActive()}>
        <div class="flex gap-2">
          <button
            type="button"
            onClick={handleSummarize}
            disabled={isSummarizing()}
            class="flex-1 py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
          >
            <Show
              when={isSummarizing()}
              fallback={
                <>
                  <Icon icon={Wand2} size={16} /> Generate SOAP Note
                </>
              }
            >
              <Icon icon={Loader2} size={16} class="animate-spin" />
            </Show>
          </button>
          <button
            type="button"
            onClick={() => setTranscript('')}
            aria-label="Hapus transkrip"
            class="p-3.5 bg-rose-500/10 text-rose-500 rounded-2xl transition-all hover:bg-rose-500/20"
          >
            <Icon icon={Trash2} size={20} />
          </button>
        </div>
      </Show>
    </div>
  );
}

export default AiScribe;
