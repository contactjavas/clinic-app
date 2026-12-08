import { Errored, Loading, Show } from 'solid-js';
import { RouterProvider } from './services/router';
import { ClinicProvider } from './services/clinicStore';
import { useIsAuthenticated } from './services/authService';
import AppContent from './components/AppContent';
import StaffAuthGate from './components/StaffAuthGate';
import ToastContainer from './components/common/ToastContainer';

function AppLoadingFallback(props: { label: string }) {
  return (
    <div
      data-component="AppLoadingFallback"
      class="min-h-screen bg-app flex items-center justify-center p-6"
    >
      <div class="bg-surface border border-main rounded-3xl px-8 py-6 shadow-soft text-center space-y-2">
        <p class="text-xs font-black uppercase tracking-[0.25em] text-emerald-600">
          Klinik Aisiyah Moyudan
        </p>
        <p class="text-sm font-bold text-muted">{props.label}</p>
      </div>
    </div>
  );
}

export function App() {
  const isAuthenticated = useIsAuthenticated();

  return (
    <div data-component="App">
      <RouterProvider>
        <Errored
          fallback={(err, reset) => (
            <div
              data-component="AppErrorFallback"
              class="min-h-screen bg-app flex items-center justify-center p-6"
            >
              <div class="bg-surface border border-main rounded-3xl p-8 max-w-md w-full shadow-soft text-center space-y-4">
                <p class="text-xs font-black uppercase tracking-[0.25em] text-rose-600">
                  Terjadi Gangguan Aplikasi
                </p>
                <p class="text-sm font-semibold text-muted">
                  {err instanceof Error ? err.message : 'Gagal memuat tampilan klinik.'}
                </p>
                <button
                  type="button"
                  onClick={() => reset()}
                  class="px-6 py-3 bg-emerald-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-glow"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          )}
        >
          <Loading fallback={<AppLoadingFallback label="Memeriksa sesi klinik..." />}>
            <Show when={isAuthenticated()} fallback={<StaffAuthGate />}>
              <Loading fallback={<AppLoadingFallback label="Memuat data klinik..." />}>
                <ClinicProvider>
                  <AppContent />
                </ClinicProvider>
              </Loading>
            </Show>
          </Loading>
        </Errored>
        <ToastContainer />
      </RouterProvider>
    </div>
  );
}

export default App;
