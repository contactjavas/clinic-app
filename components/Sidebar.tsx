import { For, Show, createMemo, createSignal } from 'solid-js';
import { Lock, LogOut, Shield, X } from 'lucide';
import { NAVIGATION } from '../constants';
import { Link, usePathname } from '../services/router';
import {
  hasPermission,
  logoutStaff,
  switchRole,
  useCurrentRole,
  type UserRole,
} from '../services/authService';
import { useClinicStore } from '../services/clinicStore';
import { getTranslation, useLanguage } from '../services/i18nService';
import { showToast } from '../services/toastService';
import Icon from './common/Icon';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const ROLES: UserRole[] = ['ADMIN', 'DOCTOR', 'NURSE'];

export function Sidebar(props: SidebarProps) {
  const pathname = usePathname();
  const role = useCurrentRole();
  const store = useClinicStore();
  const lang = useLanguage();
  const [switching, setSwitching] = createSignal(false);
  const [pendingRole, setPendingRole] = createSignal<UserRole | null>(null);
  const [confirmPasscode, setConfirmPasscode] = createSignal('');

  const visibleNav = createMemo(() =>
    NAVIGATION.filter((item) => !item.resource || hasPermission(role(), item.resource))
  );

  const isActive = (path: string) => {
    const current = pathname();
    return path === '/' ? current === '/' : current === path || current.startsWith(`${path}/`);
  };

  const executeRoleSwitch = async (nextRole: UserRole, passcode?: string) => {
    if (switching() || role() === nextRole) return;
    setSwitching(true);
    try {
      await switchRole(nextRole, passcode);
      await store.refreshAll();
      setPendingRole(null);
      setConfirmPasscode('');
      showToast(`Role sesi aktif diubah ke ${nextRole}.`, 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengganti role sesi.';
      if (!passcode && msg.toLowerCase().includes('passcode')) {
        setPendingRole(nextRole);
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setSwitching(false);
    }
  };

  const handleConfirmSwitch = (e: SubmitEvent) => {
    e.preventDefault();
    const target = pendingRole();
    if (!target) return;
    void executeRoleSwitch(target, confirmPasscode().trim());
  };

  return (
    <>
      <Show when={props.isOpen}>
        <div
          onClick={() => props.onClose()}
          class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
        />
      </Show>

      <aside
        data-component="Sidebar"
        class={`fixed inset-y-0 left-0 z-50 w-72 bg-surface border-r border-main flex flex-col transition-transform duration-300 lg:translate-x-0 print:hidden ${
          props.isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div class="p-6 border-b border-main flex items-center justify-between">
          <Link to="/" onClick={() => props.onClose()} class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-2xl bg-emerald-600 text-white font-black text-lg flex items-center justify-center shadow-glow">
              AM
            </div>
            <div>
              <p class="font-black text-sm text-main leading-tight">Klinik Aisiyah</p>
              <p class="text-[10px] font-bold text-muted uppercase tracking-widest">Moyudan &bull; Sleman</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => props.onClose()}
            aria-label="Tutup menu"
            class="lg:hidden p-2 rounded-xl bg-input text-muted hover:text-main"
          >
            <Icon icon={X} size={18} />
          </button>
        </div>

        <nav class="flex-1 overflow-y-auto p-4 space-y-1 scrollbar-thin">
          <For each={visibleNav()}>
            {(item) => (
              <Link
                to={item.path}
                onClick={() => props.onClose()}
                class={`flex items-center gap-3.5 px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                  isActive(item.path)
                    ? 'bg-emerald-600 text-white shadow-glow'
                    : 'text-muted hover:bg-surface-hover hover:text-main'
                }`}
              >
                <Icon icon={item.icon} size={18} />
                <span class="truncate">{getTranslation(lang(), item.labelKey)}</span>
              </Link>
            )}
          </For>
        </nav>

        <div class="p-4 border-t border-main space-y-2.5 bg-input/30">
          <div class="flex items-center gap-2 text-[10px] font-black text-muted uppercase tracking-widest px-1">
            <Icon icon={Shield} size={12} class="text-emerald-600" />
            <span>{getTranslation(lang(), 'role_session')}</span>
          </div>
          <div class="grid grid-cols-3 gap-1.5 bg-input p-1 rounded-xl border border-main">
            <For each={ROLES}>
              {(r) => (
                <button
                  type="button"
                  disabled={switching()}
                  onClick={() => void executeRoleSwitch(r)}
                  class={`py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all disabled:opacity-60 ${
                    role() === r
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-muted hover:text-main'
                  }`}
                >
                  {r}
                </button>
              )}
            </For>
          </div>

          <Show when={pendingRole()}>
            {(target) => (
              <form
                onSubmit={handleConfirmSwitch}
                class="p-3 rounded-xl bg-surface border border-emerald-500/40 space-y-2"
              >
                <div class="flex items-center justify-between text-[10px] font-black text-emerald-600 uppercase">
                  <span class="flex items-center gap-1">
                    <Icon icon={Lock} size={11} /> Verifikasi ke {target()}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingRole(null);
                      setConfirmPasscode('');
                    }}
                    class="text-muted hover:text-main"
                  >
                    Batal
                  </button>
                </div>
                <div class="flex gap-1.5">
                  <input
                    type="password"
                    required
                    value={confirmPasscode()}
                    onInput={(e) => setConfirmPasscode(e.currentTarget.value)}
                    placeholder="Passcode klinik..."
                    class="flex-1 min-w-0 px-2.5 py-1.5 bg-input border border-main rounded-lg text-xs font-semibold text-main focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={switching()}
                    class="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-[10px] font-black uppercase disabled:opacity-50"
                  >
                    OK
                  </button>
                </div>
              </form>
            )}
          </Show>

          <button
            type="button"
            onClick={() => {
              props.onClose();
              logoutStaff();
              showToast('Anda telah keluar dari sesi petugas.', 'info');
            }}
            class="w-full py-2.5 px-3 rounded-xl bg-surface border border-main text-xs font-black text-muted hover:text-rose-600 hover:border-rose-500/40 flex items-center justify-center gap-2 transition-colors"
          >
            <Icon icon={LogOut} size={14} />
            <span>{getTranslation(lang(), 'logout')}</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
