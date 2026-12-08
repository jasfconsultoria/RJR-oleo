import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Droplets, Scale, RefreshCw, Package, Info } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { calculateCollectionVolumes, parseCurrency, formatCurrency } from '@/lib/utils';
import { format, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { IMaskInput } from 'react-imask'; // Adicionado IMaskInput
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export function ColetaStep2({ data, onBack, onNext, onUpdate, empresaTimezone }) {
  const { toast } = useToast();
  const isCompra = data.tipo_coleta === 'Compra';
  const isDoacao = data.tipo_coleta === 'Doação';
  const percentualRejeito = parseCurrency(data.percentual_rejeito ?? '10,00');
  const volumes = calculateCollectionVolumes(
    data.quantidade_coletada,
    percentualRejeito
  );

  const lastPesoRef = React.useRef(data.quantidade_coletada);

  // Auto-cálculo de recipientes coletados (1kg = 1L aprox, recipientes de 50L)
  // Só dispara se o peso mudar, permitindo que o usuário altere manualmente depois sem ser sobrescrito pelo useEffect a cada render
  React.useEffect(() => {
    const pesoRaw = data.quantidade_coletada;
    if (pesoRaw === lastPesoRef.current) return;
    
    lastPesoRef.current = pesoRaw;
    const peso = parseCurrency(pesoRaw);

    if (peso > 0) {
      const volumeLitros = peso;
      const qtdRecipientes = Math.ceil(volumeLitros / 50);
      
      onUpdate({ 
        recipientes_coletados: qtdRecipientes,
        recipientes_entregues: qtdRecipientes
      });
    } else {
      onUpdate({ 
        recipientes_coletados: 0,
        recipientes_entregues: 0
      });
    }
  }, [data.quantidade_coletada, onUpdate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!data.quantidade_coletada || parseCurrency(data.quantidade_coletada) <= 0) {
      toast({
        title: 'Campo obrigatório',
        description: 'Por favor, informe a quantidade de óleo coletado.',
        variant: 'destructive',
      });
      return;
    }
    if (
      data.percentual_rejeito === '' ||
      !Number.isFinite(percentualRejeito) ||
      percentualRejeito < 0 ||
      percentualRejeito > 100
    ) {
      toast({
        title: 'Percentual inválido',
        description: 'Informe um percentual de rejeito entre 0 e 100.',
        variant: 'destructive',
      });
      return;
    }
    // onUpdate({ quantidade_coletada: quantidadeColetada }); // Data is already updated by IMaskInput
    if (data.recipientes_coletados > (data.total_recipientes_contrato || 0)) {
      toast({
        title: 'Atenção: Limite de Recipientes',
        description: 'O total de recipientes coletados é superior a quantidade de recipientes informado no contrato',
        variant: 'warning',
      });
    }

    onNext();
  };

  const calcularResultado = () => {
    const qtd = volumes.volume_liquido;
    if (isNaN(qtd)) return 0;

    if (isCompra) {
      const valor = parseCurrency(data.valor_compra);
      if (isNaN(valor)) return 0;
      return (qtd * valor);
    } else if (isDoacao) {
      return 0;
    } else { // Troca
      const fator = parseFloat(data.fator);
      if (isNaN(fator) || fator === 0) return 0;
      return Math.floor(qtd / fator);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      transition={{ duration: 0.3 }}
      className="bg-white/10 backdrop-blur-sm rounded-xl p-8"
    >
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
          <Scale className="w-6 h-6 text-emerald-400" />
          Etapa 2: Registro da Quantidade
        </h2>
        <p className="text-emerald-200">Informe os detalhes da coleta</p>
      </div>

      <div className="bg-white/5 rounded-lg p-6 mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">Resumo da Coleta</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div><span className="text-emerald-300">Cliente:</span><span className="text-white ml-2">{data.cliente || 'N/A'}</span></div>
          <div><span className="text-emerald-300">Data:</span><span className="text-white ml-2">{data.data_coleta instanceof Date && isValid(data.data_coleta) ? format(data.data_coleta, 'dd/MM/yyyy', { locale: ptBR }) : 'N/A'}</span></div>
          <div><span className="text-emerald-300">Hora:</span><span className="text-white ml-2">{data.hora_coleta || 'N/A'}</span></div>
          <div><span className="text-emerald-300">Tipo:</span><span className="text-white ml-2 font-bold">{data.tipo_coleta || 'N/A'}</span></div>
          {!isCompra && <div><span className="text-emerald-300">Fator:</span><span className="text-white ml-2">{data.fator || 'N/A'}</span></div>}
          {isCompra && <div><span className="text-emerald-300">Valor/kg:</span><span className="text-white ml-2">{formatCurrency(parseCurrency(data.valor_compra))}</span></div>}
          <div><span className="text-emerald-300">Recipientes Contrato:</span><span className="text-white ml-2 font-bold">{data.total_recipientes_contrato || 0}</span></div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="quantidade" className="text-white flex min-h-[3.5rem] items-center gap-2 text-lg">
              <Droplets className="w-5 h-5" />
              Quantidade de Óleo Coletado (kg) *
            </Label>
            <div className="relative">
              <IMaskInput
                mask="num"
                blocks={{
                  num: {
                    mask: Number,
                    thousandsSeparator: '.',
                    radix: ',',
                    mapToRadix: ['.'],
                    scale: 2,
                    padFractionalZeros: true,
                    normalizeZeros: true,
                    signed: false,
                  },
                }}
                as={Input}
                id="quantidade"
                type="text"
                value={String(data.quantidade_coletada || '')}
                lazy={false}
                onAccept={(value) => onUpdate({ quantidade_coletada: value })}
                placeholder="Ex: 150,50"
                inputMode="decimal"
                className="w-full h-10 bg-white/20 border border-white/30 text-white placeholder:text-white/60 text-lg text-right px-4 pr-12 rounded-xl"
                required
              />
              <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-white/60 font-medium">kg</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="percentual_rejeito" className="text-white flex min-h-[3.5rem] items-center gap-2 text-lg">
              Percentual de Rejeito (%)
            </Label>
            <div className="relative">
              <IMaskInput
                mask={{
                  mask: Number,
                  radix: ',',
                  mapToRadix: ['.'],
                  scale: 2,
                  padFractionalZeros: true,
                  normalizeZeros: true,
                  signed: false,
                  min: 0,
                  max: 100,
                }}
                as={Input}
                id="percentual_rejeito"
                type="text"
                value={String(data.percentual_rejeito ?? '10,00')}
                onAccept={(value) => onUpdate({ percentual_rejeito: value })}
                placeholder="10,00"
                inputMode="decimal"
                className="w-full h-10 bg-white/20 border border-white/30 text-white placeholder:text-white/60 text-lg text-right px-4 pr-12 rounded-xl"
                required
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60 font-medium">%</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="volume_liquido" className="text-white flex min-h-[3.5rem] items-center gap-2 text-lg">
              Saldo Líquido (kg)
            </Label>
            <div className="relative">
              <Input
                id="volume_liquido"
                type="text"
                value={volumes.volume_liquido.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                readOnly
                className="w-full h-10 bg-white/10 border border-white/30 text-white text-lg text-right px-4 pr-12 rounded-xl"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60 font-medium">kg</span>
            </div>
          </div>
        </div>

        <div className="bg-emerald-900/40 border border-emerald-500/30 rounded-lg p-5 mt-6 mb-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-400" />
            <span>Controle de Recipientes (50 Litros)</span>
            <TooltipProvider>
              <Tooltip delayDuration={200}>
                <TooltipTrigger asChild>
                  <button type="button" className="cursor-help focus:outline-none flex items-center justify-center p-1 rounded-full hover:bg-emerald-500/20 transition-colors">
                    <Info className="w-4 h-4 text-emerald-400/80" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="bg-emerald-950 border border-emerald-500/50 text-emerald-50 max-w-xs text-sm font-normal z-50 p-3">
                  <p>1 kg de óleo equivale a aproximadamente 1 litro.</p>
                  <p className="mt-1">O sistema converte o volume total e divide por 50L (capacidade do recipiente padrão), arredondando para cima para sugerir os recipientes coletados.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="recipientes_coletados" className="text-emerald-100 flex items-center gap-2">
                  Recipientes Coletados (Cheios)
                </Label>
                <Input
                  id="recipientes_coletados"
                  type="number"
                  min="0"
                  step="1"
                  value={data.recipientes_coletados || ''}
                  onChange={(e) => onUpdate({ recipientes_coletados: e.target.value === '' ? 0 : parseInt(e.target.value) })}
                  placeholder="Ex: 4"
                  className="bg-emerald-950/50 border border-emerald-500/50 text-white placeholder:text-white/40 h-12 text-lg rounded-xl focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="recipientes_entregues" className="text-emerald-100 flex items-center gap-2">
                  Recipientes Entregues (Vazios) *
                </Label>
                <Input
                  id="recipientes_entregues"
                  type="number"
                  min="0"
                  step="1"
                  value={data.recipientes_entregues !== undefined ? data.recipientes_entregues : ''}
                  onChange={(e) => onUpdate({ recipientes_entregues: e.target.value === '' ? '' : parseInt(e.target.value) })}
                  placeholder="Ex: 2"
                  className="bg-emerald-950/50 border border-emerald-500/50 text-white placeholder:text-white/40 h-12 text-lg rounded-xl focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400"
                  required
                />
              </div>
            </div>
            <p className="text-xs text-emerald-300/70 mt-3 flex items-center gap-1">
              <Info className="w-3 h-3" />
              Preencha os campos para o controle de recipientes nesta coleta.
            </p>
          </div>

        {data.quantidade_coletada && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-emerald-500/20 border border-emerald-400/30 rounded-lg p-4"
          >
            <div className="flex items-center gap-2 text-emerald-300 mb-2">
              <RefreshCw className="w-4 h-4" />
              <span className="font-medium">Prévia do Cálculo</span>
            </div>
            <div className="text-white">
              <p>Qtd. coletada: <span className="font-bold">{parseCurrency(data.quantidade_coletada).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg</span></p>
              <p>Rejeito: <span className="font-bold">{volumes.volume_rejeitado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg ({percentualRejeito}%)</span></p>
              <p>Saldo líquido: <span className="font-bold">{volumes.volume_liquido.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg</span></p>
              {isCompra ? (
                <>
                  <p>Valor por kg: <span className="font-bold">{formatCurrency(parseCurrency(data.valor_compra))}</span></p>
                  <p className="text-emerald-300 font-bold text-lg">Total a Pagar: {formatCurrency(calcularResultado())}</p>
                </>
              ) : isDoacao ? (
                <p className="text-emerald-300 font-bold text-lg">Não há quantidade a entregar para Doação.</p>
              ) : (
                <>
                  <p>Fator de conversão: <span className="font-bold">{data.fator}</span></p>
                  <p className="text-emerald-300 font-bold text-lg">Qtd. a entregar (óleo novo): {calcularResultado()} unidades</p>
                  <p className="text-xs text-emerald-200 mt-1">* Valor Arredondado.</p>
                </>
              )}
            </div>
          </motion.div>
        )}

        <div className="flex justify-between items-center pt-6">
          <Button type="button" onClick={onBack} variant="outline" className="rounded-xl">
            <ArrowLeft className="mr-2 h-4 w-4" /> Anterior
          </Button>
          <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl">
            Próximo →
          </Button>
        </div>
      </form>
    </motion.div>
  );
}