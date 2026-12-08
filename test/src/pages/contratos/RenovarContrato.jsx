import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useParams } from 'react-router-dom';
import { addMonths, format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowLeft, CalendarDays, FilePlus2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { formatDateWithTimezone, getZonedNow } from '@/lib/utils';
import { logAction } from '@/lib/logger';

const getTodayISO = (timezone) => format(getZonedNow(timezone), 'yyyy-MM-dd');

const RenovarContrato = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [contrato, setContrato] = useState(null);
  const [empresa, setEmpresa] = useState(null);
  const [dataInicio, setDataInicio] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const dataFim = useMemo(() => {
    if (!dataInicio) return '';
    return format(addMonths(parseISO(dataInicio), 12), 'yyyy-MM-dd');
  }, [dataInicio]);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      setLoading(true);
      const { data: empresaData, error: empresaError } = await supabase
        .from('empresa')
        .select('*')
        .single();

      if (empresaError) {
        toast({ title: 'Erro ao carregar dados da empresa', description: empresaError.message, variant: 'destructive' });
        navigate('/test/cadastro/contratos');
        return;
      }

      const { data: contractData, error: contractError } = await supabase
        .from('contratos')
        .select('*, pessoa:clientes(*), produto_troca:produtos!contratos_produto_troca_id_fkey(id, nome, unidade)')
        .eq('id', id)
        .single();

      if (contractError || !contractData) {
        toast({ title: 'Erro ao carregar contrato', description: contractError?.message || 'Contrato não encontrado.', variant: 'destructive' });
        navigate('/test/cadastro/contratos');
        return;
      }

      const today = getTodayISO(empresaData.timezone);
      const contractIsExpired = contractData.status === 'Vencido'
        || (contractData.status === 'Ativo' && contractData.data_fim < today);
      if (!contractIsExpired || !contractData.data_fim || contractData.data_fim >= today) {
        toast({
          title: 'Contrato ainda não vencido',
          description: 'A renovação fica disponível após o vencimento do contrato.',
          variant: 'destructive',
        });
        navigate('/test/cadastro/contratos');
        return;
      }

      if (active) {
        setContrato(contractData);
        setEmpresa(empresaData);
        setDataInicio(today);
        setLoading(false);
      }
    };

    fetchData();
    return () => { active = false; };
  }, [id, navigate, toast]);

  const handleRenew = async () => {
    if (!contrato || !user?.id || !dataInicio || !dataFim) {
      toast({ title: 'Não foi possível iniciar a renovação', description: 'Confira o contrato e as datas selecionadas.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const { data: existingAddenda, error: addendaError } = await supabase
        .from('contratos')
        .select('id, status, numero_aditivo')
        .eq('contrato_pai_id', contrato.id)
      if (addendaError) throw addendaError;
      const blockingAddenda = (existingAddenda || []).filter(addendum =>
        ['Aguardando Assinatura', 'Ativo'].includes(addendum.status)
      );
      if (blockingAddenda.length) {
        throw new Error('Este contrato já possui um termo aditivo. Se a vigência também venceu, renove a partir do aditivo mais recente.');
      }

      const highestExistingAddendum = (existingAddenda || [])
        .reduce((highest, addendum) => Math.max(highest, Number(addendum.numero_aditivo || 0)), 0);
      const numeroAditivo = Math.max(Number(contrato.numero_aditivo || 0), highestExistingAddendum) + 1;
      const contratoReferenciaNumero = contrato.contrato_referencia_numero
        || contrato.numero_contrato
        || `CONTRATO-${contrato.id.slice(0, 8)}`;
      const contratoReferenciaData = contrato.contrato_referencia_data || contrato.data_inicio;
      if (!contratoReferenciaData) {
        throw new Error('O contrato original não possui data de início para gerar o termo aditivo.');
      }

      const { data: novoAditivo, error: insertError } = await supabase
        .from('contratos')
        .insert({
          cliente_id: contrato.cliente_id,
          numero_contrato: `${contratoReferenciaNumero}-TA${String(numeroAditivo).padStart(2, '0')}`,
          data_inicio: dataInicio,
          data_fim: dataFim,
          status: 'Aguardando Assinatura',
          tipo_coleta: contrato.tipo_coleta,
          valor_coleta: contrato.valor_coleta,
          fator_troca: contrato.fator_troca,
          produto_troca_id: contrato.produto_troca_id,
          frequencia_coleta: contrato.frequencia_coleta,
          usa_recipiente: contrato.usa_recipiente,
          qtd_recipiente: contrato.qtd_recipiente,
          user_id: user.id,
          assinatura_url: null,
          pdf_url: null,
          tipo_documento: 'aditivo',
          contrato_pai_id: contrato.id,
          numero_aditivo: numeroAditivo,
          contrato_referencia_numero: contratoReferenciaNumero,
          contrato_referencia_data: contratoReferenciaData,
        })
        .select('id, numero_contrato')
        .single();

      if (insertError) throw insertError;

      await logAction('renew_contract_addendum_created', {
        contrato_original_id: contrato.id,
        contrato_aditivo_id: novoAditivo.id,
        numero_aditivo: numeroAditivo,
        data_inicio: dataInicio,
        data_fim: dataFim,
      });

      toast({
        title: 'Termo aditivo criado',
        description: `O aditivo ${novoAditivo.numero_contrato} está aguardando assinatura.`,
        variant: 'success',
      });
      navigate(`/assinatura/${novoAditivo.id}`);
    } catch (error) {
      toast({ title: 'Erro ao renovar contrato', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const clienteNome = contrato?.pessoa?.nome_fantasia || contrato?.pessoa?.razao_social || 'Cliente';
  const timezone = empresa?.timezone || 'America/Sao_Paulo';

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin text-emerald-400" /></div>;
  }

  return (
    <>
      <Helmet><title>Renovar Contrato - RJR Óleo</title></Helmet>
      <div className="max-w-3xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => navigate('/test/cadastro/contratos')} className="text-emerald-200 hover:text-white">
          <ArrowLeft className="mr-2 h-4 w-4" /> Voltar à lista
        </Button>
        <Card className="bg-white/10 border-white/10 text-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><FilePlus2 className="h-5 w-5 text-emerald-400" /> Renovar contrato</CardTitle>
            <CardDescription className="text-emerald-100/70">
              Será criado um termo aditivo vinculado ao contrato original. O contrato atual e seu histórico serão preservados.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-1">
              <p><span className="text-emerald-200">Contrato:</span> {contrato?.numero_contrato}</p>
              <p><span className="text-emerald-200">Cliente:</span> {clienteNome}</p>
              <p><span className="text-emerald-200">Vigência anterior:</span> {formatDateWithTimezone(contrato?.data_inicio, timezone)} – {formatDateWithTimezone(contrato?.data_fim, timezone)}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="renewal-start">Início da nova vigência</Label>
                <div className="relative">
                  <CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200" />
                  <Input
                    id="renewal-start"
                    type="date"
                    value={dataInicio}
                    onChange={(event) => setDataInicio(event.target.value)}
                    className="bg-white/10 border-white/20 text-white pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="renewal-end">Término (12 meses)</Label>
                <Input
                  id="renewal-end"
                  type="date"
                  value={dataFim}
                  disabled
                  className="bg-white/5 border-white/20 text-white"
                />
              </div>
            </div>

            <p className="text-sm text-emerald-100/70">
              O termo será gerado com vigência de 12 meses e encaminhado ao fluxo de assinatura já utilizado pelos contratos.
            </p>
            <div className="flex justify-end">
              <Button onClick={handleRenew} disabled={saving || !dataInicio || !dataFim} className="bg-emerald-600 hover:bg-emerald-700">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FilePlus2 className="mr-2 h-4 w-4" />}
                Criar termo e abrir assinatura
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default RenovarContrato;
