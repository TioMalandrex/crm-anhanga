import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Politicos from './pages/Politicos';
import Kanban from './pages/Kanban';
import PoliticoDetalhe from './pages/PoliticoDetalhe';
import PoliticoEditar from './pages/PoliticoEditar';
import Atendimentos from './pages/Atendimentos';
import Camaras from './pages/Camaras';
import CamaraDetalhe from './pages/CamaraDetalhe';
import CamaraEditar from './pages/CamaraEditar';
import CrmLogin from './pages/CrmLogin';
import CrmRegistro from './pages/CrmRegistro';
import Usuarios from './pages/Usuarios';
import ImportacaoExportacao from './pages/ImportacaoExportacao';
import RelatorioMensal from './pages/RelatorioMensal';
import PopulateData from './pages/PopulateData';
import Monitoramento from './pages/Monitoramento';
import Auditoria from './pages/Auditoria';
import { CrmAuthProvider, useCrmAuth } from '@/lib/CrmAuthContext';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const { crmUser, isLoadingCrmAuth } = useCrmAuth();
  const location = useLocation();
  const isCrmAuthRoute = location.pathname === '/crm/login' || location.pathname === '/crm/registro';

  // CRM auth routes bypass Base44 auth check
  if (isCrmAuthRoute) {
    if (isLoadingPublicSettings || isLoadingAuth) {
      return (
        <div className="fixed inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
        </div>
      );
    }
    if (crmUser) return <Navigate to="/" replace />;
    return (
      <Routes>
        <Route path="/crm/login" element={<CrmLogin />} />
        <Route path="/crm/registro" element={<CrmRegistro />} />
      </Routes>
    );
  }

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth || isLoadingCrmAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  // Check CRM auth
  if (!crmUser) return <Navigate to="/crm/login" replace />;

  // Render the main app
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/politicos" element={<Politicos />} />
        <Route path="/politicos/novo" element={<PoliticoEditar />} />
        <Route path="/politicos/:id" element={<PoliticoDetalhe />} />
        <Route path="/politicos/:id/editar" element={<PoliticoEditar />} />
        <Route path="/kanban" element={<Kanban />} />
        <Route path="/atendimentos" element={<Atendimentos />} />
        <Route path="/relatorio-mensal" element={<RelatorioMensal />} />
        <Route path="/camaras" element={<Camaras />} />
        <Route path="/camaras/novo" element={<CamaraEditar />} />
        <Route path="/camaras/:id" element={<CamaraDetalhe />} />
        <Route path="/camaras/:id/editar" element={<CamaraEditar />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/importacao" element={<ImportacaoExportacao />} />
        <Route path="/atualizar-base" element={<PopulateData />} />
        <Route path="/monitoramento" element={<Monitoramento />} />
        <Route path="/auditoria" element={<Auditoria />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <CrmAuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </CrmAuthProvider>
    </AuthProvider>
  )
}

export default App