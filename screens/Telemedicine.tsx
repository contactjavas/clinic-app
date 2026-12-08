import { For, Show, createMemo, createSignal } from 'solid-js';
import { Calendar, FileText, Loader2, Send, ShieldCheck, User } from 'lucide';
import { useClinicStore } from '../services/clinicStore';
import { getTranslation, useLanguage } from '../services/i18nService';
import { showToast } from '../services/toastService';
import TelemedicineVideoRoom from '../components/telemedicine/TelemedicineVideoRoom';
import Icon from '../components/common/Icon';

export function Telemedicine() {
  const store = useClinicStore();
  const lang = useLanguage();
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(lang(), key);

  const [selectedSessionId, setSelectedSessionId] = createSignal<string>('');
  const [manualVisitId, setManualVisitId] = createSignal<string>('');
  const [noteInput, setNoteInput] = createSignal('');
  const [savingNote, setSavingNote] = createSignal(false);

  const teleSessions = createMemo(() => {
    const tele = store.reservations().filter((r) => r.type === 'TELEMEDICINE');
    return tele.length > 0 ? tele : store.reservations().slice(0, 4);
  });

  const activeSession = createMemo(() => {
    const list = teleSessions();
    return list.find((s) => s.id === selectedSessionId()) ?? list[0] ?? null;
  });

  const matchedPatient = createMemo(() => {
    const sess = activeSession();
    if (!sess) return null;
    return (
      store
        .patients()
        .find(
          (p) =>
            p.name.toLowerCase() === sess.patientName.toLowerCase() ||
            p.phone === sess.patientPhone
        ) ?? null
    );
  });

  const activeVisit = createMemo(() => {
    const explicit = manualVisitId();
    if (explicit) {
      const found = store.visits().find((v) => v.id === explicit);
      if (found) return found;
    }
    const patient = matchedPatient();
    if (patient) {
      const patientVisit = store.visits().find((v) => v.patientId === patient.id);
      if (patientVisit) return patientVisit;
    }
    return store.visits()[0] ?? null;
  });

  const persistedNotes = createMemo(() => activeVisit()?.telemedicineNotes ?? []);

  const roomId = createMemo(() => {
    const sess = activeSession();
    return sess ? `TELE-${sess.id}` : 'TELE-CLINIC-01';
  });

  const visitLabel = (visitId: string) => {
    const v = store.visits().find((item) => item.id === visitId);
    if (!v) return visitId;
    const p = store.patients().find((pat) => pat.id === v.patientId);
    return `${v.queueNumber} — ${p?.name ?? v.patientId} (${v.date})`;
  };

  const handleSaveNote = async (e: SubmitEvent) => {
    e.preventDefault();
    const text = noteInput().trim();
    if (!text || savingNote()) return;

    const visit = activeVisit();
    const patient = matchedPatient();
    const sess = activeSession();

    if (!visit && !patient) {
      showToast('Pilih kunjungan pasien terlebih dahulu agar catatan tersimpan ke rekam medis.', 'warning');
      return;
    }

    setSavingNote(true);
    try {
      const result = await store.appendTelemedicineNote({
        visitId: visit?.id,
        patientId: visit?.patientId ?? patient?.id,
        doctorId: sess?.doctorId ?? visit?.doctorId,
        text,
      });
      setManualVisitId(result.visit.id);
      setNoteInput('');
      showToast(
        `Catatan medis tersimpan permanen ke kunjungan ${result.visit.queueNumber}.`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menyimpan catatan medis ke SQLite.',
        'error'
      );
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div data-component="Telemedicine" class="space-y-6 animate-fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-main tracking-tight">
            {t('telemedicine_title')}
          </h1>
          <p class="text-sm text-muted font-medium mt-1">{t('telemedicine_subtitle')}</p>
        </div>
        <span class="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500/10 text-emerald-600 text-xs font-black uppercase tracking-wider self-start">
          <Icon icon={ShieldCheck} size={16} /> WebRTC Signaling &amp; SQLite EMR
        </span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-8 space-y-5">
          <TelemedicineVideoRoom
            roomId={roomId()}
            patientName={activeSession()?.patientName || 'Pilih Pasien Telemedicine'}
            timeSlot={activeSession()?.timeSlot || 'Standby'}
          />

          <div class="bg-surface border border-main rounded-[2rem] p-5 sm:p-6 shadow-soft space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 class="text-sm font-black uppercase tracking-widest text-muted flex items-center gap-2">
                <Icon icon={FileText} size={16} class="text-emerald-600" /> Catatan Medis Cepat (EMR)
              </h2>
              <select
                aria-label="Pilih kunjungan pasien untuk menyimpan catatan"
                value={activeVisit()?.id ?? ''}
                onChange={(e) => setManualVisitId(e.currentTarget.value)}
                class="px-3.5 py-2 bg-input border border-main rounded-xl text-xs font-bold text-main focus:outline-none focus:border-emerald-500"
              >
                <For each={store.visits()}>
                  {(v) => <option value={v.id}>{visitLabel(v.id)}</option>}
                </For>
              </select>
            </div>

            <form onSubmit={handleSaveNote} class="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={noteInput()}
                onInput={(e) => setNoteInput(e.currentTarget.value)}
                placeholder="Tulis keluhan, anjuran terapi, atau rencana kontrol (tersimpan ke Visit SQLite)..."
                class="flex-1 px-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={savingNote()}
                class="px-5 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Icon icon={savingNote() ? Loader2 : Send} size={15} class={savingNote() ? 'animate-spin' : ''} />
                {savingNote() ? 'Menyimpan...' : t('save')}
              </button>
            </form>

            <Show
              when={persistedNotes().length > 0}
              fallback={
                <p class="text-xs font-semibold text-muted pt-1">
                  Belum ada catatan telemedicine pada kunjungan ini. Catatan baru otomatis tersinkron ke Rekam Medis.
                </p>
              }
            >
              <div class="space-y-2 pt-2">
                <For each={persistedNotes()}>
                  {(note) => (
                    <div class="p-3.5 rounded-xl bg-input border border-main text-xs font-semibold text-main flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p class="text-main">{note.text}</p>
                        <p class="text-[10px] font-bold text-muted mt-0.5">
                          {note.author} &bull; {note.date}
                        </p>
                      </div>
                      <span class="text-emerald-600 font-black shrink-0">{note.time} WIB</span>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </div>
        </div>

        <aside class="lg:col-span-4 bg-surface border border-main rounded-[2rem] p-5 sm:p-6 shadow-soft space-y-4">
          <h2 class="text-sm font-black uppercase tracking-widest text-muted flex items-center gap-2">
            <Icon icon={Calendar} size={16} class="text-emerald-600" /> Antrian Telemedicine
          </h2>
          <div class="space-y-3">
            <For
              each={teleSessions()}
              fallback={<p class="text-xs font-bold text-muted py-8 text-center">Belum ada jadwal telemedicine.</p>}
            >
              {(sess) => {
                const isSelected = () => activeSession()?.id === sess.id;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSessionId(sess.id);
                      setManualVisitId('');
                    }}
                    class={`w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                      isSelected()
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-input border-main hover:border-emerald-500/30'
                    }`}
                  >
                    <div class="w-10 h-10 rounded-xl bg-surface border border-main flex items-center justify-center text-emerald-600 shrink-0">
                      <Icon icon={User} size={18} />
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="text-sm font-black text-main truncate">{sess.patientName}</p>
                      <p class="text-[11px] font-bold text-muted">
                        {sess.date} &bull; {sess.timeSlot} WIB
                      </p>
                    </div>
                  </button>
                );
              }}
            </For>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default Telemedicine;
