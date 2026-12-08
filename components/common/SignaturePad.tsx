import { createSignal } from 'solid-js';
import { Eraser, Check } from 'lucide';
import Icon from './Icon';

interface SignaturePadProps {
  onSave: (dataUrl: string) => void;
  onClear?: () => void;
}

export function SignaturePad(props: SignaturePadProps) {
  let canvasEl: HTMLCanvasElement | undefined;
  const [isDrawing, setIsDrawing] = createSignal(false);
  const [hasStrokes, setHasStrokes] = createSignal(false);

  const getPoint = (e: PointerEvent) => {
    if (!canvasEl) return { x: 0, y: 0 };
    const rect = canvasEl.getBoundingClientRect();
    const scaleX = canvasEl.width / rect.width;
    const scaleY = canvasEl.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: PointerEvent) => {
    if (!canvasEl) return;
    canvasEl.setPointerCapture(e.pointerId);
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!isDrawing() || !canvasEl) return;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    setHasStrokes(true);
  };

  const handlePointerUp = () => {
    if (!isDrawing() || !canvasEl) return;
    setIsDrawing(false);
    if (hasStrokes()) {
      props.onSave(canvasEl.toDataURL('image/png'));
    }
  };

  const handleClear = () => {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');
    ctx?.clearRect(0, 0, canvasEl.width, canvasEl.height);
    setHasStrokes(false);
    props.onClear?.();
  };

  return (
    <div data-component="SignaturePad" class="space-y-3">
      <div class="flex items-center justify-between">
        <p class="text-[10px] font-black text-muted uppercase tracking-widest">Tanda Tangan Digital Dokter</p>
        <div class="flex gap-2">
          <button
            type="button"
            onClick={handleClear}
            class="px-3 py-1.5 rounded-xl bg-input border border-main text-[10px] font-black text-muted hover:text-main flex items-center gap-1"
          >
            <Icon icon={Eraser} size={12} /> Hapus
          </button>
          <button
            type="button"
            onClick={() => canvasEl && props.onSave(canvasEl.toDataURL('image/png'))}
            class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1"
          >
            <Icon icon={Check} size={12} /> Kunci
          </button>
        </div>
      </div>

      <canvas
        ref={canvasEl}
        width={480}
        height={160}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        class="w-full h-36 bg-input rounded-2xl border-2 border-dashed border-main touch-none cursor-crosshair"
      />
    </div>
  );
}

export default SignaturePad;
