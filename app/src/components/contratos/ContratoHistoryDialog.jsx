import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';

const eventLabels = {
  criacao: 'Criação',
  versao_inicial: 'Versão anterior à primeira alteração registrada',
  alteracao: 'Alteração',
  alteracao_status: 'Alteração de status',
};

const ContractVersionDetails = ({ snapshot }) => {
  const fields = [
    ['Início', snapshot.data_inicio],
    ['Fim', snapshot.data_fim],
    ['Tipo de coleta', snapshot.tipo_coleta],
    ['Valor por kg', snapshot.valor_coleta],
    ['Fator de troca', snapshot.fator_troca],
    ['Frequência', snapshot.frequencia_coleta],
    ['Usa recipiente', snapshot.usa_recipiente ? 'Sim' : 'Não'],
    ['Quantidade de recipientes', snapshot.qtd_recipiente],
  ];

  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
      {fields.map(([label, value]) => (
        <div key={label}>
          <dt className="text-emerald-200/70">{label}</dt>
          <dd className="text-white">{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
};

const ContratoHistoryDialog = ({ isOpen, onClose, clienteId }) => {
  const { toast } = useToast();
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !clienteId) return undefined;

    let active = true;
    const fetchVersions = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('contrato_historico')
        .select('id, contrato_id, numero_contrato, versao, evento, status, motivo, snapshot, cliente_snapshot, alterado_por, aprovado_por, created_at')
        .eq('cliente_id', clienteId)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (error) {
        toast({
          title: 'Erro ao carregar histórico',
          description: error.message,
          variant: 'destructive',
        });
        setVersions([]);
      } else {
        setVersions(data || []);
      }
      setLoading(false);
    };

    fetchVersions();
    return () => { active = false; };
  }, [clienteId, isOpen, toast]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-white/10 text-white max-w-3xl rounded-xl">
        <DialogHeader>
          <DialogTitle>Histórico de versões dos contratos</DialogTitle>
          <DialogDescription className="text-emerald-100/70">
            Versões e alterações registradas para este cliente.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] overflow-y-auto space-y-3 pr-1">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
            </div>
          ) : versions.length ? (
            versions.map(version => (
              <article key={version.id} className="rounded-lg border border-white/10 bg-white/5 p-4 space-y-3">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">
                      {version.numero_contrato || 'Contrato'} · versão {version.versao}
                    </h3>
                    <p className="text-sm text-emerald-200/70">
                      {eventLabels[version.evento] || version.evento} · {format(new Date(version.created_at), 'dd/MM/yyyy HH:mm')}
                    </p>
                  </div>
                  <span className="h-fit rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-200">
                    {version.status || 'Sem status'}
                  </span>
                </div>

                {version.motivo && (
                  <p className="text-sm">
                    <span className="text-emerald-200/70">Justificativa: </span>{version.motivo}
                  </p>
                )}
                <p className="text-xs text-emerald-200/70">
                  Alterado por: {version.alterado_por || 'Sistema'}
                </p>
                {version.snapshot?.pdf_url && (
                  <a
                    href={version.snapshot.pdf_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-sm text-emerald-300 hover:text-white underline"
                  >
                    Abrir documento desta versão
                  </a>
                )}

                <details className="group">
                  <summary className="cursor-pointer text-sm text-emerald-300 hover:text-white">
                    Ver dados desta versão
                  </summary>
                  <div className="mt-3">
                    <ContractVersionDetails snapshot={version.snapshot || {}} />
                    {version.aprovado_por && (
                      <p className="mt-3 text-xs text-emerald-200/70">
                        Aprovador: {version.aprovado_por}
                      </p>
                    )}
                  </div>
                </details>
              </article>
            ))
          ) : (
            <p className="py-8 text-center text-emerald-100/70">
              Ainda não há versões registradas para este cliente.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ContratoHistoryDialog;
