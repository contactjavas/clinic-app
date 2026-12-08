import { Show } from 'solid-js';
import { usePathname } from '../services/router';
import Layout from './Layout';
import AppRoutes from '../routes/AppRoutes';

export function AppContent() {
  const pathname = usePathname();
  const isStandalone = () => pathname() === '/queue' || pathname().startsWith('/portal/');

  return (
    <div data-component="AppContent">
      <Show
        when={!isStandalone()}
        fallback={
          <main class="min-h-screen bg-app text-main">
            <AppRoutes />
          </main>
        }
      >
        <Layout>
          <AppRoutes />
        </Layout>
      </Show>
    </div>
  );
}

export default AppContent;
