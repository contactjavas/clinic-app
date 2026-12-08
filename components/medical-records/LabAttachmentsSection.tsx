import { For, Show, createMemo, createSignal, onCleanup } from 'solid-js';
import { FileText, Upload, Trash2, Eye, Download, Loader2, X } from 'lucide';
import type { LabAttachment } from '../../types';
import { useClinicStore } from '../../services/clinicStore';
import { showToast } from '../../services/toastService';
import Icon from '../common/Icon';

interface LabAttachmentsSectionProps {
  visitId: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

export function LabAttachmentsSection(props: LabAttachmentsSectionProps) {
  const store = useClinicStore();
  const [isUploading, setIsUploading] = createSignal(false);
  const [loadingId, setLoadingId] = createSignal<string | null>(null);
  const [preview, setPreview] = createSignal<{
    attachment: LabAttachment;
    objectUrl: string;
  } | null>(null);

  let fileInputEl: HTMLInputElement | undefined;

  const attachments = createMemo(() =>
    store.labAttachments().filter((att) => att.visitId === props.visitId)
  );

  const closePreview = () => {
    const current = preview();
    if (current) {
      URL.revokeObjectURL(current.objectUrl);
      setPreview(null);
    }
  };

  onCleanup(closePreview);

  const handleFileChange = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.has(file.type)) {
      showToast('Format file harus PDF, PNG, JPG, atau WEBP.', 'error');
      return;
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      showToast('Ukuran file maksimal 5 MB.', 'error');
      return;
    }

    setIsUploading(true);
    try {
      const base64Data = await readFileAsBase64(file);
      await store.uploadLabAttachment({
        visitId: props.visitId,
        fileName: file.name,
        mimeType: file.type,
        base64Data,
      });
      showToast(`Dokumen ${file.name} berhasil disimpan ke server.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah dokumen lab.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenPreview = async (att: LabAttachment) => {
    setLoadingId(att.id);
    try {
      const res = await store.getLabAttachmentContent(att.id);
      closePreview();
      const objectUrl = base64ToBlobUrl(res.base64Data, res.attachment.mimeType);
      setPreview({ attachment: res.attachment, objectUrl });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuka pratinjau dokumen.', 'error');
    } finally {
      setLoadingId(null);
    }
  };

  const handleDownload = async (att: LabAttachment) => {
    setLoadingId(att.id);
    try {
      const res = await store.getLabAttachmentContent(att.id);
      const url = base64ToBlobUrl(res.base64Data, res.attachment.mimeType);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = res.attachment.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunduh dokumen.', 'error');
    } finally {
      setLoadingId(null);
    }
  };

  const handleRemove = async (att: LabAttachment) => {
    setLoadingId(att.id);
    try {
      await store.deleteLabAttachment(att.id);
      showToast(`Lampiran ${att.fileName} dihapus.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus lampiran.', 'error');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div data-component="LabAttachmentsSection" class="bg-input/30 p-6 rounded-[2rem] border border-main border-dashed">
      <input
        ref={fileInputEl}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        class="hidden"
      />
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-2xl bg-surface border border-main flex items-center justify-center text-muted shrink-0">
            <Icon icon={FileText} size={24} />
          </div>
          <div>
            <h4 class="text-sm font-black text-main">Lampiran Dokumen Lab</h4>
            <p class="text-[10px] font-bold text-muted uppercase">
              Upload PDF atau foto hasil lab (maks. 5 MB)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => fileInputEl?.click()}
          disabled={isUploading()}
          class="px-6 py-3 bg-surface border-2 border-emerald-500/50 text-emerald-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all shadow-soft flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Show
            when={isUploading()}
            fallback={
              <>
                <Icon icon={Upload} size={16} /> Pilih File
              </>
            }
          >
            <Icon icon={Loader2} size={16} class="animate-spin" /> Mengunggah...
          </Show>
        </button>
      </div>

      <Show when={attachments().length > 0}>
        <div class="mt-6 space-y-2">
          <For each={attachments()}>
            {(file) => (
              <div class="bg-surface p-3 rounded-xl border border-main flex items-center justify-between gap-3 animate-fade-in">
                <div class="flex items-center gap-3 min-w-0">
                  <Icon icon={FileText} size={16} class="text-emerald-500 shrink-0" />
                  <div class="min-w-0">
                    <p class="text-xs font-bold text-main truncate">{file.fileName}</p>
                    <p class="text-[10px] font-semibold text-muted">
                      {formatFileSize(file.fileSize)} &bull; {file.uploadedBy}
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={loadingId() === file.id}
                    onClick={() => void handleOpenPreview(file)}
                    aria-label={`Lihat ${file.fileName}`}
                    class="p-2 text-muted hover:text-emerald-600 disabled:opacity-50"
                  >
                    <Icon icon={loadingId() === file.id ? Loader2 : Eye} size={16} class={loadingId() === file.id ? 'animate-spin' : ''} />
                  </button>
                  <button
                    type="button"
                    disabled={loadingId() === file.id}
                    onClick={() => void handleDownload(file)}
                    aria-label={`Unduh ${file.fileName}`}
                    class="p-2 text-muted hover:text-sky-600 disabled:opacity-50"
                  >
                    <Icon icon={Download} size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={loadingId() === file.id}
                    onClick={() => void handleRemove(file)}
                    aria-label={`Hapus ${file.fileName}`}
                    class="p-2 text-muted hover:text-rose-600 disabled:opacity-50"
                  >
                    <Icon icon={Trash2} size={16} />
                  </button>
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>

      <Show when={preview()}>
        {(item) => (
          <div class="fixed inset-0 z-[130] bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div class="bg-surface border border-main rounded-[2rem] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-glow">
              <div class="p-4 sm:p-5 border-b border-main flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <h4 class="text-sm font-black text-main truncate">{item().attachment.fileName}</h4>
                  <p class="text-[11px] font-semibold text-muted">
                    {formatFileSize(item().attachment.fileSize)} &bull; {item().attachment.mimeType}
                  </p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <a
                    href={item().objectUrl}
                    download={item().attachment.fileName}
                    class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"
                  >
                    <Icon icon={Download} size={14} /> Unduh
                  </a>
                  <button
                    type="button"
                    onClick={closePreview}
                    aria-label="Tutup pratinjau dokumen"
                    class="p-2 rounded-xl bg-input text-muted hover:text-main"
                  >
                    <Icon icon={X} size={18} />
                  </button>
                </div>
              </div>
              <div class="flex-1 overflow-auto bg-input p-3 min-h-[360px] flex items-center justify-center">
                <Show
                  when={item().attachment.mimeType === 'application/pdf'}
                  fallback={
                    <img
                      src={item().objectUrl}
                      alt={item().attachment.fileName}
                      class="max-w-full max-h-[70vh] rounded-xl object-contain"
                    />
                  }
                >
                  <iframe
                    src={item().objectUrl}
                    title={item().attachment.fileName}
                    class="w-full h-[70vh] rounded-xl bg-white border border-main"
                  />
                </Show>
              </div>
            </div>
          </div>
        )}
      </Show>
    </div>
  );
}

export default LabAttachmentsSection;
