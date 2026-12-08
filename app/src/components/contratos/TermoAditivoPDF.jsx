import React from 'react';
import { format, isValid, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatCnpjCpf } from '@/lib/utils';
import { useLocationData } from '@/hooks/useLocationData';

const TermoAditivoPDF = React.forwardRef(({ contrato, empresa, showSignature = false }, ref) => {
  const cliente = contrato?.pessoa || contrato?.cliente;
  const { fetchMunicipiosByCodes } = useLocationData();
  const [resolvedMunicipios, setResolvedMunicipios] = React.useState({});

  React.useEffect(() => {
    const codes = [cliente?.municipio, empresa?.municipio]
      .filter(value => value && !Number.isNaN(Number(value)))
      .map(Number);

    if (codes.length > 0) {
      fetchMunicipiosByCodes(codes).then(setResolvedMunicipios);
    }
  }, [cliente?.municipio, empresa?.municipio, fetchMunicipiosByCodes]);

  if (!contrato || !cliente) {
    return <div ref={ref}>Carregando dados do termo aditivo...</div>;
  }

  const formatarData = (value) => {
    if (!value) return 'data não especificada';
    const date = value instanceof Date ? value : parseISO(value);
    return isValid(date) ? format(date, 'dd/MM/yyyy', { locale: ptBR }) : 'data inválida';
  };

  const numeroAditivo = Number(contrato.numero_aditivo || 1);
  const ordinal = ['PRIMEIRO', 'SEGUNDO', 'TERCEIRO', 'QUARTO', 'QUINTO', 'SEXTO', 'SÉTIMO', 'OITAVO', 'NONO', 'DÉCIMO'][numeroAditivo - 1]
    || `${numeroAditivo}º`;
  const empresaNome = empresa?.nome_fantasia && empresa?.razao_social
    ? `${empresa.nome_fantasia} - ${empresa.razao_social}`
    : empresa?.nome_fantasia || empresa?.razao_social || 'RJR Óleo';
  const clienteNome = cliente.nome_fantasia && cliente.razao_social
    ? `${cliente.nome_fantasia} - ${cliente.razao_social}`
    : cliente.nome_fantasia || cliente.razao_social || 'Nome do cliente';
  const municipioCliente = resolvedMunicipios[cliente.municipio] || cliente.municipio || '';
  const municipioEmpresa = resolvedMunicipios[empresa?.municipio] || empresa?.municipio || 'Palmas';

  return (
    <div
      ref={ref}
      className="bg-white text-black text-xs a4-container"
      style={{ fontFamily: "'Times New Roman', Times, serif" }}
    >
      <div className="p-8 a4-content">
        <header className="flex justify-between items-start mb-8">
          <div className="w-2/5">
            {empresa?.logo_documento_url && (
              <img src={empresa.logo_documento_url} alt="Logo da empresa" className="h-[72px] object-contain" crossOrigin="anonymous" />
            )}
          </div>
          <div className="w-3/5 text-right leading-tight">
            <p className="font-bold">{empresaNome}</p>
            <p>CNPJ: {formatCnpjCpf(empresa?.cnpj)}</p>
            <p>{empresa?.endereco}</p>
            <p>{municipioEmpresa} - {empresa?.estado}</p>
          </div>
        </header>

        <h1 className="text-center font-bold text-base mb-2">TERMO ADITIVO DE RENOVAÇÃO CONTRATUAL</h1>
        <h2 className="text-center font-bold mb-6">
          {ordinal} TERMO ADITIVO AO CONTRATO Nº {contrato.contrato_referencia_numero || '—'}
        </h2>

        <p className="text-justify leading-relaxed mb-5">
          Pelo presente instrumento particular, de um lado a empresa <strong>{empresaNome}</strong>, CNPJ:
          {' '}<strong>{formatCnpjCpf(empresa?.cnpj)}</strong>, representada por <strong>{empresa?.nome_responsavel_assinatura || empresa?.razao_social || empresaNome}</strong>,
          doravante denominada <strong>CONTRATADA</strong> e de outro lado a empresa <strong>{clienteNome}</strong>,
          {' '}CNPJ: <strong>{formatCnpjCpf(cliente.cnpj_cpf)}</strong>, localizada à <strong>{cliente.endereco}
          {cliente.numero ? `, ${cliente.numero}` : ''}{cliente.bairro ? `, ${cliente.bairro}` : ''}, {municipioCliente} - {cliente.estado}</strong>,
          doravante denominada <strong>CONTRATANTE</strong>, resolvem celebrar o presente Termo Aditivo ao Contrato
          firmado em <strong>{formatarData(contrato.contrato_referencia_data)}</strong>, mediante as seguintes cláusulas:
        </p>

        <section className="mb-5">
          <h3 className="text-center font-bold mb-2">CLÁUSULA PRIMEIRA - DA RENOVAÇÃO</h3>
          <p className="text-justify leading-relaxed">
            Fica renovado o Contrato celebrado entre as partes em <strong>{formatarData(contrato.contrato_referencia_data)}</strong>,
            {' '}pelo período de <strong>12 (doze) meses</strong>, com início em <strong>{formatarData(contrato.data_inicio)}</strong>
            {' '}e término em <strong>{formatarData(contrato.data_fim)}</strong>.
          </p>
        </section>

        <section className="mb-5">
          <h3 className="text-center font-bold mb-2">CLÁUSULA SEGUNDA - DAS DEMAIS CONDIÇÕES</h3>
          <p className="text-justify leading-relaxed">
            Permanecem inalteradas e em pleno vigor todas as demais cláusulas e condições estabelecidas no contrato original,
            que não conflitarem com o presente Termo Aditivo.
          </p>
        </section>

        <section className="mb-5">
          <h3 className="text-center font-bold mb-2">CLÁUSULA TERCEIRA - DA RATIFICAÇÃO</h3>
          <p className="text-justify leading-relaxed">
            As partes ratificam integralmente todas as disposições constantes do contrato original, mantendo-se válidos todos os seus efeitos jurídicos.
          </p>
        </section>

        <p className="text-justify leading-relaxed mb-5">
          E, por estarem assim justas e contratadas, firmam o presente Termo Aditivo em duas vias de igual teor e forma.
        </p>
        <p className="text-center mb-12">
          {municipioEmpresa} - {empresa?.estado || 'TO'}, {format(new Date(), "d 'de' MMMM 'de' yyyy", { locale: ptBR })}.
        </p>

        <div className="flex justify-around mt-auto">
          <div className="w-2/5 text-center">
            {empresa?.assinatura_responsavel_url ? (
              <img src={empresa.assinatura_responsavel_url} alt="Assinatura da contratada" className="w-48 h-12 border-b border-black mx-auto object-contain" crossOrigin="anonymous" />
            ) : (
              <div className="w-48 h-12 border-b border-black mx-auto" />
            )}
            <p className="font-bold mt-2">{empresa?.nome_responsavel_assinatura || empresaNome}</p>
            <p>CONTRATADA</p>
          </div>
          <div className="w-2/5 text-center">
            {showSignature && contrato.assinatura_url ? (
              <img src={contrato.assinatura_url} alt="Assinatura da contratante" className="w-48 h-12 border-b border-black mx-auto object-contain" crossOrigin="anonymous" />
            ) : (
              <div className="w-48 h-12 border-b border-black mx-auto" />
            )}
            <p className="font-bold mt-2">{cliente.nome || clienteNome}</p>
            <p>CONTRATANTE</p>
          </div>
        </div>
      </div>
      <style jsx>{`
        .a4-container {
          width: 210mm;
          min-height: 297mm;
          margin: 0 auto;
          box-sizing: border-box;
          position: relative;
        }
        .a4-content {
          min-height: 297mm;
          display: flex;
          flex-direction: column;
        }
        @media print {
          .a4-container {
            width: 100%;
            min-height: 100%;
            margin: 0;
            padding: 0;
          }
        }
      `}</style>
    </div>
  );
});

TermoAditivoPDF.displayName = 'TermoAditivoPDF';

export default TermoAditivoPDF;
