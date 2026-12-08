import { Show } from 'solid-js';
import { Calendar, Plus } from 'lucide';
import { Link } from '../services/router';
import { useCurrentRole } from '../services/authService';
import { getTranslation, useLanguage } from '../services/i18nService';
import StatsGrid from '../components/dashboard/StatsGrid';
import VisitChart from '../components/dashboard/VisitChart';
import RecentQueue from '../components/dashboard/RecentQueue';
import PatientDistribution from '../components/dashboard/PatientDistribution';
import DashboardUtilities from '../components/dashboard/DashboardUtilities';
import MobileAnalyticsTabs from '../components/dashboard/MobileAnalyticsTabs';
import DoctorDashboard from '../components/dashboard/DoctorDashboard';
import Icon from '../components/common/Icon';

export function Dashboard() {
  const role = useCurrentRole();
  const lang = useLanguage();
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(lang(), key);
  const now = new Date();
  const formattedDate = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const shortDate = now.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <Show when={role() !== 'DOCTOR'} fallback={<DoctorDashboard />}>
      <div
        data-component="Dashboard"
        class="max-w-[1400px] mx-auto space-y-4 sm:space-y-6 pb-8"
      >
        <header class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <h1 class="text-xl sm:text-2xl md:text-3xl font-extrabold text-main tracking-tight truncate">
              {t('welcome')}
            </h1>
            <p class="text-xs text-muted font-medium mt-0.5 sm:hidden">{shortDate}</p>
            <p class="hidden sm:block text-sm text-muted font-medium mt-1">
              {t('dashboard_subtitle')}
            </p>
          </div>

          <div class="flex items-center gap-2.5 shrink-0">
            <div class="hidden md:flex items-center gap-2 bg-surface px-3.5 py-2.5 rounded-2xl border border-main text-main text-xs font-semibold shadow-soft whitespace-nowrap">
              <Icon icon={Calendar} size={15} class="text-emerald-600 shrink-0" />
              <span>{formattedDate}</span>
            </div>
            <Link
              to="/patients/add"
              class="inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-5 py-2.5 min-h-[44px] rounded-xl sm:rounded-2xl bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-glow hover:bg-emerald-700 transition-all active:scale-95 whitespace-nowrap shrink-0"
            >
              <Icon icon={Plus} size={16} />
              <span class="sm:hidden">{t('new_patient_short')}</span>
              <span class="hidden sm:inline">{t('new_patient')}</span>
            </Link>
          </div>
        </header>

        <StatsGrid />

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
          <div class="order-1 lg:order-none lg:col-start-8 lg:col-span-5 xl:col-start-9 xl:col-span-4 lg:row-start-1">
            <RecentQueue />
          </div>

          <div class="order-2 lg:hidden">
            <MobileAnalyticsTabs />
          </div>

          <div class="hidden lg:block lg:col-start-1 lg:col-span-7 xl:col-span-8 lg:row-start-1">
            <VisitChart />
          </div>

          <div class="hidden lg:block lg:col-start-1 lg:col-span-7 xl:col-span-8 lg:row-start-2">
            <PatientDistribution />
          </div>

          <div class="order-3 lg:order-none lg:col-start-8 lg:col-span-5 xl:col-start-9 xl:col-span-4 lg:row-start-2">
            <DashboardUtilities />
          </div>
        </div>
      </div>
    </Show>
  );
}

export default Dashboard;
