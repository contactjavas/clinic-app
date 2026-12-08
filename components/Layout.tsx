import { Show, createSignal, type ParentProps } from 'solid-js';
import { MessageSquare } from 'lucide';
import { usePathname } from '../services/router';
import { getRouteAppBarMeta, useAppBarOverride } from '../services/appBarService';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import Header from './Header';
import NotificationDrawer from './NotificationDrawer';
import InternalChat from './InternalChat';
import OfflineBanner from './common/OfflineBanner';
import Icon from './common/Icon';

export function Layout(props: ParentProps) {
  const pathname = usePathname();
  const appBarOverride = useAppBarOverride();
  const [mobileMenuOpen, setMobileMenuOpen] = createSignal(false);
  const [notifOpen, setNotifOpen] = createSignal(false);
  const [chatOpen, setChatOpen] = createSignal(false);

  const isSubScreen = () => {
    const ov = appBarOverride();
    if (ov && ov.pathname === pathname() && ov.onBack) return true;
    return Boolean(getRouteAppBarMeta(pathname()).backTo);
  };

  return (
    <div data-component="Layout" class="min-h-screen bg-app text-main flex flex-col lg:flex-row">
      <Sidebar isOpen={mobileMenuOpen()} onClose={() => setMobileMenuOpen(false)} />

      <div class="flex-1 flex flex-col min-w-0 lg:pl-72">
        <Header
          onOpenMenu={() => setMobileMenuOpen(true)}
          onOpenNotifications={() => setNotifOpen(true)}
        />

        <main
          class={`flex-1 p-3 sm:p-6 md:p-8 ${
            isSubScreen() ? 'pb-10' : 'pb-24 lg:pb-10'
          }`}
        >
          {props.children}
        </main>
      </div>

      <Show when={!isSubScreen()}>
        <MobileNav onOpenMenu={() => setMobileMenuOpen(true)} />
      </Show>

      <NotificationDrawer isOpen={notifOpen()} onClose={() => setNotifOpen(false)} />

      <Show when={chatOpen()}>
        <InternalChat onClose={() => setChatOpen(false)} />
      </Show>

      <OfflineBanner />

      <Show when={!chatOpen()}>
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          aria-label="Buka Chat Internal Klinik"
          class={`fixed ${
            isSubScreen() ? 'bottom-5' : 'bottom-20'
          } lg:bottom-6 right-4 lg:right-6 z-40 w-13 h-13 rounded-2xl bg-emerald-600 text-white shadow-glow flex items-center justify-center hover:bg-emerald-700 active:scale-95 transition-all print:hidden`}
        >
          <Icon icon={MessageSquare} size={22} />
        </button>
      </Show>
    </div>
  );
}

export default Layout;
