import { Show, type ParentProps } from 'solid-js';
import { ArrowLeft, Menu } from 'lucide';
import Icon from './Icon';

interface MobileTopBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  onOpenMenu?: () => void;
  rightSlot?: ParentProps['children'];
  class?: string;
}

export function MobileTopBar(props: MobileTopBarProps) {
  return (
    <header
      data-component="MobileTopBar"
      class={`sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-main px-3 sm:px-6 h-16 flex items-center justify-between gap-3 print:hidden ${
        props.class ?? ''
      }`}
    >
      <div class="flex items-center gap-3 min-w-0 flex-1">
        <Show
          when={Boolean(props.onBack)}
          fallback={
            <Show when={Boolean(props.onOpenMenu)}>
              <button
                type="button"
                onClick={() => props.onOpenMenu?.()}
                aria-label="Buka navigasi"
                class="w-10 h-10 shrink-0 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover active:scale-95 transition-all"
              >
                <Icon icon={Menu} size={20} />
              </button>
            </Show>
          }
        >
          <button
            type="button"
            onClick={() => props.onBack?.()}
            aria-label={props.backLabel ?? 'Kembali'}
            class="w-10 h-10 shrink-0 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover active:scale-95 transition-all"
          >
            <Icon icon={ArrowLeft} size={20} />
          </button>
        </Show>

        <div class="min-w-0 flex-1">
          <p class="text-[15px] sm:text-base font-black text-main tracking-tight truncate leading-tight">
            {props.title}
          </p>
          <Show when={props.subtitle}>
            <p class="text-[11px] font-bold text-muted truncate leading-tight mt-0.5">
              {props.subtitle}
            </p>
          </Show>
        </div>
      </div>

      <Show when={props.rightSlot}>
        <div class="flex items-center gap-2 shrink-0">{props.rightSlot}</div>
      </Show>
    </header>
  );
}

export default MobileTopBar;
