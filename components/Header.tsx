import { For, Show } from 'solid-js';
import { Bell, Sun, Moon, Building2, LogOut } from 'lucide';
import { toggleThemeMode, useIsDarkMode } from '../services/themeService';
import { getCurrentUser, logoutStaff } from '../services/authService';
import { useClinicStore } from '../services/clinicStore';
import { showToast } from '../services/toastService';
import { useNavigate, usePathname } from '../services/router';
import { getRouteAppBarMeta, useAppBarOverride } from '../services/appBarService';
import Icon from './common/Icon';
import MobileTopBar from './common/MobileTopBar';
import PwaInstallButton from './common/PwaInstallButton';

interface HeaderProps {
  onOpenMenu: () => void;
  onOpenNotifications: () => void;
}

export function Header(props: HeaderProps) {
  const isDark = useIsDarkMode();
  const store = useClinicStore();
  const pathname = usePathname();
  const navigate = useNavigate();
  const appBarOverride = useAppBarOverride();

  const user = () => getCurrentUser();
  const primaryBranch = () => store.branches()[0]?.name ?? 'Klinik Aisiyah Moyudan';

  const activeOverride = () => {
    const ov = appBarOverride();
    return ov && ov.pathname === pathname() ? ov : null;
  };
  const routeMeta = () => getRouteAppBarMeta(pathname());

  const mobileTitle = () => activeOverride()?.title ?? routeMeta().title;
  const mobileSubtitle = () => activeOverride()?.subtitle ?? routeMeta().subtitle;
  const backLabel = () => activeOverride()?.backLabel ?? routeMeta().backLabel ?? 'Kembali';
  const backAction = () => {
    const ov = activeOverride();
    if (ov?.onBack) return ov.onBack;
    const target = routeMeta().backTo;
    return target ? () => navigate(target) : undefined;
  };
  const customActions = () => activeOverride()?.actions ?? routeMeta().actions ?? [];
  const isSubScreen = () => Boolean(backAction());

  const handleLogout = () => {
    logoutStaff();
    showToast('Sesi petugas diakhiri.', 'info');
  };

  return (
    <div data-component="Header" class="sticky top-0 z-20 print:hidden">
      <MobileTopBar
        class="lg:hidden"
        title={mobileTitle()}
        subtitle={mobileSubtitle()}
        onBack={backAction()}
        backLabel={backLabel()}
        onOpenMenu={props.onOpenMenu}
        rightSlot={
          <Show
            when={customActions().length > 0}
            fallback={
              <Show
                when={!isSubScreen()}
                fallback={
                  <button
                    type="button"
                    onClick={toggleThemeMode}
                    aria-label="Ganti tema tampilan"
                    class="w-10 h-10 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover active:scale-95 transition-all"
                  >
                    <Icon icon={isDark() ? Sun : Moon} size={18} />
                  </button>
                }
              >
                <PwaInstallButton compact />
                <button
                  type="button"
                  onClick={toggleThemeMode}
                  aria-label="Ganti tema tampilan"
                  class="w-10 h-10 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover active:scale-95 transition-all"
                >
                  <Icon icon={isDark() ? Sun : Moon} size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => props.onOpenNotifications()}
                  aria-label="Buka notifikasi"
                  class="relative w-10 h-10 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover active:scale-95 transition-all"
                >
                  <Icon icon={Bell} size={18} />
                  <span class="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500" />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Keluar sesi petugas"
                  title="Keluar Sesi"
                  class="hidden sm:flex w-10 h-10 rounded-xl bg-input border border-main text-muted hover:text-rose-600 hover:border-rose-500/40 items-center justify-center transition-colors"
                >
                  <Icon icon={LogOut} size={17} />
                </button>
              </Show>
            }
          >
            <For each={customActions()}>
              {(action) => (
                <button
                  type="button"
                  onClick={() => action.onClick()}
                  aria-label={action.label}
                  class={`w-10 h-10 rounded-xl flex items-center justify-center active:scale-95 transition-all ${
                    action.variant === 'accent'
                      ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 hover:bg-emerald-500/20'
                      : 'bg-input border border-main text-main hover:bg-surface-hover'
                  }`}
                >
                  <Icon icon={action.icon} size={18} />
                </button>
              )}
            </For>
          </Show>
        }
      />

      <header class="hidden lg:flex bg-surface/90 backdrop-blur-md border-b border-main px-8 h-20 items-center justify-between gap-4">
        <div class="flex items-center gap-3 min-w-0">
          <div class="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-input border border-main text-xs font-bold text-main truncate">
            <Icon icon={Building2} size={15} class="text-emerald-600 shrink-0" />
            <span class="truncate">{primaryBranch()}</span>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <PwaInstallButton compact />
          <button
            type="button"
            onClick={toggleThemeMode}
            aria-label="Ganti tema tampilan"
            class="w-10 h-10 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover transition-colors"
          >
            <Icon icon={isDark() ? Sun : Moon} size={18} />
          </button>

          <button
            type="button"
            onClick={() => props.onOpenNotifications()}
            aria-label="Buka notifikasi"
            class="relative w-10 h-10 rounded-xl bg-input border border-main text-main flex items-center justify-center hover:bg-surface-hover transition-colors"
          >
            <Icon icon={Bell} size={18} />
            <span class="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500" />
          </button>

          <div class="flex items-center gap-3 pl-2 border-l border-main">
            <div class="text-right">
              <p class="text-xs font-black text-main leading-tight">{user().name}</p>
              <p class="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{user().role}</p>
            </div>
            <div class="w-10 h-10 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
              {user().name.slice(0, 2).toUpperCase()}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar sesi petugas"
            title="Keluar Sesi"
            class="w-10 h-10 rounded-xl bg-input border border-main text-muted hover:text-rose-600 hover:border-rose-500/40 flex items-center justify-center transition-colors"
          >
            <Icon icon={LogOut} size={17} />
          </button>
        </div>
      </header>
    </div>
  );
}

export default Header;
