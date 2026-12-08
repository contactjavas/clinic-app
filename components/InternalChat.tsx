import { For, createSignal } from 'solid-js';
import { X, Send, MessageSquare } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import Icon from './common/Icon';

interface InternalChatProps {
  onClose: () => void;
}

export function InternalChat(props: InternalChatProps) {
  const store = useClinicStore();
  const [text, setText] = createSignal('');
  const [sending, setSending] = createSignal(false);

  const handleSend = async (e: SubmitEvent) => {
    e.preventDefault();
    const content = text().trim();
    if (!content || sending()) return;
    setSending(true);
    try {
      await store.sendChatMessage(content);
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      data-component="InternalChat"
      class="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 w-[calc(100vw-2rem)] sm:w-96 bg-surface border border-main rounded-[2rem] shadow-glow overflow-hidden flex flex-col max-h-[480px] animate-slide-up print:hidden"
    >
      <div class="p-4 bg-emerald-600 text-white flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <Icon icon={MessageSquare} size={18} />
          <div>
            <p class="font-black text-xs">Komunikasi Internal</p>
            <p class="text-[10px] text-emerald-100">Dokter &bull; Perawat &bull; Farmasi</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => props.onClose()}
          aria-label="Tutup chat"
          class="p-1.5 rounded-xl bg-white/15 hover:bg-white/25"
        >
          <Icon icon={X} size={16} />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-4 space-y-3 bg-app/40 scrollbar-thin">
        <For each={store.chatMessages()}>
          {(msg) => (
            <div class="bg-surface border border-main rounded-2xl p-3 space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-black text-emerald-600">{msg.sender}</span>
                <span class="text-[9px] font-bold text-muted">{msg.time}</span>
              </div>
              <p class="text-xs text-main font-medium leading-relaxed">{msg.text}</p>
            </div>
          )}
        </For>
      </div>

      <form onSubmit={handleSend} class="p-3 border-t border-main bg-surface flex items-center gap-2">
        <input
          type="text"
          value={text()}
          onInput={(e) => setText(e.currentTarget.value)}
          placeholder="Tulis pesan untuk tim..."
          class="flex-1 px-4 py-2.5 rounded-xl bg-input text-xs font-semibold text-main placeholder:text-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending()}
          aria-label="Kirim pesan"
          class="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center hover:bg-emerald-700 disabled:opacity-50"
        >
          <Icon icon={Send} size={16} />
        </button>
      </form>
    </div>
  );
}

export default InternalChat;
