import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PlusCircle, Edit, Trash2, FileText, Search, Share2, RefreshCw } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Pagination } from '@/components/ui/pagination';
import { logAction } from '@/lib/logger';
import { formatDateWithTimezone, escapePostgrestLikePattern, buildClienteSearchFilter, formatCnpjCpf, getZonedNow } from '@/lib/utils';
import ContratoViewModal from '@/components/contratos/ContratoViewModal';
import { motion } from 'framer-motion';
import AdminConfirmationDialog from '@/components/financeiro/AdminConfirmationDialog';
import { format } from 'date-fns';

const ListaContratos = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const location = useLocation();

  const [contratos, setContratos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [contratoSearchTerm, setContratoSearchTerm] = useState('');
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [filterById, setFilterById] = useState(null);
  const debouncedContratoSearchTerm = useDebounce(contratoSearchTerm, 500);
  const debouncedClientSearchTerm = useDebounce(clientSearchTerm, 500);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [empresa, setEmpresa] = useState({ items_per_page: 25, timezone: 'America/Sao_Paulo' });
  const [selectedContrato, setSelectedContrato] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [selectedForDeletion, setSelectedForDeletion] = useState(null);

  const pageSize = useMemo(() => Number(empresa?.items_per_page || 25), [empresa]);
  const empresaTimezone = useMemo(() => empresa?.timezone || 'America/Sao_Paulo', [empresa]);
  const today = format(getZonedNow(empresaTimezone), 'yyyy-MM-dd');

  // Obter role e ID do usuário logado
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        console.log('🔄 Buscando dados do usuário...');
        const { data: { session } } = await supabase.auth.getSession();

        if (session?.user) {
          const currentUserId = session.user.id;
          console.log('👤 Usuário encontrado:', currentUserId);

          const { data: profile, error } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', currentUserId)
            .single();

          if (error) {
            console.error('❌ Erro ao buscar perfil:', error);
            const roleFromStorage = localStorage.getItem('userRole');
            if (roleFromStorage) {
              console.log('📦 Usando role do localStorage:', roleFromStorage);
              setUserRole(roleFromStorage);
              setUserId(currentUserId);
              localStorage.setItem('userId', currentUserId);
            }
          } else if (profile) {
            const newRole = profile.role || 'coletor';
            console.log('🎯 Novo role detectado:', newRole);

            setUserRole(prevRole => {
              if (prevRole !== newRole) {
                console.log('🔄 Role mudou de', prevRole, 'para', newRole);
                return newRole;
              }
              return prevRole;
            });

            setUserId(currentUserId);
            localStorage.setItem('userRole', newRole);
            localStorage.setItem('userId', currentUserId);
          }
        } else {
          console.log('⚠️ Nenhuma sessão encontrada');
          const roleFromStorage = localStorage.getItem('userRole') || 'coletor';
          const idFromStorage = localStorage.getItem('userId');
          setUserRole(roleFromStorage);
          setUserId(idFromStorage);
        }
      } catch (error) {
        console.error('❌ Erro ao buscar dados do usuário:', error);
        const roleFromStorage = localStorage.getItem('userRole') || 'coletor';
        const idFromStorage = localStorage.getItem('userId');
        setUserRole(roleFromStorage);
        setUserId(idFromStorage);
      }
    };

    fetchUserData();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔐 Auth state changed:', event);
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED') {
        await fetchUserData();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Initialize clientSearchTerm from URL query param
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const clienteIdFromUrl = queryParams.get('clienteId');
    if (clienteIdFromUrl) {
      setFilterById(clienteIdFromUrl);
      const fetchClientName = async () => {
        const { data, error } = await supabase.from('clientes').select('nome_fantasia, razao_social').eq('id', clienteIdFromUrl).single();
        if (data) {
          setClientSearchTerm(data.nome_fantasia && data.razao_social
            ? `${data.nome_fantasia} - ${data.razao_social}`
            : data.nome_fantasia || data.razao_social || 'Nome não informado'
          );
        }
      };
      fetchClientName();
    } else {
      setFilterById(null);
    }
  }, [location.search]);

  // Fetch dados da empresa para todos os perfis (paginação e timezone são globais)
  useEffect(() => {
    const fetchEmpresa = async () => {
      if (!userRole) return;

      const { data, error } = await supabase.from('empresa').select('items_per_page, timezone').single();

      if (error) {
        console.warn("Aviso: Falha ao buscar configurações da empresa. Usando valores padrão.", error.message);
        
        // Só mostra toast se for um perfil administrativo e não for erro de permissão (que é esperado para coletores)
        const isPermissionError = error.code === '42501' || error.status === 403 || error.status === 401;
        const isAdmin = ['super_admin', 'administrador', 'gerente'].includes(userRole);

        if (!isPermissionError && isAdmin) {
          toast({
            title: 'Erro ao buscar configurações da empresa',
            description: 'Usando padrões: 25 itens por página.',
            variant: 'destructive'
          });
        }
        setEmpresa({ items_per_page: 25, timezone: 'America/Sao_Paulo' });
      } else {
        setEmpresa(data || { items_per_page: 25, timezone: 'America/Sao_Paulo' });
      }
    };

    fetchEmpresa();
  }, [toast, userRole]);

  const fetchContratos = useCallback(async (page = currentPage, isCurrent = { active: true }) => {
    if (userRole === null) {
      console.log('⏳ Aguardando definição do role...');
      return;
    }

    setLoading(true);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    console.log('🔍 Fetching contratos - Role:', userRole, 'UserID:', userId, 'Page:', page, 'From:', from, 'To:', to);

    let query = supabase
      .from('contratos')
      .select(`
        *,
        cliente:clientes(
          id,
          nome_fantasia,
          razao_social,
          endereco,
          municipio,
          estado,
          cnpj_cpf
        )
      `, { count: 'exact' });

    if (userRole === 'coletor' && userId) {
      query = query.eq('user_id', userId);
      console.log('🎯 Aplicando filtro por user_id para coletor:', userId);
    } else if (['super_admin', 'administrador', 'gerente'].includes(userRole)) {
      console.log('👑 Visualizando TODOS os contratos - Perfil:', userRole);
    } else {
      console.log('⚠️ Perfil não reconhecido:', userRole);
    }

    if (statusFilter === 'Vencido') {
      query = query.or(`and(status.eq.Ativo,data_fim.lt.${today}),status.eq.Vencido`);
    } else if (statusFilter === 'Ativo') {
      query = query.eq('status', 'Ativo').gte('data_fim', today);
    } else if (statusFilter && statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    if (filterById) {
      query = query.eq('cliente_id', filterById);
    } else if (debouncedClientSearchTerm) {
      let clientQuery = supabase
        .from('clientes')
        .select('id')
        .or(buildClienteSearchFilter(debouncedClientSearchTerm));

      if (userRole === 'coletor' && userId) {
        clientQuery = clientQuery.eq('user_id', userId);
      }

      const { data: matchingClients, error: clientError } = await clientQuery;

      if (clientError) {
        console.error("❌ Erro ao buscar clientes:", clientError);
        toast({ title: 'Erro ao buscar clientes', description: clientError.message, variant: 'destructive' });
        setContratos([]);
        setTotalCount(0);
        setLoading(false);
        return;
      } else {
        const clientIds = matchingClients.map(c => c.id);
        if (clientIds.length === 0) {
          setContratos([]);
          setTotalCount(0);
          setLoading(false);
          return;
        }
        query = query.in('cliente_id', clientIds);
      }
    }

    if (debouncedContratoSearchTerm) {
      const escapedContratoSearchTerm = escapePostgrestLikePattern(debouncedContratoSearchTerm);
      query = query.ilike('numero_contrato', `%${escapedContratoSearchTerm}%`);
    }

    // Ordenação e Paginação por ÚLTIMO
    query = query.order('created_at', { ascending: false }).range(from, to);

    const { data, error, count } = await query;

    if (!isCurrent.active) return;

    if (error) {
      console.error("❌ Erro ao buscar contratos:", error);
      toast({ title: 'Erro ao buscar contratos', description: error.message, variant: 'destructive' });
      setContratos([]);
    } else {
      console.log('✅ Contratos encontrados:', data?.length, 'Perfil:', userRole, 'Total:', count);
      setContratos(data || []);
      setTotalCount(count || 0);
    }
    setLoading(false);
  }, [toast, pageSize, debouncedContratoSearchTerm, debouncedClientSearchTerm, statusFilter, filterById, userRole, userId, currentPage, today]);

  // Efeito principal para buscar contratos
  useEffect(() => {
    const isCurrent = { active: true };
    if (userRole !== null) {
      console.log('🔄 Buscando contratos na página:', currentPage);
      fetchContratos(currentPage, isCurrent);
    }
    return () => { isCurrent.active = false; };
  }, [currentPage, userRole, fetchContratos]);

  // Efeito para resetar para página 1 quando filtros mudarem
  useEffect(() => {
    if (userRole !== null) {
      console.log('🔄 Filtros alterados, resetando para página 1');
      setCurrentPage(1);
      // Não buscar aqui - o efeito acima vai disparar automaticamente
    }
  }, [debouncedContratoSearchTerm, debouncedClientSearchTerm, statusFilter, filterById, pageSize, userRole]);

  const handlePageChange = (newPage) => {
    console.log('📄 Mudando para página:', newPage);
    setCurrentPage(newPage);
  };

  const handleInitiateDelete = (contrato) => {
    const canDelete = ['super_admin', 'administrador', 'gerente'].includes(userRole);
    if (!canDelete) {
      toast({ title: 'Permissão negada', description: 'Seu perfil não tem permissão para excluir contratos.', variant: 'destructive' });
      return;
    }
    setSelectedForDeletion(contrato);
    setIsConfirmDialogOpen(true);
  };

  const handleInitiateEdit = (contrato) => {
    if (userRole === 'coletor' && ['Ativo', 'Vencido'].includes(contrato.status)) {
      toast({ title: 'Permissão negada', description: 'Perfil coletar não pode editar contratos que estejam ativos.', variant: 'destructive' });
      return;
    }
    navigate(`/test/cadastro/contratos/editar/${contrato.id}`);
  };

  const handleInitiateRenewal = (contrato) => {
    navigate(`/test/cadastro/contratos/renovar/${contrato.id}`);
  };

  const handleConfirmedDelete = async (secondAdmin) => {
    const contrato = selectedForDeletion;
    if (!contrato) return;

    try {
      const { error } = await supabase.from('contratos').delete().eq('id', contrato.id);
      if (error) {
        toast({ title: 'Erro ao deletar contrato', description: error.message, variant: 'destructive' });
        await logAction('delete_contract_failed', {
          error: error.message,
          contrato_id: contrato.id,
          numero_contrato: contrato.numero_contrato,
          requested_by: userId,
          attempted_by_second_admin: secondAdmin.id
        });
      } else {
        await logAction('delete_contract_success', {
          contrato_id: contrato.id,
          numero_contrato: contrato.numero_contrato,
          requested_by: userId,
          authorized_by: secondAdmin.id,
          authorized_by_name: secondAdmin.name
        });
        toast({ title: 'Contrato deletado com sucesso' });
        fetchContratos(currentPage);
      }
    } catch (err) {
      console.error('Erro na exclusão:', err);
    } finally {
      setIsConfirmDialogOpen(false);
      setSelectedForDeletion(null);
    }
  };

  const handleViewContrato = async (contrato) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('contratos')
      .select('*, cliente:clientes(*)')
      .eq('id', contrato.id)
      .single();

    if (error) {
      toast({ title: 'Erro ao buscar detalhes do contrato', description: error.message, variant: 'destructive' });
    } else {
      setSelectedContrato(data);
      setIsViewModalOpen(true);
    }
    setLoading(false);
  };

  const handleOpenPdf = (contrato) => {
    if (contrato.status === 'Aguardando Assinatura') {
      navigate(`/assinatura/${contrato.id}`);
    } else if (['Ativo', 'Vencido', 'Inativo', 'Cancelado'].includes(contrato.status) && contrato.assinatura_url) {
      navigate(`/contrato-assinado/${contrato.id}`);
    } else {
      toast({
        title: 'Ação não disponível',
        description: `Não é possível abrir o contrato com status "${contrato.status}".`,
        variant: 'destructive'
      });
    }
  };

  const handleShare = async (contrato) => {
    if (!contrato || !contrato.id) {
      toast({ title: 'Erro', description: 'ID do contrato não encontrado.', variant: 'destructive' });
      return;
    }

    const isAddendum = contrato.tipo_documento === 'aditivo';
    const documentLabel = isAddendum ? 'Termo Aditivo' : 'Contrato';
    let link = '';
    let shareTitle = '';
    let shareText = '';

    if (contrato.status === 'Aguardando Assinatura') {
      link = `${window.location.origin}/assinatura/${contrato.id}`;
      shareTitle = `Link de Assinatura do ${documentLabel}`;
      shareText = `Olá! Segue o link para assinatura do ${documentLabel.toLowerCase()} Nº ${contrato.numero_contrato}.`;
    } else if (['Ativo', 'Vencido', 'Inativo', 'Cancelado'].includes(contrato.status) && contrato.assinatura_url) {
      link = `${window.location.origin}/contrato-assinado/${contrato.id}`;
      shareTitle = `Link do ${documentLabel} Assinado`;
      shareText = `Olá! Segue o link para visualização do ${documentLabel.toLowerCase()} assinado Nº ${contrato.numero_contrato}.`;
    } else {
      toast({ title: 'Ação não disponível', description: `Não é possível compartilhar um contrato com status "${contrato.status}".`, variant: 'destructive' });
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: link });
        toast({ title: 'Sucesso!', description: 'Contrato compartilhado.' });
      } catch (error) {
        console.error('Erro ao compartilhar:', error);
      }
    } else {
      navigator.clipboard.writeText(link);
      toast({ title: "Link Copiado!", description: "O link foi copiado para a área de transferência." });
    }
  };

  const handleClientSearchInputChange = (e) => {
    setClientSearchTerm(e.target.value);
    if (filterById) {
      setFilterById(null);
    }
  };

  const getNomeClienteDisplay = (cliente) => {
    if (!cliente) return 'Nome não informado';

    if (cliente.nome_fantasia && cliente.razao_social) {
      return `${cliente.nome_fantasia} - ${cliente.razao_social}`;
    }
    return cliente.nome_fantasia || cliente.razao_social || 'Nome não informado';
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Ativo':
        return 'bg-green-500/20 text-green-300';
      case 'Vencido':
        return 'bg-red-500/20 text-red-300';
      case 'Inativo':
        return 'bg-yellow-500/20 text-yellow-300';
      case 'Cancelado':
        return 'bg-red-500/20 text-red-300';
      case 'Aguardando Assinatura':
        return 'bg-blue-500/20 text-blue-300';
      default:
        return 'bg-gray-500/20 text-gray-300';
    }
  };

  if (userRole === null) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
        <span className="ml-2 text-white">Carregando perfil...</span>
      </div>
    );
  }

  if (loading && contratos.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <>
      <Helmet><title>Lista de Contratos - RJR Óleo</title></Helmet>
      <AdminConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={handleConfirmedDelete}
        currentUserId={userId}
        documentInfo={selectedForDeletion ? `Contrato Nº ${selectedForDeletion.numero_contrato}` : ''}
      />
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
              <FileText className="w-8 h-8 text-emerald-400" /> Lista de Contratos
              {userRole === 'coletor' && (
                <span className="text-sm text-emerald-300 bg-emerald-800/30 px-2 py-1 rounded-lg">
                  Meus Contratos
                </span>
              )}
              {['super_admin', 'administrador', 'gerente'].includes(userRole) && (
                <span className="text-sm text-blue-300 bg-blue-800/30 px-2 py-1 rounded-lg">
                  Todos os Contratos
                </span>
              )}
            </h1>
            <p className="text-emerald-200/80 mt-1">Gerencie os contratos de prestação de serviços.</p>
          </div>
          <Button onClick={() => navigate('/test/cadastro/contratos/novo')} className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto rounded-xl">
            <PlusCircle className="mr-2 h-4 w-4" /> Novo Contrato
          </Button>
        </motion.div>

        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 md:p-6 space-y-4 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="contratoSearch" className="block text-white mb-1 text-sm">Nº Contrato</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/70" />
                <Input
                  id="contratoSearch"
                  type="search"
                  placeholder="Buscar por número do contrato..."
                  value={contratoSearchTerm}
                  onChange={(e) => setContratoSearchTerm(e.target.value)}
                  className="pl-10 w-full bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-xl"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="clientSearch" className="block text-white mb-1 text-sm">Cliente</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/70" />
                <Input
                  id="clientSearch"
                  type="search"
                  placeholder="Buscar por nome fantasia ou razão social..."
                  value={clientSearchTerm}
                  onChange={handleClientSearchInputChange}
                  className="pl-10 w-full bg-white/20 border-white/30 text-white placeholder:text-white/60 rounded-xl"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="statusFilter" className="block text-white mb-1 text-sm">Status</Label>
              <div className="relative">
                <select
                  id="statusFilter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full bg-white/20 border border-white/30 text-white rounded-xl px-3 py-2 pl-10 focus:outline-none focus:ring-2 focus:ring-emerald-400 appearance-none"
                >
                  <option value="">Todos os status</option>
                  <option value="Aguardando Assinatura">Aguardando Assinatura</option>
                  <option value="Ativo">Ativo</option>
                  <option value="Vencido">Vencido</option>
                  <option value="Inativo">Inativo</option>
                  <option value="Cancelado">Cancelado</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="h-4 w-4 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white/10 backdrop-blur-sm rounded-xl">
          <div className="overflow-x-auto rounded-xl">
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
              </div>
            ) : (
              <Table className="responsive-table">
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-b border-white/20 text-xs">
                    <th className="p-2 text-left text-white">Nº Contrato</th>
                    <th className="p-2 text-left text-white">Cliente</th>
                    <th className="p-2 text-left text-white">Início</th>
                    <th className="p-2 text-left text-white">Fim</th>
                    <th className="p-2 text-center text-white">Status</th>
                    <th className="p-2 text-right text-white">Ações</th>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contratos.length > 0 ? (
                    contratos.map(contrato => {
                      const displayStatus = contrato.status === 'Vencido'
                        || (contrato.status === 'Ativo' && contrato.data_fim < today)
                        ? 'Vencido'
                        : contrato.status;
                      const isExpired = displayStatus === 'Vencido';
                      return (
                      <TableRow key={contrato.id} className="border-b-0 md:border-b border-white/10 text-white/90 hover:bg-white/5 text-sm">
                        <TableCell data-label="Nº Contrato">
                          <Button variant="link" onClick={() => handleViewContrato(contrato)} className="p-0 h-auto text-white/90 hover:text-emerald-300">
                            {contrato.numero_contrato}
                          </Button>
                        </TableCell>
                        <TableCell data-label="Cliente">
                          <div className="font-semibold drop-shadow-sm">{getNomeClienteDisplay(contrato.cliente)}</div>
                          {contrato.cliente?.cnpj_cpf && <div className="text-xs text-white/50">{formatCnpjCpf(contrato.cliente.cnpj_cpf)}</div>}
                        </TableCell>
                        <TableCell data-label="Início">{formatDateWithTimezone(contrato.data_inicio, empresaTimezone)}</TableCell>
                        <TableCell data-label="Fim">{formatDateWithTimezone(contrato.data_fim, empresaTimezone)}</TableCell>
                        <TableCell data-label="Status" className="text-center">
                          <span className={`px-2 py-1 rounded-xl text-xs font-semibold ${getStatusBadge(displayStatus)}`}>
                            {displayStatus}
                          </span>
                        </TableCell>
                        <TableCell className="text-right actions-cell">
                          <div className="flex justify-end items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => handleOpenPdf(contrato)} title="Abrir Contrato">
                              <FileText className="h-4 w-4 text-blue-400" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleShare(contrato)} title="Compartilhar">
                              <Share2 className="h-4 w-4 text-green-400" />
                            </Button>
                            {isExpired ? (
                              <Button variant="ghost" size="icon" className="text-emerald-400 hover:text-emerald-300 rounded-xl" onClick={() => handleInitiateRenewal(contrato)} title="Renovar contrato">
                                <RefreshCw className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button variant="ghost" size="icon" className="text-yellow-400 hover:text-yellow-300 rounded-xl" onClick={() => handleInitiateEdit(contrato)} title="Editar">
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-400 hover:text-red-300 rounded-xl"
                              onClick={() => handleInitiateDelete(contrato)}
                              title="Excluir"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )})
                  ) : (
                    <TableRow>
                      <TableCell colSpan="6" className="text-center text-gray-400 py-10">
                        {userRole === 'coletor'
                          ? 'Nenhum contrato cadastrado por você.'
                          : 'Nenhum contrato encontrado.'
                        }
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </div>
        </motion.div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          pageSize={pageSize}
          totalCount={totalCount}
        />
      </div>

      {isViewModalOpen && selectedContrato && (
        <ContratoViewModal
          contrato={selectedContrato}
          isOpen={isViewModalOpen}
          onClose={() => setIsViewModalOpen(false)}
        />
      )}
    </>
  );
};

export default ListaContratos;