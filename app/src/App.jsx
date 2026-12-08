import React, { useEffect, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import AppLayout from '@/components/AppLayout';
import LoginScreen from '@/pages/auth/LoginScreen';
import ResetPasswordScreen from '@/pages/auth/ResetPasswordScreen';
import DashboardPage from '@/pages/config/DashboardPage';
import ListaColetas from '@/pages/coletas/ListaColetas';
import ColetaForm from '@/pages/coletas/ColetaForm';
const AgendaColetasPage = lazy(() => import('@/pages/coletas/AgendaColetasPage'));
const RotasListaPage = lazy(() => import('@/pages/coletas/RotasListaPage'));
const RoteiroOperacionalPage = lazy(() => import('@/pages/coletas/RoteiroOperacionalPage'));
import ListaClientes from '@/pages/clientes/ListaClientes';
import ClienteForm from '@/pages/clientes/ClienteForm';
import MapaClientesPage from '@/pages/clientes/MapaClientesPage';
import CertificadoPage from '@/pages/certificados/CertificadoPage';
import ListaCertificados from '@/pages/certificados/ListaCertificados';
import CertificadoViewPage from '@/pages/certificados/CertificadoViewPage';
import AssinaturaPage from '@/pages/AssinaturaPage';
import ContratoAssinadoPage from '@/pages/contratos/ContratoAssinadoPage';
import RelatorioColetasPage from '@/pages/relatorios/RelatorioColetasPage';
import RelatorioFinanceiroPage from '@/pages/relatorios/RelatorioFinanceiroPage';
import RelatorioEstoquePage from '@/pages/relatorios/RelatorioEstoquePage';
import RelatorioRecipientesPage from '@/pages/relatorios/RelatorioRecipientesPage';
import RelatorioContratosPage from '@/pages/relatorios/RelatorioContratosPage';
import UserManagementPage from '@/pages/usuarios/UserManagementPage';
import UserFormPage from '@/pages/usuarios/UserFormPage';
import EmpresaPage from '@/pages/config/EmpresaPage';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import ListaContratos from '@/pages/contratos/ListaContratos';
import ContratoForm from '@/pages/contratos/ContratoForm';
import RenovarContrato from '@/pages/contratos/RenovarContrato';
import AjudaPage from '@/pages/info/AjudaPage';
import FaqPage from '@/pages/info/FaqPage';
import SobreSistemaPage from '@/pages/info/SobreSistemaPage';
import LogsPage from '@/pages/config/LogsPage';
import VersoesPage from '@/pages/info/VersoesPage';
import ListaFinanceiro from '@/pages/financeiro/ListaFinanceiro';
import FinanceiroForm from '@/pages/financeiro/FinanceiroForm';
import ListaMovimentacoesFinanceiroPage from '@/pages/financeiro/ListaMovimentacoesFinanceiroPage';
import AssinaturaReciboPage from '@/pages/recibos/AssinaturaReciboPage';
import ReciboPublicoPage from '@/pages/recibos/ReciboPublicoPage';
import ListaRecibosAvulsos from '@/pages/recibos-avulsos/ListaRecibosAvulsos';
import ReciboAvulsoForm from '@/pages/recibos-avulsos/ReciboAvulsoForm';
import AssinaturaReciboAvulsoPage from '@/pages/recibos-avulsos/AssinaturaReciboAvulsoPage';
import ReciboAvulsoPublicoPage from '@/pages/recibos-avulsos/ReciboAvulsoPublicoPage';
// Estoque Pages
import EntradaFormPage from '@/pages/estoque/EntradaFormPage';
import SaidaFormPage from '@/pages/estoque/SaidaFormPage';
import ListaMovimentacoesPage from '@/pages/estoque/ListaMovimentacoesPage';
import SaldoEstoquePage from '@/pages/estoque/SaldoEstoquePage';
import ListaProdutosPage from '@/pages/produtos/ListaProdutosPage';
import ProdutoFormPage from '@/pages/produtos/ProdutoFormPage';
import ListaEntradasPage from '@/pages/estoque/ListaEntradasPage'; // New list page
import ListaSaidasPage from '@/pages/estoque/ListaSaidasPage'; // New list page
import ListaCentrosCusto from '@/pages/centros-custo/ListaCentrosCusto'; // New list page
import CentroCustoForm from '@/pages/centros-custo/CentroCustoForm'; // New form page
import CertificadoDisplayPage from '@/pages/certificados/CertificadoDisplayPage';
import CertificadoPublicoPage from '@/pages/certificados/CertificadoPublicoPage';
import RecipientesPage from '@/pages/recipientes/RecipientesPage';
import RelatorioAuditoriaPage from '@/pages/relatorios/RelatorioAuditoriaPage';
import PlaceholderPage from '@/pages/PlaceholderPage';
import PermissionsPage from '@/pages/config/PermissionsPage';
import { MenuPermissionsProvider, useMenuPermissions } from '@/contexts/MenuPermissionsContext';
const AmbientesBancoPage = lazy(() => import('@/pages/config/AmbientesBancoPage'));
const ConfigNotificacoesPage = lazy(() => import('@/pages/config/ConfigNotificacoesPage'));

const ProtectedRoute = ({ children, requiredRole, pathKey }) => {
  const { session, loading: authLoading } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const { canView, loading: permsLoading } = useMenuPermissions();
  const location = useLocation();

  if (authLoading || profileLoading || permsLoading) {
    return <div className="flex justify-center items-center h-screen bg-gradient-to-br from-emerald-900 via-teal-900 to-cyan-900 text-white"><p>Carregando...</p></div>;
  }

  if (!session) {
    return <Navigate to="/app/login" state={{ from: location }} replace />;
  }

  // Verificação de Role (Legado/Explícito)
  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!roles.includes(profile?.role)) {
      return <Navigate to="/app/dashboard" replace />;
    }
  }

  // Verificação de Permissão de Menu Dinâmica (Bloqueio de URL)
  if (pathKey && !canView(pathKey)) {
    console.warn(`🚫 Acesso negado para a rota: ${location.pathname} (chave: ${pathKey})`);
    return <Navigate to="/app/dashboard" replace />;
  }

  return children;
};

function App() {
  const { session, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSignOutAndRedirect = useCallback(async (isError = false) => {
    await signOut();
    navigate('/app/login');
    if (isError) {
      toast({
        variant: "destructive",
        title: "Sessão Expirada",
        description: "Por favor, faça o login novamente.",
      });
    }
  }, [signOut, navigate, toast]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT') {
          // This will be handled by the redirect in ProtectedRoute
        } else if (event === 'TOKEN_REFRESHED' && session === null) {
          // This case indicates a problem with the refresh token.
          handleSignOutAndRedirect(true);
        } else if (event === 'USER_DELETED') {
          handleSignOutAndRedirect(true);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [handleSignOutAndRedirect]);

  return (
    <>
      <Routes>
        {/* Entrada direta no sistema */}
        <Route path="/app" element={!session ? <Navigate to="/app/login" replace /> : <Navigate to="/app/dashboard" replace />} />
        <Route path="/app/" element={!session ? <Navigate to="/app/login" replace /> : <Navigate to="/app/dashboard" replace />} />
        
        {/* Rotas públicas de assinatura e visualização */}
        <Route path="/certificado-view" element={<CertificadoViewPage />} />
        <Route path="/assinatura/recibo/:id" element={<AssinaturaReciboPage />} />
        <Route path="/recibo/publico/:id" element={<ReciboPublicoPage />} />
        <Route path="/assinatura/recibo-avulso/:id" element={<AssinaturaReciboAvulsoPage />} />
        <Route path="/recibo-avulso/publico/:id" element={<ReciboAvulsoPublicoPage />} />
        <Route path="/certificado/publico/:id" element={<CertificadoPublicoPage />} />
        <Route path="/assinatura/:id" element={<AssinaturaPage />} />
        <Route path="/contrato-assinado/:id" element={<ContratoAssinadoPage />} />
        <Route path="/reset-password" element={<ResetPasswordScreen />} />
        
        {/* Rota padrão de /app redireciona para login ou dashboard */}
        <Route path="/app" element={!session ? <Navigate to="/app/login" replace /> : <Navigate to="/app/dashboard" replace />} />
        
        {/* Rota de login */}
        <Route path="/app/login" element={!session ? <LoginScreen /> : <Navigate to="/app/dashboard" />} />
        <Route
          path="/app/*"
          element={
            <MenuPermissionsProvider>
              <ProtectedRoute>
                <AppLayout>
                <Suspense fallback={<div className="flex justify-center items-center h-64"><p className="text-white">Carregando...</p></div>}>
                  <Routes>
                    <Route path="dashboard" element={<DashboardPage />} />

                    {/* Info Pages */}
                    <Route path="ajuda" element={<AjudaPage />} />
                    <Route path="faq" element={<FaqPage />} />
                    <Route path="sobre" element={<SobreSistemaPage />} />
                    <Route path="versoes" element={<VersoesPage />} />

                    {/* Coletas Route Group */}
                    <Route path="coletas">
                      <Route index element={<ListaColetas />} />
                      <Route path="nova" element={<ColetaForm />} />
                      <Route path="editar/:id" element={<ColetaForm />} />
                      <Route path="rotas" element={<RotasListaPage />} />
                      <Route path="mapa" element={<MapaClientesPage />} />
                    </Route>

                    <Route path="recipientes" element={<ProtectedRoute pathKey="recipientes"><RecipientesPage /></ProtectedRoute>} />

                    <Route path="agenda" element={<AgendaColetasPage />} />
                    <Route path="roteiro" element={<RoteiroOperacionalPage />} />

                    {/* Cadastro Route Group */}
                    <Route path="cadastro">
                      <Route path="clientes" element={<ListaClientes personType="cliente" />} />
                      <Route path="clientes/novo" element={<ClienteForm personType="cliente" />} />
                      <Route path="clientes/editar/:id" element={<ClienteForm personType="cliente" />} />
                      <Route path="clientes/mapa" element={<MapaClientesPage />} />
                      <Route path="fornecedores" element={<ListaClientes personType="fornecedor" />} />
                      <Route path="fornecedores/novo" element={<ClienteForm personType="fornecedor" />} />
                      <Route path="fornecedores/editar/:id" element={<ClienteForm personType="fornecedor" />} />
                      <Route path="contratos" element={<ListaContratos />} />
                      <Route path="contratos/novo" element={<ContratoForm />} />
                      <Route path="contratos/renovar/:id" element={<RenovarContrato />} />
                      <Route path="contratos/editar/:id" element={<ContratoForm />} />
                    </Route>

                    <Route path="certificados" element={<ProtectedRoute pathKey="certificados"><ListaCertificados /></ProtectedRoute>} />
                    <Route path="certificados/novo" element={<ProtectedRoute pathKey="certificados"><CertificadoPage /></ProtectedRoute>} />
                    <Route path="certificados/editar/:id" element={<ProtectedRoute pathKey="certificados"><CertificadoPage /></ProtectedRoute>} />
                    <Route path="certificados/view/:id" element={<ProtectedRoute pathKey="certificados"><CertificadoDisplayPage /></ProtectedRoute>} />
                    <Route path="relatorios/coletas" element={<ProtectedRoute pathKey="relatorios_coletas"><RelatorioColetasPage /></ProtectedRoute>} />
                    <Route path="relatorios/financeiro" element={<ProtectedRoute pathKey="relatorios_financeiro"><RelatorioFinanceiroPage /></ProtectedRoute>} />
                    <Route path="relatorios/estoque" element={<ProtectedRoute pathKey="relatorios_estoque"><RelatorioEstoquePage /></ProtectedRoute>} />
                    <Route path="relatorios/auditoria" element={<ProtectedRoute pathKey="estoque_auditoria"><RelatorioAuditoriaPage /></ProtectedRoute>} />
                    <Route path="relatorios/recipientes" element={<ProtectedRoute pathKey="relatorios_recipientes"><RelatorioRecipientesPage /></ProtectedRoute>} />
                    <Route path="relatorios/contratos" element={<ProtectedRoute pathKey="relatorios_contratos"><RelatorioContratosPage /></ProtectedRoute>} />

                    {/* Financeiro Routes */}
                    <Route path="financeiro/credito" element={<ProtectedRoute pathKey="financeiro_credito"><ListaFinanceiro type="credito" /></ProtectedRoute>} />
                    <Route path="financeiro/credito/novo" element={<ProtectedRoute pathKey="financeiro_credito"><FinanceiroForm type="credito" /></ProtectedRoute>} />
                    <Route path="financeiro/credito/editar/:id" element={<ProtectedRoute pathKey="financeiro_credito"><FinanceiroForm type="credito" /></ProtectedRoute>} />
                    <Route path="financeiro/debito" element={<ProtectedRoute pathKey="financeiro_debito"><ListaFinanceiro type="debito" /></ProtectedRoute>} />
                    <Route path="financeiro/debito/novo" element={<ProtectedRoute pathKey="financeiro_debito"><FinanceiroForm type="debito" /></ProtectedRoute>} />
                    <Route path="financeiro/debito/editar/:id" element={<ProtectedRoute pathKey="financeiro_debito"><FinanceiroForm type="debito" /></ProtectedRoute>} />
                    <Route path="financeiro/recibos" element={<ProtectedRoute pathKey="financeiro_recibos"><ListaRecibosAvulsos /></ProtectedRoute>} />
                    <Route path="financeiro/recibos/novo" element={<ProtectedRoute pathKey="financeiro_recibos"><ReciboAvulsoForm /></ProtectedRoute>} />
                    <Route path="financeiro/recibos/editar/:id" element={<ProtectedRoute pathKey="financeiro_recibos"><ReciboAvulsoForm /></ProtectedRoute>} />
                    <Route path="financeiro/movimentacoes" element={<ProtectedRoute pathKey="financeiro_movimentacoes"><ListaMovimentacoesFinanceiroPage /></ProtectedRoute>} />

                    {/* Estoque Routes */}
                    <Route path="estoque/produtos" element={<ProtectedRoute pathKey="estoque_produtos"><ListaProdutosPage /></ProtectedRoute>} />
                    <Route path="estoque/produtos/novo" element={<ProtectedRoute pathKey="estoque_produtos"><ProdutoFormPage /></ProtectedRoute>} />
                    <Route path="estoque/produtos/editar/:id" element={<ProtectedRoute pathKey="estoque_produtos"><ProdutoFormPage /></ProtectedRoute>} />
                    <Route path="estoque/entradas" element={<ProtectedRoute pathKey="estoque_entradas"><ListaEntradasPage /></ProtectedRoute>} />
                    <Route path="estoque/entradas/novo" element={<ProtectedRoute pathKey="estoque_entradas"><EntradaFormPage /></ProtectedRoute>} />
                    <Route path="estoque/entradas/editar/:id" element={<ProtectedRoute pathKey="estoque_entradas"><EntradaFormPage /></ProtectedRoute>} />
                    <Route path="estoque/saidas" element={<ProtectedRoute pathKey="estoque_saidas"><ListaSaidasPage /></ProtectedRoute>} />
                    <Route path="estoque/saidas/novo" element={<ProtectedRoute pathKey="estoque_saidas"><SaidaFormPage /></ProtectedRoute>} />
                    <Route path="estoque/saidas/editar/:id" element={<ProtectedRoute pathKey="estoque_saidas"><SaidaFormPage /></ProtectedRoute>} />
                    <Route path="estoque/movimentacoes" element={<ProtectedRoute pathKey="estoque_movimentacoes"><ListaMovimentacoesPage /></ProtectedRoute>} />
                    <Route path="estoque/saldo" element={<ProtectedRoute pathKey="estoque_saldo"><SaldoEstoquePage /></ProtectedRoute>} />

                    {/* Cost Center Routes */}
                    <Route path="centros-custo" element={<ProtectedRoute pathKey="financeiro_centros_custo"><ListaCentrosCusto /></ProtectedRoute>} />
                    <Route path="centros-custo/novo" element={<ProtectedRoute pathKey="financeiro_centros_custo"><CentroCustoForm /></ProtectedRoute>} />
                    <Route path="centros-custo/editar/:id" element={<ProtectedRoute pathKey="financeiro_centros_custo"><CentroCustoForm /></ProtectedRoute>} />

                    <Route path="usuarios" element={
                      <ProtectedRoute requiredRole={['super_admin', 'administrador']}>
                        <UserManagementPage />
                      </ProtectedRoute>
                    } />
                    <Route path="usuarios/novo" element={
                      <ProtectedRoute requiredRole={['super_admin', 'administrador']}>
                        <UserFormPage />
                      </ProtectedRoute>
                    } />
                    <Route path="usuarios/editar/:id" element={
                      <ProtectedRoute requiredRole={['super_admin', 'administrador']}>
                        <UserFormPage />
                      </ProtectedRoute>
                    } />
                    <Route path="empresa" element={
                      <ProtectedRoute requiredRole={['super_admin', 'administrador']}>
                        <EmpresaPage />
                      </ProtectedRoute>
                    } />
                    <Route path="logs" element={
                      <ProtectedRoute requiredRole={['super_admin', 'administrador']}>
                        <LogsPage />
                      </ProtectedRoute>
                    } />
                    <Route path="config/ambientes" element={
                      <ProtectedRoute requiredRole={['super_admin']}>
                        <AmbientesBancoPage />
                      </ProtectedRoute>
                    } />
                    <Route path="config/notificacoes" element={
                      <ProtectedRoute pathKey="configuracoes_notificacoes">
                        <ConfigNotificacoesPage />
                      </ProtectedRoute>
                    } />
                    <Route path="config/permissoes" element={
                      <ProtectedRoute pathKey="configuracoes_permissoes">
                        <PermissionsPage />
                      </ProtectedRoute>
                    } />
                    <Route path="*" element={<Navigate to="/app/dashboard" />} />
                  </Routes>
                </Suspense>
              </AppLayout>
            </ProtectedRoute>
          </MenuPermissionsProvider>
          }
        />
      </Routes >
      <Toaster />
    </>
  );
}

export default App;