import { For } from 'solid-js';
import { LayoutDashboard, Users, FileText, Pill, Menu } from 'lucide';
import { Link, usePathname } from '../services/router';
import { getTranslation, useLanguage, type TranslationKey } from '../services/i18nService';
import Icon from './common/Icon';

interface MobileNavProps {
  onOpenMenu: () => void;
}

const MOBILE_ITEMS: Array<{ labelKey: TranslationKey; path: string; icon: typeof LayoutDashboard }> = [
  { labelKey: 'mobile_home', path: '/', icon: LayoutDashboard },
  { labelKey: 'mobile_patients', path: '/patients', icon: Users },
  { labelKey: 'mobile_records', path: '/medical-records', icon: FileText },
  { labelKey: 'mobile_pharmacy', path: '/pharmacy', icon: Pill },
];

export function MobileNav(props: MobileNavProps) {
  const pathname = usePathname();
  const lang = useLanguage();
  const isActive = (path: string) =>
    path === '/' ? pathname() === '/' : pathname().startsWith(path);

  return (
    <nav
      data-component="MobileNav"
      class="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-main px-2 py-2 flex items-center justify-around print:hidden"
    >
      <For each={MOBILE_ITEMS}>
        {(item) => (
          <Link
            to={item.path}
            class={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl min-w-[60px] transition-colors ${
              isActive(item.path) ? 'text-emerald-600' : 'text-muted'
            }`}
          >
            <Icon icon={item.icon} size={20} />
            <span class="text-[10px] font-bold">{getTranslation(lang(), item.labelKey)}</span>
          </Link>
        )}
      </For>
      <button
        type="button"
        onClick={() => props.onOpenMenu()}
        class="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl min-w-[60px] text-muted hover:text-main"
      >
        <Icon icon={Menu} size={20} />
        <span class="text-[10px] font-bold">{getTranslation(lang(), 'mobile_menu')}</span>
      </button>
    </nav>
  );
}

export default MobileNav;
