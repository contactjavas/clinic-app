import { Show, Switch, Match, type ParentProps } from 'solid-js';
import { AlertTriangle } from 'lucide';
import { hasPermission, useCurrentRole } from '../services/authService';
import { useNavigate, usePathname } from '../services/router';
import Icon from '../components/common/Icon';

import Dashboard from '../screens/Dashboard';
import Patients from '../screens/Patients';
import AddPatient from '../screens/AddPatient';
import Doctors from '../screens/Doctors';
import AddDoctor from '../screens/AddDoctor';
import MedicalRecords from '../screens/MedicalRecords';
import Pharmacy from '../screens/Pharmacy';
import AddMedicine from '../screens/AddMedicine';
import PharmacyReport from '../screens/PharmacyReport';
import Cashier from '../screens/Cashier';
import BpjsIntegration from '../screens/BpjsIntegration';
import QueueDisplay from '../screens/QueueDisplay';
import FinancialReports from '../screens/FinancialReports';
import Telemedicine from '../screens/Telemedicine';
import Reservations from '../screens/Reservations';
import AppointmentScheduler from '../screens/AppointmentScheduler';
import Settings from '../screens/Settings';
import AuditLogs from '../screens/AuditLogs';
import PatientPortal from '../screens/PatientPortal';
import InsuranceClaims from '../screens/InsuranceClaims';
import Referrals from '../screens/Referrals';
import Triage from '../screens/Triage';

function ProtectedRoute(props: ParentProps<{ resource: string }>) {
  const role = useCurrentRole();
  const navigate = useNavigate();

  return (
    <Show
      when={hasPermission(role(), props.resource)}
      fallback={
        <div
          data-component="ProtectedRoute"
          class="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6 px-4"
        >
          <div class="w-24 h-24 bg-rose-500/10 text-rose-600 rounded-[2rem] flex items-center justify-center shadow-soft">
            <Icon icon={AlertTriangle} size={48} />
          </div>
          <div>
            <h2 class="text-2xl font-black text-main">Akses Dibatasi</h2>
            <p class="text-muted font-medium mt-1">
              Role Anda ({role()}) tidak memiliki izin untuk mengakses halaman ini.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            class="px-8 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-glow"
          >
            Kembali ke Dashboard
          </button>
        </div>
      }
    >
      {props.children}
    </Show>
  );
}

export function AppRoutes() {
  const pathname = usePathname();

  const portalPatientId = () => {
    const p = pathname();
    return p.startsWith('/portal/') ? decodeURIComponent(p.slice('/portal/'.length)) : '';
  };

  return (
    <div data-component="AppRoutes">
      <Switch fallback={<Dashboard />}>
        <Match when={pathname() === '/'}>
          <Dashboard />
        </Match>
        <Match when={pathname() === '/patients'}>
          <Patients />
        </Match>
        <Match when={pathname() === '/patients/add'}>
          <AddPatient />
        </Match>
        <Match when={pathname() === '/triage'}>
          <ProtectedRoute resource="patients">
            <Triage />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/reservations'}>
          <Reservations />
        </Match>
        <Match when={pathname() === '/scheduler'}>
          <AppointmentScheduler />
        </Match>
        <Match when={pathname() === '/telemedicine'}>
          <Telemedicine />
        </Match>
        <Match when={pathname() === '/doctors'}>
          <Doctors />
        </Match>
        <Match when={pathname() === '/doctors/add'}>
          <ProtectedRoute resource="doctors-manage">
            <AddDoctor />
          </ProtectedRoute>
        </Match>
        <Match when={pathname().startsWith('/portal/')}>
          <PatientPortal patientId={portalPatientId()} />
        </Match>
        <Match when={pathname() === '/referrals'}>
          <Referrals />
        </Match>
        <Match when={pathname() === '/medical-records'}>
          <ProtectedRoute resource="medical-records">
            <MedicalRecords />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/pharmacy'}>
          <ProtectedRoute resource="pharmacy">
            <Pharmacy />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/pharmacy/add'}>
          <ProtectedRoute resource="pharmacy">
            <AddMedicine />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/pharmacy/report'}>
          <ProtectedRoute resource="pharmacy">
            <PharmacyReport />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/cashier'}>
          <ProtectedRoute resource="cashier">
            <Cashier />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/financial-reports'}>
          <ProtectedRoute resource="financial-reports">
            <FinancialReports />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/insurance-claims'}>
          <ProtectedRoute resource="financial-reports">
            <InsuranceClaims />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/audit-logs'}>
          <ProtectedRoute resource="financial-reports">
            <AuditLogs />
          </ProtectedRoute>
        </Match>
        <Match when={pathname() === '/bpjs'}>
          <BpjsIntegration />
        </Match>
        <Match when={pathname() === '/queue'}>
          <QueueDisplay />
        </Match>
        <Match when={pathname() === '/settings'}>
          <ProtectedRoute resource="settings">
            <Settings />
          </ProtectedRoute>
        </Match>
      </Switch>
    </div>
  );
}

export default AppRoutes;
