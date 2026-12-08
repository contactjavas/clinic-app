import { For, Show, createSignal, isHydrating } from 'solid-js';
import { isServer } from '@solidjs/web';
import { KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide';
import { getAuthStatusFn, type AuthStatusResponse } from '../server/authFunctions';
import {
  claimInitialPasscode,
  hydrateSessionFromServer,
  loginWithPasscode,
  type UserRole,
} from '../services/authService';
import { showToast } from '../services/toastService';
import Icon from './common/Icon';

const ROLE_OPTIONS: Array<{ role: UserRole; label: string; desc: string }> = [
  { role: 'ADMIN', label: 'Admin', desc: 'Akses penuh & audit' },
  { role: 'DOCTOR', label: 'Dokter', desc: 'EMR & pemeriksaan' },
  { role: 'NURSE', label: 'Perawat', desc: 'Triage & farmasi' },
];

export function StaffAuthGate() {
  const [authStatus] = createSignal<AuthStatusResponse>(
    async () => {
      if (!isServer && isHydrating()) {
        return undefined as unknown as AuthStatusResponse;
      }
      const status = await getAuthStatusFn();
      if (!isServer && status.session) {
        hydrateSessionFromServer(status.session);
      }
      return status;
    },
    { deferStream: true }
  );

  const [passcode, setPasscode] = createSignal('');
  const [confirmPasscode, setConfirmPasscode] = createSignal('');
  const [selectedRole, setSelectedRole] = createSignal<UserRole>('ADMIN');
  const [submitting, setSubmitting] = createSignal(false);
  const [errorMsg, setErrorMsg] = createSignal('');

  const handleClaim = async (e: SubmitEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const code = passcode().trim();
    if (code.length < 8) {
      setErrorMsg('Passcode minimal 8 karakter.');
      return;
    }
    if (code !== confirmPasscode().trim()) {
      setErrorMsg('Konfirmasi passcode tidak sama.');
      return;
    }
    setSubmitting(true);
    try {
      await claimInitialPasscode(code);
      setPasscode('');
      setConfirmPasscode('');
      showToast('Passcode klinik berhasil diatur. Selamat datang!', 'success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan passcode.');
    } finally {
      setSubmitting(false);
    }
  };

  const isDevSkip = () => Boolean(authStatus()?.devSkipPasscode);

  const handleLogin = async (e: SubmitEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const skipPasscode = isDevSkip();
    const code = skipPasscode ? '' : passcode().trim();
    if (!skipPasscode && !code) {
      setErrorMsg('Masukkan passcode klinik.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithPasscode(code, selectedRole());
      setPasscode('');
      showToast(`Berhasil masuk sebagai ${selectedRole()}.`, 'success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Passcode tidak sesuai.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-component="StaffAuthGate"
      class="min-h-screen bg-app text-main flex items-center justify-center p-4 sm:p-6"
    >
      <div class="w-full max-w-md bg-surface border border-main rounded-[2rem] p-6 sm:p-8 shadow-soft space-y-6">
        <div class="flex items-center gap-3.5">
          <div class="w-12 h-12 rounded-2xl bg-emerald-600 text-white font-black text-lg flex items-center justify-center shadow-glow shrink-0">
            AM
          </div>
          <div>
            <h1 class="text-lg sm:text-xl font-black text-main leading-tight">
              Klinik Aisiyah Moyudan
            </h1>
            <p class="text-xs font-bold text-muted uppercase tracking-widest mt-0.5">
              Akses Petugas Terverifikasi
            </p>
          </div>
        </div>

        <Show
          when={authStatus().configured || isDevSkip()}
          fallback={
            <form onSubmit={handleClaim} class="space-y-4">
              <div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1">
                <p class="text-xs font-black text-emerald-600 flex items-center gap-1.5">
                  <Icon icon={ShieldCheck} size={15} /> Pengaturan Awal Passcode Klinik
                </p>
                <p class="text-xs font-medium text-muted leading-relaxed">
                  Buat passcode admin pertama untuk mengaktifkan akses data pasien dan fungsi server klinik.
                </p>
              </div>

              <div class="space-y-1.5">
                <label class="text-xs font-black text-muted uppercase tracking-wider">
                  Passcode Baru (min. 8 karakter)
                </label>
                <div class="relative">
                  <Icon icon={KeyRound} size={16} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="password"
                    autocomplete="new-password"
                    value={passcode()}
                    onInput={(e) => setPasscode(e.currentTarget.value)}
                    placeholder="Masukkan passcode baru..."
                    class="w-full pl-11 pr-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div class="space-y-1.5">
                <label class="text-xs font-black text-muted uppercase tracking-wider">
                  Konfirmasi Passcode
                </label>
                <div class="relative">
                  <Icon icon={Lock} size={16} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="password"
                    autocomplete="new-password"
                    value={confirmPasscode()}
                    onInput={(e) => setConfirmPasscode(e.currentTarget.value)}
                    placeholder="Ulangi passcode..."
                    class="w-full pl-11 pr-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <Show when={errorMsg()}>
                <p class="text-xs font-bold text-rose-600 bg-rose-500/10 px-4 py-2.5 rounded-xl">
                  {errorMsg()}
                </p>
              </Show>

              <button
                type="submit"
                disabled={submitting()}
                class="w-full py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow hover:bg-emerald-700 disabled:opacity-60 transition-all"
              >
                {submitting() ? 'Menyimpan...' : 'Aktifkan Passcode & Masuk'}
              </button>
            </form>
          }
        >
          <form onSubmit={handleLogin} class="space-y-4">
            <div class="space-y-2">
              <label class="text-xs font-black text-muted uppercase tracking-wider flex items-center gap-1.5">
                <Icon icon={UserCheck} size={14} class="text-emerald-600" /> Pilih Role Sesi
              </label>
              <div class="grid grid-cols-3 gap-2">
                <For each={ROLE_OPTIONS}>
                  {(opt) => (
                    <button
                      type="button"
                      onClick={() => setSelectedRole(opt.role)}
                      class={`p-3 rounded-2xl border text-left transition-all ${
                        selectedRole() === opt.role
                          ? 'bg-emerald-500/10 border-emerald-500 text-main'
                          : 'bg-input border-main text-muted hover:text-main'
                      }`}
                    >
                      <p class="text-xs font-black">{opt.label}</p>
                      <p class="text-[10px] font-semibold text-muted leading-tight mt-0.5">
                        {opt.desc}
                      </p>
                    </button>
                  )}
                </For>
              </div>
            </div>

            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <label class="text-xs font-black text-muted uppercase tracking-wider">
                  Passcode Petugas
                </label>
                <Show when={isDevSkip()}>
                  <span class="text-[11px] font-bold text-emerald-600">
                    Opsional (Dev)
                  </span>
                </Show>
              </div>
              <div class="relative">
                <Icon icon={Lock} size={16} class="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="password"
                  autocomplete="current-password"
                  disabled={isDevSkip()}
                  required={!isDevSkip()}
                  value={isDevSkip() ? '' : passcode()}
                  onInput={(e) => setPasscode(e.currentTarget.value)}
                  placeholder={
                    isDevSkip()
                      ? 'Passcode dinonaktifkan saat development'
                      : 'Masukkan passcode klinik...'
                  }
                  class="w-full pl-11 pr-4 py-3 bg-input border border-main rounded-2xl text-sm font-semibold text-main focus:outline-none focus:border-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
              <Show when={isDevSkip()}>
                <p class="text-[11px] font-semibold text-muted leading-snug">
                  Passcode tidak diperlukan di mode development. Pilih role lalu ketuk tombol masuk.
                </p>
              </Show>
            </div>

            <Show when={errorMsg()}>
              <p class="text-xs font-bold text-rose-600 bg-rose-500/10 px-4 py-2.5 rounded-xl">
                {errorMsg()}
              </p>
            </Show>

            <button
              type="submit"
              disabled={submitting()}
              class="w-full py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow hover:bg-emerald-700 disabled:opacity-60 transition-all"
            >
              {submitting() ? 'Memverifikasi...' : 'Masuk ke Sistem Klinik'}
            </button>
          </form>
        </Show>
      </div>
    </div>
  );
}

export default StaffAuthGate;
