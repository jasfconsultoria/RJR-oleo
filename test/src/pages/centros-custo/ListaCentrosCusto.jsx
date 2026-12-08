import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { PlusCircle, Edit, Trash2, Loader2, Search, Tag, ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { logAction } from '@/lib/logger';
import CentroCustoFilters from '@/components/centros-custo/CentroCustoFilters';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { formatCostCenterCode, formatCostCenterName, getCostCenterLocalName } from '@/lib/costCenters';

const ListaCentrosCusto = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [centrosCusto, setCentrosCusto] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [sortConfig, setSortConfig] = useState({ field: 'name', direction: 'asc' });

  const fetchCentrosCusto = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('centro_custos')
      .select('id, codigo, codigo_nivel, nome, nome_local, parent_id, created_at')
      .order('codigo_nivel', { ascending: true });

    if (error) {
      toast({ title: 'Erro ao buscar centros de custo', description: error.message, variant: 'destructive' });
      setCentrosCusto([]);
    } else {
      setCentrosCusto(data || []);
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    fetchCentrosCusto();
  }, [fetchCentrosCusto]);

  const handleDelete = async (id) => {
    setDeletingId(id);
    const { error } = await supabase.from('centro_custos').delete().eq('id', id);

    if (error) {
      toast({ title: 'Erro ao excluir centro de custo', description: error.message, variant: 'destructive' });
      await logAction('delete_cost_center_failed', { error: error.message, cost_center_id: id });
    } else {
      toast({ title: 'Centro de custo excluído', description: 'O centro de custo foi removido com sucesso.', variant: 'success' });
      await logAction('delete_cost_center_success', { cost_center_id: id });
      fetchCentrosCusto(); // Refresh the list
    }
    setDeletingId(null);
  };

  const groupedCentrosCusto = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase('pt-BR');
    const compareCenters = (left, right) => {
      const direction = sortConfig.direction === 'asc' ? 1 : -1;
      const comparison = sortConfig.field === 'code'
        ? Number(left.codigo_nivel || 0) - Number(right.codigo_nivel || 0)
        : getCostCenterLocalName(left).localeCompare(getCostCenterLocalName(right), 'pt-BR', { sensitivity: 'base' });

      return direction * (comparison || getCostCenterLocalName(left).localeCompare(getCostCenterLocalName(right), 'pt-BR'));
    };

    return centrosCusto
      .filter((centro) => !centro.parent_id)
      .sort(compareCenters)
      .map((grupo) => {
        const itens = centrosCusto
          .filter((centro) => centro.parent_id === grupo.id)
          .sort(compareCenters);
        const grupoMatches = !term || getCostCenterLocalName(grupo).toLocaleLowerCase('pt-BR').includes(term);
        const matchingItems = itens.filter((item) =>
          !term ||
          formatCostCenterName(item, grupo).toLocaleLowerCase('pt-BR').includes(term) ||
          item.nome.toLocaleLowerCase('pt-BR').includes(term)
        );

        return {
          grupo,
          itens: grupoMatches || !term ? itens : matchingItems,
          visible: grupoMatches || matchingItems.length > 0,
        };
      })
      .filter((item) => item.visible);
  }, [centrosCusto, searchTerm, sortConfig]);

  const toggleSort = (field) => {
    setSortConfig((current) => ({
      field,
      direction: current.field === field && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const sortIcon = (field) => {
    if (sortConfig.field !== field) return <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />;
    return sortConfig.direction === 'asc'
      ? <ArrowUp className="h-3.5 w-3.5" />
      : <ArrowDown className="h-3.5 w-3.5" />;
  };

  const renderActions = (centro) => (
    <div className="flex justify-end items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate(`/test/centros-custo/editar/${centro.id}`)}
        className="text-yellow-400 hover:text-yellow-300 rounded-xl"
        aria-label={`Editar ${getCostCenterLocalName(centro)}`}
      >
        <Edit className="h-4 w-4" />
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="text-red-400 hover:text-red-300 rounded-xl"
            disabled={deletingId === centro.id}
            aria-label={`Excluir ${getCostCenterLocalName(centro)}`}
          >
            {deletingId === centro.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="bg-emerald-900 border-emerald-700 text-white rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription className="text-emerald-300">
              Esta ação não pode ser desfeita. Isso excluirá permanentemente o centro de custo "{getCostCenterLocalName(centro)}".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-gray-500 text-gray-300 rounded-xl">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => handleDelete(centro.id)} className="bg-red-500 hover:bg-red-600 rounded-xl">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );

  return (
    <>
      <Helmet>
        <title>Centro de Custos - RJR Óleo</title>
      </Helmet>
      <div className="space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
              <Tag className="w-8 h-8 text-emerald-400" /> Centro de Custos
            </h1>
            <p className="text-emerald-200/80 mt-1">Gerencie os centros de custo da empresa.</p>
          </div>
          <Button onClick={() => navigate('/test/centros-custo/novo')} className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto rounded-xl">
            <PlusCircle className="mr-2 h-4 w-4" />
            Novo Centro de Custo
          </Button>
        </motion.div>

        <CentroCustoFilters
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
        />

        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white/10 backdrop-blur-sm rounded-xl">
          <div className="overflow-x-auto rounded-xl">
            {loading ? (
              <div className="flex justify-center items-center h-40">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
              </div>
            ) : (
              <Table className="responsive-table">
                <TableHeader>
                  <TableRow className="border-white/20 hover:bg-transparent">
                    <TableHead
                      className="text-emerald-300 w-[100px]"
                      aria-sort={sortConfig.field === 'code' ? (sortConfig.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button type="button" onClick={() => toggleSort('code')} className="inline-flex items-center gap-1">
                        Código {sortIcon('code')}
                      </button>
                    </TableHead>
                    <TableHead
                      className="text-emerald-300"
                      aria-sort={sortConfig.field === 'name' ? (sortConfig.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1">
                        Nome {sortIcon('name')}
                      </button>
                    </TableHead>
                    <TableHead className="text-emerald-300 text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {groupedCentrosCusto.length > 0 ? (
                    groupedCentrosCusto.map(({ grupo, itens }) => (
                      <React.Fragment key={grupo.id}>
                        <TableRow className="border-white/10 hover:bg-white/5">
                          <TableCell colSpan={3} className="p-0">
                            <div className="flex items-start gap-2 pr-3">
                              <Accordion type="multiple" className="min-w-0 flex-1">
                                <AccordionItem value={grupo.id} className="border-0">
                                  <AccordionTrigger className="px-4 py-3 hover:no-underline">
                                    <span className="grid flex-1 grid-cols-[80px_minmax(0,1fr)] items-center gap-3 text-left">
                                      <span className="font-mono text-emerald-200">{formatCostCenterCode(grupo)}</span>
                                      <span className="font-semibold text-white">
                                        {getCostCenterLocalName(grupo)}
                                        <span className="ml-2 text-xs font-normal text-emerald-200/80">
                                          {itens.length} {itens.length === 1 ? 'item' : 'itens'}
                                        </span>
                                      </span>
                                    </span>
                                  </AccordionTrigger>
                                  <AccordionContent className="px-4">
                                    {itens.length > 0 ? (
                                      <div className="divide-y divide-white/10 rounded-lg border border-white/10">
                                        {itens.map((item) => (
                                          <div key={item.id} className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 hover:bg-white/5">
                                            <span className="font-mono text-emerald-200">{formatCostCenterCode(item, grupo)}</span>
                                            <span className="font-medium text-white">{getCostCenterLocalName(item)}</span>
                                            {renderActions(item)}
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="py-2 text-sm text-emerald-100/70">Nenhum item neste grupo.</p>
                                    )}
                                  </AccordionContent>
                                </AccordionItem>
                              </Accordion>
                              <div className="mt-1">{renderActions(grupo)}</div>
                            </div>
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-400 py-8">
                        Nenhum centro de custo encontrado.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default ListaCentrosCusto;