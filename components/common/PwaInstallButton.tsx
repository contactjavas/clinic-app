import { Show, createSignal } from 'solid-js';
import { Download, Smartphone, X } from 'lucide';
import { usePwaInstallState } from '../../services/pwaInstallService';
import { getTranslation, useLanguage } from '../../services/i18nService';
import { showToast } from '../../services/toastService';
import Icon from './Icon';

interface PwaInstallButtonProps {
  compact?: boolean;
}

export function PwaInstallButton(props: PwaInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePwaInstallState();
  const lang = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = createSignal(false);

  const label = () => getTranslation(lang(), 'install_app');

  const handleInstall = async () => {
    const accepted = await install();
    if (accepted) {
      showToast('Aplikasi Klinik Aisiyah berhasil dipasang.', 'success');
    }
  };

  return (
    <Show when={!isInstalled()}>
      <Show
        when={isInstallable()}
        fallback={
          <Show when={isIOS()}>
            <div data-component="PwaInstallButton" class="inline-flex">
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                class={
                  props.compact
                    ? 'h-10 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 hover:bg-emerald-600 hover:text-white transition-all'
                    : 'px-4 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-xs font-black uppercase tracking-wider flex items-center gap-2 hover:bg-emerald-600 hover:text-white transition-all'
                }
              >
                <Icon icon={Smartphone} size={15} />
                <span>{label()}</span>
              </button>

              <Show when={showIOSGuide()}>
                <div class="fixed inset-0 z-[160] bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
                  <div class="w-full max-w-sm rounded-[2rem] bg-surface border border-main p-6 shadow-glow space-y-4">
                    <div class="flex items-center justify-between">
                      <h3 class="text-base font-black text-main">Pasang di iPhone / iPad</h3>
                      <button
                        type="button"
                        onClick={() => setShowIOSGuide(false)}
                        aria-label="Tutup panduan pasang"
                        class="p-2 rounded-xl bg-input text-muted hover:text-main"
                      >
                        <Icon icon={X} size={16} />
                      </button>
                    </div>
                    <p class="text-xs font-semibold text-muted leading-relaxed">
                      1. Ketuk tombol <strong class="text-main">Share</strong> di bilah Safari.
                      <br />
                      2. Gulir ke bawah lalu pilih <strong class="text-main">Add to Home Screen</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowIOSGuide(false)}
                      class="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase tracking-widest"
                    >
                      Mengerti
                    </button>
                  </div>
                </div>
              </Show>
            </div>
          </Show>
        }
      >
        <button
          data-component="PwaInstallButton"
          type="button"
          onClick={() => void handleInstall()}
          class={
            props.compact
              ? 'h-10 px-3 rounded-xl bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-soft hover:bg-emerald-700 transition-all'
              : 'px-4 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 shadow-glow hover:bg-emerald-700 transition-all'
          }
        >
          <Icon icon={Download} size={15} />
          <span>{label()}</span>
        </button>
      </Show>
    </Show>
  );
}

export default PwaInstallButton;
