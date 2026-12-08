import { createContext, createSignal, onCleanup, useContext, type Accessor, type ParentProps } from 'solid-js';
import { getRequestEvent, isServer } from '@solidjs/web';
import { clearAppBarOverride } from './appBarService';

interface RouterContextValue {
  pathname: Accessor<string>;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue>();

function normalizePath(url: string): string {
  if (!url) return '/';
  const cleaned = url.split('?')[0].split('#')[0] || '/';
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

function getInitialPathname(): string {
  if (isServer) {
    const event = getRequestEvent();
    if (event?.request?.url) {
      try {
        return normalizePath(new URL(event.request.url).pathname);
      } catch {
        return '/';
      }
    }
    return '/';
  }
  return normalizePath(window.location.pathname);
}

export function RouterProvider(props: ParentProps) {
  const [pathname, setPathname] = createSignal(getInitialPathname());

  if (!isServer) {
    const onPopState = () => {
      clearAppBarOverride();
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    onCleanup(() => window.removeEventListener('popstate', onPopState));
  }

  const navigate = (to: string, options?: { replace?: boolean }) => {
    const next = normalizePath(to);
    if (next !== pathname()) {
      clearAppBarOverride();
    }
    if (!isServer && window.location.pathname !== next) {
      if (options?.replace) {
        window.history.replaceState(null, '', next);
      } else {
        window.history.pushState(null, '', next);
      }
      window.scrollTo({ top: 0 });
    }
    setPathname(next);
  };

  return (
    <RouterContext value={{ pathname, navigate }}>
      {props.children}
    </RouterContext>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

export function usePathname(): Accessor<string> {
  return useRouter().pathname;
}

export function useNavigate() {
  return useRouter().navigate;
}

export function Link(
  props: ParentProps<{
    to: string;
    class?: string;
    onClick?: () => void;
    'aria-label'?: string;
    title?: string;
  }>
) {
  const navigate = useNavigate();

  const handleClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    props.onClick?.();
    navigate(props.to);
  };

  return (
    <a
      data-component="Link"
      href={props.to}
      class={props.class}
      aria-label={props['aria-label']}
      title={props.title}
      onClick={handleClick}
    >
      {props.children}
    </a>
  );
}
