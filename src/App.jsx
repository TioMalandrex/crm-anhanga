import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Politicos from './pages/Politicos';
import PoliticoDetalhe from './pages/PoliticoDetalhe';
import PoliticoEditar from './pages/PoliticoEditar';
import Atendimentos from './pages/Atendimentos';
import Camaras from './pages/Camaras';
import CamaraDetalhe from './pages/CamaraDetalhe';
import CamaraEditar from './pages/CamaraEditar';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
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
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/politicos" element={<Politicos />} />
        <Route path="/politicos/novo" element={<PoliticoEditar />} />
        <Route path="/politicos/:id" element={<PoliticoDetalhe />} />
        <Route path="/politicos/:id/editar" element={<PoliticoEditar />} />
        <Route path="/atendimentos" element={<Atendimentos />} />
        <Route path="/camaras" element={<Camaras />} />
        <Route path="/camaras/novo" element={<CamaraEditar />} />
        <Route path="/camaras/:id" element={<CamaraDetalhe />} />
        <Route path="/camaras/:id/editar" element={<CamaraEditar />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App