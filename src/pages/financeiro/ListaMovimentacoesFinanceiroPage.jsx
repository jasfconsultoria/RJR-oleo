import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Loader2, PlusCircle, Edit, Trash2, Search, ListChecks, TrendingUp, TrendingDown, Eye } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Pagination } from '@/components/ui/pagination';
import { logAction } from '@/lib/logger';
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import ClienteSearchableSelect from '@/components/clientes/ClienteSearchableSelect';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatNumber, buildClienteSearchFilter } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';

const ListaMovimentacoesFinanceiroPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    searchTerm: '',
    clientSearchTerm: '',
    startDate: startOfMonth(new Date()),
    endDate: endOfMonth(new Date()),
    type: 'all',
  });
  const debouncedFilters = useDebounce(filters, 500);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [empresa, setEmpresa] = useState(null);
  const [totalValorPeriodo, setTotalValorPeriodo] = useState(0);
  const [totalCredito, setTotalCredito] = useState(0);
  const [totalDebito, setTotalDebito] = useState(0);
  const [chartData, setChartData] = useState([]);
  
  // Período anterior
  const [totalCreditoAnterior, setTotalCreditoAnterior] = useState(0);
  const [totalDebitoAnterior, setTotalDebitoAnterior] = useState(0);
  const [totalSaldoAnterior, setTotalSaldoAnterior] = useState(0);

  const pageSize = useMemo(() => empresa?.items_per_page || 25, [empresa]);

  useEffect(() => {
    const fetchEmpresa = async () => {
      try {
        const { data, error } = await supabase.from('empresa').select('items_per_page').single();
        if (error) {
          console.warn('⚠️ [Config] Usando padrões de empresa devido a erro:', error.message);
          setEmpresa({ items_per_page: 25 });
        } else {
          setEmpresa(data || { items_per_page: 25 });
        }
      } catch (err) {
        setEmpresa({ items_per_page: 25 });
      }
    };
    fetchEmpresa();
  }, [toast]);

  const fetchMovimentacoes = useCallback(async () => {
    if (!empresa) return;
    setLoading(true);
    const from = (currentPage - 1) * pageSize;
    const to = from + pageSize - 1;

    // Determinar quais joins precisam ser !inner para filtragem
    const clientJoin = debouncedFilters.clientSearchTerm ? '!inner' : '';

    let query = supabase
      .from('credito_debito')
      .select(`
        id,
        issue_date,
        type,
        cliente:clientes${clientJoin}(id, razao_social, nome_fantasia),
        description,
        document_number,
        total_value
      `, { count: 'exact' });

    // Filtros do servidor - Busca Geral (Descrição/Documento)
    if (debouncedFilters.searchTerm) {
      query = query.or(`description.ilike.%${debouncedFilters.searchTerm}%,document_number.ilike.%${debouncedFilters.searchTerm}%`);
    }

    // Filtro por Cliente (Server-side)
    if (debouncedFilters.clientSearchTerm) {
      const clientFilter = buildClienteSearchFilter(debouncedFilters.clientSearchTerm);
      query = query.or(clientFilter, { foreignTable: 'clientes' });
    }

    // Filtros de Data
    if (debouncedFilters.startDate) {
      query = query.gte('issue_date', format(debouncedFilters.startDate, 'yyyy-MM-dd'));
    }
    if (debouncedFilters.endDate) {
      query = query.lte('issue_date', format(debouncedFilters.endDate, 'yyyy-MM-dd'));
    }

    // Filtro de Tipo
    if (debouncedFilters.type !== 'all') {
      query = query.eq('type', debouncedFilters.type);
    }

    // Ordenação e Paginação
    query = query
      .order('issue_date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error('Erro ao buscar movimentações financeiras:', error);
      toast({ title: 'Erro ao buscar movimentações', description: error.message, variant: 'destructive' });
      setMovimentacoes([]);
      setTotalCount(0);
    } else {
      setMovimentacoes(data || []);
      setTotalCount(count || 0);
    }
    setLoading(false);
  }, [toast, currentPage, pageSize, debouncedFilters, empresa]);

  const fetchTotalPeriodo = useCallback(async () => {
    if (!empresa) return;
    
    const clientJoin = debouncedFilters.clientSearchTerm ? '!inner' : '';

    let query = supabase
      .from('credito_debito')
      .select(`
        id,
        total_value,
        type
      `);

    if (debouncedFilters.searchTerm) {
      query = query.or(`description.ilike.%${debouncedFilters.searchTerm}%,document_number.ilike.%${debouncedFilters.searchTerm}%`);
    }

    if (debouncedFilters.clientSearchTerm) {
      const clientFilter = buildClienteSearchFilter(debouncedFilters.clientSearchTerm);
      query = query.or(clientFilter, { foreignTable: 'clientes' });
    }

    if (debouncedFilters.startDate) {
      query = query.gte('issue_date', format(debouncedFilters.startDate, 'yyyy-MM-dd'));
    }
    if (debouncedFilters.endDate) {
      query = query.lte('issue_date', format(debouncedFilters.endDate, 'yyyy-MM-dd'));
    }

    if (debouncedFilters.type !== 'all') {
      query = query.eq('type', debouncedFilters.type);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Erro ao buscar total por período:', error);
      return;
    }

    const credito = data.reduce((acc, mov) => {
      return mov.type === 'credito' ? acc + (Number(mov.total_value) || 0) : acc;
    }, 0);

    const debito = data.reduce((acc, mov) => {
      return mov.type === 'debito' ? acc + (Number(mov.total_value) || 0) : acc;
    }, 0);

    // Saldo = Crédito - Débito
    const saldo = credito - debito;

    setTotalCredito(credito);
    setTotalDebito(debito);
    setTotalValorPeriodo(saldo);
    
    // Buscar dados do período anterior
    fetchPreviousPeriodData();
  }, [debouncedFilters, empresa]);

  const fetchPreviousPeriodData = useCallback(async () => {
    if (!empresa || !debouncedFilters.startDate || !debouncedFilters.endDate) return;

    // Calcular período anterior com mesma duração
    const duration = debouncedFilters.endDate.getTime() - debouncedFilters.startDate.getTime();
    const previousEndDate = new Date(debouncedFilters.startDate.getTime() - 1);
    const previousStartDate = new Date(previousEndDate.getTime() - duration);

    const clientJoin = debouncedFilters.clientSearchTerm ? '!inner' : '';

    let query = supabase
      .from('credito_debito')
      .select(`
        id,
        total_value,
        type
      `);

    if (debouncedFilters.searchTerm) {
      query = query.or(`description.ilike.%${debouncedFilters.searchTerm}%,document_number.ilike.%${debouncedFilters.searchTerm}%`);
    }

    if (debouncedFilters.clientSearchTerm) {
      const clientFilter = buildClienteSearchFilter(debouncedFilters.clientSearchTerm);
      query = query.or(clientFilter, { foreignTable: 'clientes' });
    }

    query = query
      .gte('issue_date', format(previousStartDate, 'yyyy-MM-dd'))
      .lte('issue_date', format(previousEndDate, 'yyyy-MM-dd'));

    if (debouncedFilters.type !== 'all') {
      query = query.eq('type', debouncedFilters.type);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Erro ao buscar dados do período anterior:', error);
      return;
    }

    const creditoAnterior = (data || []).reduce((acc, mov) => {
      return mov.type === 'credito' ? acc + (Number(mov.total_value) || 0) : acc;
    }, 0);

    const debitoAnterior = (data || []).reduce((acc, mov) => {
      return mov.type === 'debito' ? acc + (Number(mov.total_value) || 0) : acc;
    }, 0);

    const saldoAnterior = creditoAnterior - debitoAnterior;

    setTotalCreditoAnterior(creditoAnterior);
    setTotalDebitoAnterior(debitoAnterior);
    setTotalSaldoAnterior(saldoAnterior);
  }, [debouncedFilters, empresa]);

  const fetchChartData = useCallback(async () => {
    if (!empresa) return;

    const startDateISO = debouncedFilters.startDate ? format(debouncedFilters.startDate, 'yyyy-MM-dd') : null;
    const endDateISO = debouncedFilters.endDate ? format(debouncedFilters.endDate, 'yyyy-MM-dd') : null;

    let query = supabase
      .from('credito_debito')
      .select('data_lancamento, tipo, valor_total');

    if (startDateISO) {
      query = query.gte('issue_date', startDateISO);
    }
    if (endDateISO) {
      query = query.lte('issue_date', endDateISO);
    }

    if (debouncedFilters.type !== 'all') {
      query = query.eq('type', debouncedFilters.type);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Erro ao buscar dados do gráfico:', error);
      return;
    }

    // Agrupar por mês
    const groupedData = {};
    (data || []).forEach(item => {
      const date = parseISO(item.issue_date);
      const monthKey = format(date, 'MMM/yyyy', { locale: ptBR });
      
      if (!groupedData[monthKey]) {
        groupedData[monthKey] = { name: monthKey, credito: 0, debito: 0 };
      }

      if (item.type === 'credito') {
        groupedData[monthKey].credito += Number(item.total_value) || 0;
      } else {
        groupedData[monthKey].debito += Number(item.total_value) || 0;
      }
    });

    setChartData(Object.values(groupedData));
  }, [debouncedFilters, empresa]);

  useEffect(() => {
    if (empresa) {
      fetchMovimentacoes();
      fetchTotalPeriodo();
      fetchChartData();
    }
  }, [fetchMovimentacoes, fetchTotalPeriodo, fetchChartData, empresa]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedFilters, pageSize]);

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('credito_debito').delete().eq('id', id);
    if (error) {
      toast({ title: 'Erro ao deletar movimentação', description: error.message, variant: 'destructive' });
    } else {
      await logAction('delete_financial_movement', { movimentacao_id: id });
      toast({ title: 'Movimentação deletada com sucesso' });
      fetchMovimentacoes();
    }
  };

  // Função para obter o nome de exibição do cliente
  const getClientDisplayName = (cliente) => {
    if (!cliente) return 'N/A';

    const nomeFantasia = cliente.nome_fantasia || '';
    const razaoSocial = cliente.razao_social || '';

    if (nomeFantasia && razaoSocial) {
      return `${nomeFantasia} - ${razaoSocial}`;
    }
    return nomeFantasia || razaoSocial || 'Cliente sem nome';
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const getMovementIcon = (type) => {
    return type === 'credito' ? <TrendingUp className="h-4 w-4 text-green-400" /> : <TrendingDown className="h-4 w-4 text-red-400" />;
  };

  const getEditRoute = (mov) => {
    return mov.type === 'credito' ? `/app/financeiro/credito/editar/${mov.id}` : `/app/financeiro/debito/editar/${mov.id}`;
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-2 bg-gray-800/80 border border-gray-600 rounded-xl text-white">
          <p className="label font-bold">{`Mês: ${label}`}</p>
          <p className="text-green-400">{`Créditos : R$ ${formatNumber(payload[0].value)}`}</p>
          <p className="text-red-400">{`Débitos : R$ ${formatNumber(payload[1].value)}`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <Helmet><title>Movimentações Financeiras - RJR Óleo</title></Helmet>
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
              <ListChecks className="w-8 h-8 text-emerald-400" /> Movimentações Financeiras
            </h1>
            <p className="text-emerald-200/80 mt-1">Visualize e gerencie todos os créditos e débitos do sistema.</p>
          </div>
          <div className="flex gap-2 flex-wrap justify-end w-full sm:w-auto">
            <Button onClick={() => navigate('/app/financeiro/credito/novo')} className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto rounded-xl">
              <PlusCircle className="mr-2 h-4 w-4" /> Novo Crédito
            </Button>
            <Button onClick={() => navigate('/app/financeiro/debito/novo')} className="bg-red-600 hover:bg-red-700 text-white w-full sm:w-auto rounded-xl">
              <PlusCircle className="mr-2 h-4 w-4" /> Novo Débito
            </Button>
          </div>
        </motion.div>

        {/* Filtros */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white/10 backdrop-blur-sm rounded-xl p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Buscar */}
            <div className="relative">
              <Input
                placeholder="Buscar documentos..."
                value={filters.searchTerm}
                onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
                className="pl-9 bg-white/5 border-white/20 text-white placeholder:text-white/50 rounded-xl"
              />
              <Search className="absolute left-3 top-3 h-4 w-4 text-white/50" />
            </div>

            {/* Cliente */}
            <div>
              <ClienteSearchableSelect
                value={filters.clientSearchTerm}
                onChange={(value) => handleFilterChange('clientSearchTerm', value)}
                placeholder="Buscar cliente..."
              />
            </div>

            {/* Tipo */}
            <div>
              <Select value={filters.type} onValueChange={(value) => handleFilterChange('type', value)}>
                <SelectTrigger className="bg-white/5 border-white/20 text-white rounded-xl">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/20">
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="credito">Crédito</SelectItem>
                  <SelectItem value="debito">Débito</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Range Picker */}
            <div className="lg:col-span-2">
              <DateRangePicker
                startDate={filters.startDate}
                endDate={filters.endDate}
                onStartDateChange={(date) => handleFilterChange('startDate', date)}
                onEndDateChange={(date) => handleFilterChange('endDate', date)}
              />
            </div>
          </div>
        </motion.div>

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
                    <th className="p-2 text-left text-white">Data</th>
                    <th className="p-2 text-left text-white">Tipo</th>
                    <th className="p-2 text-left text-white">Documento</th>
                    <th className="p-2 text-left text-white">Cliente</th>
                    <th className="p-2 text-left text-white">Descrição</th>
                    <th className="p-2 text-right text-white">Valor</th>
                    <th className="p-2 text-right text-white">Ações</th>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movimentacoes.length > 0 ? (
                    movimentacoes.map(mov => (
                      <TableRow key={mov.id} className="border-b-0 md:border-b border-white/10 text-white/90 hover:bg-white/5 text-sm">
                        <TableCell data-label="Data">{format(parseISO(mov.issue_date), 'dd/MM/yyyy', { locale: ptBR })}</TableCell>
                        <TableCell data-label="Tipo" className="capitalize flex items-center gap-2">
                          {getMovementIcon(mov.type)} {mov.type}
                        </TableCell>
                        <TableCell data-label="Documento">{mov.document_number || '-'}</TableCell>
                        <TableCell data-label="Cliente">
                          {getClientDisplayName(mov.cliente)}
                        </TableCell>
                        <TableCell data-label="Descrição">{mov.description || '-'}</TableCell>
                        <TableCell data-label="Valor" className="text-right font-semibold">
                          <span className={mov.type === 'credito' ? 'text-green-400' : 'text-red-400'}>
                            R$ {formatNumber(mov.total_value)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right actions-cell">
                          <TooltipProvider>
                            <div className="flex justify-end items-center gap-2">
                              {/* Botão Editar */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-yellow-400 hover:text-yellow-300 rounded-xl"
                                    onClick={() => navigate(getEditRoute(mov))}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent className="bg-gray-800 text-white border-gray-700 rounded-xl">
                                  <p>Editar movimentação</p>
                                </TooltipContent>
                              </Tooltip>

                              {/* Botão Excluir */}
                              <AlertDialog>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <AlertDialogTrigger asChild>
                                      <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-300 rounded-xl">
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </AlertDialogTrigger>
                                  </TooltipTrigger>
                                  <TooltipContent className="bg-gray-800 text-white border-gray-700 rounded-xl">
                                    <p>Excluir movimentação</p>
                                  </TooltipContent>
                                </Tooltip>
                                <AlertDialogContent className="bg-emerald-900 border-emerald-700 text-white rounded-xl">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                                    <AlertDialogDescription className="text-emerald-300">
                                      Essa ação não pode ser desfeita. Isso deletará permanentemente a movimentação.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel className="border-gray-500 text-gray-300 rounded-xl">Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(mov.id)} className="bg-red-500 hover:bg-red-600 rounded-xl">
                                      Deletar
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TooltipProvider>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow><TableCell colSpan="7" className="text-center text-gray-400 py-10">Nenhuma movimentação encontrada.</TableCell></TableRow>
                  )}
                </TableBody>
                {movimentacoes.length > 0 && (
                  <TableFooter className="bg-white/5 border-t border-white/20">
                    {/* Linha de Total Crédito */}
                    <TableRow className="hover:bg-transparent text-white font-bold border-b border-white/10">
                      <TableCell colSpan={5} className="text-right py-3 pr-4">Total Crédito:</TableCell>
                      <TableCell className="text-right py-3 text-green-400">
                        R$ {formatNumber(totalCredito)}
                      </TableCell>
                      <TableCell />
                    </TableRow>

                    {/* Linha de Total Débito */}
                    <TableRow className="hover:bg-transparent text-white font-bold border-b border-white/10">
                      <TableCell colSpan={5} className="text-right py-3 pr-4">Total Débito:</TableCell>
                      <TableCell className="text-right py-3 text-red-400">
                        R$ {formatNumber(totalDebito)}
                      </TableCell>
                      <TableCell />
                    </TableRow>

                    {/* Linha de Saldo no Período */}
                    <TableRow className="hover:bg-transparent text-white font-bold">
                      <TableCell colSpan={5} className="text-right py-3 pr-4">Saldo no Período:</TableCell>
                      <TableCell className={`text-right py-3 font-semibold ${totalValorPeriodo >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        R$ {formatNumber(totalValorPeriodo)}
                      </TableCell>
                      <TableCell />
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            )}
          </div>
        </motion.div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          pageSize={pageSize}
          totalCount={totalCount}
        />

        {/* Card de Comparação de Períodos */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-white/10 backdrop-blur-sm border-white/10 text-white rounded-xl">
            <CardHeader>
              <CardTitle className="text-emerald-300">Comparação de Períodos</CardTitle>
              <CardDescription className="text-gray-400">
                Visão horizontal de créditos, débitos e saldos do período anterior versus período atual
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-white/20">
                      <th className="text-left py-3 px-4 font-semibold text-gray-300">Métrica</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-300">Período Anterior</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-300">Período Atual</th>
                      <th className="text-right py-3 px-4 font-semibold text-gray-300">Variação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Linha de Créditos */}
                    <tr className="border-b border-white/10">
                      <td className="py-3 px-4 font-medium">Créditos</td>
                      <td className="text-right py-3 px-4 text-green-400">R$ {formatNumber(totalCreditoAnterior)}</td>
                      <td className="text-right py-3 px-4 text-green-400">R$ {formatNumber(totalCredito)}</td>
                      <td className={`text-right py-3 px-4 font-semibold ${totalCredito - totalCreditoAnterior >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {totalCredito - totalCreditoAnterior >= 0 ? '+' : ''} R$ {formatNumber(totalCredito - totalCreditoAnterior)}
                      </td>
                    </tr>
                    {/* Linha de Débitos */}
                    <tr className="border-b border-white/10">
                      <td className="py-3 px-4 font-medium">Débitos</td>
                      <td className="text-right py-3 px-4 text-red-400">R$ {formatNumber(totalDebitoAnterior)}</td>
                      <td className="text-right py-3 px-4 text-red-400">R$ {formatNumber(totalDebito)}</td>
                      <td className={`text-right py-3 px-4 font-semibold ${totalDebito - totalDebitoAnterior >= 0 ? 'text-red-400' : 'text-green-400'}`}>
                        {totalDebito - totalDebitoAnterior >= 0 ? '+' : ''} R$ {formatNumber(totalDebito - totalDebitoAnterior)}
                      </td>
                    </tr>
                    {/* Linha de Saldos */}
                    <tr className="bg-white/5 font-bold">
                      <td className="py-3 px-4">Saldo Período</td>
                      <td className={`text-right py-3 px-4 font-semibold ${totalSaldoAnterior >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        R$ {formatNumber(totalSaldoAnterior)}
                      </td>
                      <td className={`text-right py-3 px-4 font-semibold ${totalValorPeriodo >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        R$ {formatNumber(totalValorPeriodo)}
                      </td>
                      <td className={`text-right py-3 px-4 font-bold ${totalValorPeriodo - totalSaldoAnterior >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {totalValorPeriodo - totalSaldoAnterior >= 0 ? '+' : ''} R$ {formatNumber(totalValorPeriodo - totalSaldoAnterior)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {chartData.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="bg-white/10 backdrop-blur-sm border-white/10 text-white rounded-xl">
              <CardHeader>
                <CardTitle className="text-emerald-300">Evolução Mensal de Movimentações</CardTitle>
                <CardDescription className="text-gray-400">
                  Valores de crédito e débito por mês no período selecionado.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                    <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
                    <YAxis stroke="rgba(255,255,255,0.5)" />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Legend />
                    <Bar dataKey="credito" name="Créditos" fill="#10b981" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="debito" name="Débitos" fill="#ef4444" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </>
  );
};

export default ListaMovimentacoesFinanceiroPage;
