import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { ToastAction } from '@/components/ui/toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import ContratoFields from '@/components/contratos/ContratoFields';
import { ArrowLeft, Save, Loader2, CheckCircle, History } from 'lucide-react';
import { logAction } from '@/lib/logger';
import { formatToISODate, formatCurrencyInput, parseCurrency, getZonedNow } from '@/lib/utils';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { format } from 'date-fns';
import ContratoPDF from '@/components/contratos/ContratoPDF';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AlertTriangle } from 'lucide-react';
import AdminConfirmationDialog from '@/components/financeiro/AdminConfirmationDialog';
import ContratoHistoryDialog from '@/components/contratos/ContratoHistoryDialog';

const isContractCurrentlyActive = (contract, timezone) => (
    contract?.status === 'Ativo'
    && Boolean(contract.data_fim)
    && contract.data_fim >= format(getZonedNow(timezone), 'yyyy-MM-dd')
);

const ContratoForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const isEditing = !!id;
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const [originalContrato, setOriginalContrato] = useState(null);
    const [empresa, setEmpresa] = useState(null);
    const [progress, setProgress] = useState(0);
    const [pdfData, setPdfData] = useState(null);
    const [cadastroBloqueado, setCadastroBloqueado] = useState(false);
    const [isBlockedModalOpen, setIsBlockedModalOpen] = useState(false);
    const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [pendingSaveData, setPendingSaveData] = useState(null);
    const [confirmationDescription, setConfirmationDescription] = useState('');
    const pdfContainerRef = useRef(null);
    
    const [formData, setFormData] = useState({
        cliente_id: null,
        numero_contrato: '',
        data_inicio: new Date(),
        data_fim: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
        status: 'Aguardando Assinatura',
        tipo_coleta: 'Troca',
        valor_coleta: '0,00', // Alterado de null para '0,00' (string)
        fator_troca: '6',
        produto_troca_id: null,
        frequencia_coleta: 'Semanal',
        usa_recipiente: false,
        qtd_recipiente: '',
        assinatura_url: null,
        motivo_status: '',
        pessoa: null,
    });

    const fetchContrato = useCallback(async (contratoId, timezone) => {
        setLoading(true);
        const { data, error } = await supabase
            .from('contratos')
            .select('*, pessoa:clientes(*)')
            .eq('id', contratoId)
            .single();

        if (error) {
            toast({ title: 'Erro ao carregar contrato', variant: 'destructive' });
            navigate('/test/cadastro/contratos');
        } else {
            const userRole = localStorage.getItem('userRole') || 'coletor';
            if (userRole === 'coletor' && ['Ativo', 'Vencido'].includes(data.status)) {
                toast({ title: 'Acesso negado', description: 'Perfil coletar não pode editar contratos que estejam ativos.', variant: 'destructive' });
                navigate('/test/cadastro/contratos');
                return;
            }

            const parseDateWithTimezone = (dateString) => {
                if (!dateString) return null;
                return new Date(`${dateString}T00:00:00`);
            };
            const today = format(getZonedNow(timezone), 'yyyy-MM-dd');
            const isExpired = data.status === 'Ativo' && data.data_fim < today;

            const formDataFromDB = {
                ...data,
                data_inicio: parseDateWithTimezone(data.data_inicio),
                data_fim: parseDateWithTimezone(data.data_fim),
                pessoa: data.pessoa,
                valor_coleta: formatCurrencyInput(data.valor_coleta ?? 0),
                status: isExpired || data.status === 'Vencido' ? 'Vencido' : data.status,
            };
            setFormData(formDataFromDB);
            setOriginalContrato(data);
        }
        setLoading(false);
    }, [navigate, toast]);

    useEffect(() => {
        const fetchInitialData = async () => {
            const { data: empresaData, error: empresaError } = await supabase.from('empresa').select('*').single();
            if (empresaError) {
                toast({ title: 'Erro ao buscar dados da empresa', variant: 'destructive' });
            } else {
                setEmpresa(empresaData);
            }

            if (isEditing) {
                await fetchContrato(id, empresaData?.timezone || 'America/Sao_Paulo');
            } else {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, [isEditing, id, fetchContrato, toast]);

    useEffect(() => {
        const verificarContratoAtivo = async () => {
            if (!formData.cliente_id) {
                setCadastroBloqueado(false);
                return;
            }

            // Não checa até os dados do form terminarem o loading na edição
            if (isEditing && loading) return; 

            const { data, error } = await supabase
                .from('contratos')
                .select('*')
                .eq('cliente_id', formData.cliente_id);

            if (!error && data) {
                const contratosVigentes = data.filter(c => {
                    if (isEditing && c.id === id) return false;
                    
                    const isStatusVigente = ['Ativo', 'Aguardando Assinatura'].includes(c.status);
                    // Consideramos vencido quando o timestamp chega a 00:00 da data limite em diante.
                    const isVencido = new Date(c.data_fim) < new Date(new Date().setHours(0,0,0,0)); 
                    
                    return isStatusVigente && !isVencido;
                });

                if (contratosVigentes.length > 0) {
                    setCadastroBloqueado(true);
                    setIsBlockedModalOpen(true);
                } else {
                    setCadastroBloqueado(false);
                }
            }
        };

        verificarContratoAtivo();
    }, [formData.cliente_id, isEditing, id, loading]);

    const validateForm = () => {
        const newErrors = {};
        if (!formData.cliente_id) newErrors.cliente_id = 'Cliente é obrigatório.';
        if (!formData.status) newErrors.status = 'Status é obrigatório.';
        if (formData.status === 'Ativo' && (!isEditing || !isContractCurrentlyActive(originalContrato, empresa?.timezone))) {
            newErrors.status = 'O status Ativo só é definido após a assinatura do contrato.';
        }
        if (!formData.data_inicio) newErrors.data_inicio = 'Data de início é obrigatória.';
        if (!formData.data_fim) newErrors.data_fim = 'Data de fim é obrigatória.';
        if (formData.data_fim && formData.data_inicio && formData.data_fim < formData.data_inicio) {
            newErrors.data_fim = 'Data de fim não pode ser anterior à data de início.';
        }
        if (!formData.tipo_coleta) newErrors.tipo_coleta = 'Tipo de coleta é obrigatório.';
        if (formData.tipo_coleta === 'Troca' && !formData.produto_troca_id) {
            newErrors.produto_troca_id = 'Produto para troca é obrigatório.';
        }
        if (['Inativo', 'Cancelado'].includes(formData.status) && !formData.motivo_status?.trim()) {
            newErrors.motivo_status = 'A justificativa é obrigatória para esse status.';
        }
        
        // Nova validação para valor_coleta
        if (formData.tipo_coleta === 'Compra') {
            const valorNumerico = parseCurrency(formData.valor_coleta); // Usar parseCurrency
            if (isNaN(valorNumerico) || valorNumerico <= 0) {
                newErrors.valor_coleta = 'Valor da compra deve ser maior que zero.';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = () => {
        if (!validateForm()) {
            toast({ title: "Verifique os campos", description: "Alguns campos obrigatórios não foram preenchidos.", variant: "destructive" });
            return;
        }
        
        if (cadastroBloqueado) {
            setIsBlockedModalOpen(true);
            return;
        }

        const dataToSave = {
            ...formData,
            user_id: isEditing ? originalContrato.user_id : user.id,
            data_inicio: formatToISODate(formData.data_inicio),
            data_fim: formatToISODate(formData.data_fim),
            valor_coleta: formData.tipo_coleta === 'Compra' ? (parseCurrency(formData.valor_coleta) || null) : null,
            fator_troca: formData.tipo_coleta === 'Troca' ? (formData.fator_troca || null) : null,
            produto_troca_id: formData.tipo_coleta === 'Troca' ? formData.produto_troca_id : null,
            qtd_recipiente: formData.usa_recipiente ? (parseInt(formData.qtd_recipiente, 10) || null) : null,
            updated_at: new Date().toISOString(),
        };
        delete dataToSave.pessoa;

        const comparisonFields = [
            'cliente_id',
            'numero_contrato',
            'data_inicio',
            'data_fim',
            'tipo_coleta',
            'valor_coleta',
            'fator_troca',
            'produto_troca_id',
            'frequencia_coleta',
            'usa_recipiente',
            'qtd_recipiente',
        ];
        const normalizeValue = (field, value) => {
            if (value === '' || value === undefined || value === null) return null;
            if (['valor_coleta', 'fator_troca', 'qtd_recipiente'].includes(field)) return Number(value);
            return value;
        };
        const hasBusinessChanges = isEditing && comparisonFields.some(field =>
            normalizeValue(field, dataToSave[field]) !== normalizeValue(field, originalContrato[field])
        );
        const originalWasActive = isContractCurrentlyActive(originalContrato, empresa?.timezone);
        const requestedStatus = formData.status === 'Vencido'
            ? (originalContrato?.status === 'Ativo' && !originalWasActive ? 'Vencido' : originalContrato?.status || 'Vencido')
            : formData.status;
        const statusRequiresConfirmation = ['Inativo', 'Cancelado'].includes(requestedStatus)
            && requestedStatus !== originalContrato?.status;
        const activeTermsRequireResign = isEditing
            && originalWasActive
            && hasBusinessChanges
            && !['Inativo', 'Cancelado'].includes(requestedStatus);

        if (
            isEditing
            && originalWasActive
            && requestedStatus === 'Aguardando Assinatura'
            && !hasBusinessChanges
        ) {
            toast({
                title: 'Alteração não permitida',
                description: 'Um contrato ativo só retorna para assinatura quando os dados contratuais forem alterados.',
                variant: 'destructive',
            });
            return;
        }

        if (
            isEditing
            && originalContrato?.status !== 'Aguardando Assinatura'
            && requestedStatus === 'Aguardando Assinatura'
            && !activeTermsRequireResign
        ) {
            toast({
                title: 'Alteração não permitida',
                description: 'O contrato só pode voltar para assinatura após alterar os dados de um contrato ainda vigente.',
                variant: 'destructive',
            });
            return;
        }

        if (
            requestedStatus === 'Ativo'
            && (!isEditing || !originalWasActive)
        ) {
            toast({
                title: 'Ativação pelo fluxo de assinatura',
                description: 'O status Ativo só pode ser definido após a assinatura do contrato.',
                variant: 'destructive',
            });
            return;
        }

        dataToSave.status = activeTermsRequireResign ? 'Aguardando Assinatura' : requestedStatus;
        dataToSave.motivo_status = ['Inativo', 'Cancelado'].includes(dataToSave.status)
            ? formData.motivo_status.trim()
            : null;
        dataToSave.ultima_aprovacao_por = null;
        if (activeTermsRequireResign) {
            dataToSave.assinatura_url = null;
        }

        if (statusRequiresConfirmation || activeTermsRequireResign) {
            setPendingSaveData(dataToSave);
            setConfirmationDescription(statusRequiresConfirmation
                ? 'Para alterar o status para Inativo ou Cancelado, confirme com um segundo administrador. A justificativa será salva no histórico do contrato.'
                : 'Este contrato está ativo. As alterações contratuais retornarão o documento para assinatura e exigem confirmação de um segundo administrador.');
            setIsConfirmationOpen(true);
            return;
        }

        persistContract(dataToSave);
    };

    const persistContract = async (dataToSave, secondAdmin = null) => {
        setIsSaving(true);
        setProgress(10);

        try {
            const payload = {
                ...dataToSave,
                ultima_aprovacao_por: secondAdmin?.id || null,
            };
            const { data: savedContract, error: saveError } = await supabase
                .from('contratos')
                .upsert(payload, { onConflict: 'id' })
                .select('*, pessoa:clientes(*), produto_troca:produtos!contratos_produto_troca_id_fkey(id, nome, unidade)')
                .single();
    
            if (saveError) throw saveError;
            setProgress(30);

            setPdfData(savedContract);
            await new Promise(resolve => setTimeout(resolve, 200));

            const input = pdfContainerRef.current.firstChild;
            if (!input) throw new Error('Falha ao renderizar o componente do PDF.');
            
            const canvas = await html2canvas(input, { scale: 2, useCORS: true });
            setProgress(60);

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const imgProps = pdf.getImageProperties(imgData);
            const ratio = Math.min(pdfWidth / imgProps.width, pdfHeight / imgProps.height);
            const width = imgProps.width * ratio;
            const height = imgProps.height * ratio;
            pdf.addImage(imgData, 'PNG', 0, 0, width, height);
            
            const pdfBlob = pdf.output('blob');
            setProgress(75);

            const dateStr = format(new Date(), 'yyyy-MM-dd');
            const fileName = `contratos/Contrato_${savedContract.numero_contrato}_${dateStr}_${Date.now()}.pdf`;

            const { error: uploadError } = await supabase.storage.from('contratos').upload(fileName, pdfBlob, { upsert: true });
            if (uploadError) throw uploadError;
            setProgress(90);

            const { data: urlData } = supabase.storage.from('contratos').getPublicUrl(fileName);
            
            const { error: dbError } = await supabase.from('contratos').update({ pdf_url: urlData.publicUrl }).eq('id', savedContract.id);
            if (dbError) throw dbError;
            setProgress(100);

            await logAction(isEditing ? 'update_contrato' : 'create_contrato', {
                contrato_id: savedContract.id,
                numero_contrato: savedContract.numero_contrato,
                status: savedContract.status,
                motivo_status: savedContract.motivo_status,
                confirmado_por: secondAdmin?.id || null,
            });
            
            const canOpenDocument = ['Aguardando Assinatura', 'Ativo'].includes(savedContract.status);
            toast({
                title: 'Sucesso!',
                description: `Contrato ${isEditing ? 'atualizado' : 'salvo'} com sucesso.`,
                variant: 'success',
                duration: 10000,
                action: canOpenDocument ? (
                    <ToastAction altText="Abrir Contrato" onClick={() => {
                        if (savedContract.status === 'Aguardando Assinatura') {
                            navigate(`/assinatura/${savedContract.id}`);
                        } else if (savedContract.status === 'Ativo') {
                            navigate(`/contrato-assinado/${savedContract.id}`);
                        } else {
                            toast({ title: 'Ação não disponível', description: `Não é possível abrir o contrato com status "${savedContract.status}".`, variant: 'destructive' });
                        }
                    }}>
                        Abrir Contrato
                    </ToastAction>
                ) : undefined,
            });

            setTimeout(() => {
                navigate('/test/cadastro/contratos');
            }, 800);

        } catch (error) {
            console.error("Erro ao salvar contrato:", error);
            toast({ title: 'Erro ao salvar contrato', description: error.message, variant: 'destructive' });
            setIsSaving(false);
            setProgress(0);
        }
    };

    const handleConfirmedSave = async (secondAdmin) => {
        if (!pendingSaveData) return;
        const dataToSave = pendingSaveData;
        setPendingSaveData(null);
        setIsConfirmationOpen(false);
        await persistContract(dataToSave, secondAdmin);
    };

    if (loading) {
        return (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          </div>
        );
    }
    
    return (
        <>
            <Helmet>
                <title>{isEditing ? 'Editar Contrato' : 'Novo Contrato'} - RJR Óleo</title>
            </Helmet>

            <AdminConfirmationDialog
                isOpen={isConfirmationOpen}
                onClose={() => {
                    setIsConfirmationOpen(false);
                    setPendingSaveData(null);
                }}
                onConfirm={handleConfirmedSave}
                currentUserId={user?.id}
                documentInfo={`Contrato Nº ${formData.numero_contrato}`}
                confirmationDescription={confirmationDescription}
                confirmationButtonLabel="Confirmar Alteração"
            />
            <ContratoHistoryDialog
                isOpen={isHistoryOpen}
                onClose={setIsHistoryOpen}
                clienteId={formData.cliente_id}
            />

            <AlertDialog open={isBlockedModalOpen} onOpenChange={setIsBlockedModalOpen}>
                <AlertDialogContent className="bg-gray-900 border-white/10 text-white">
                    <AlertDialogHeader>
                    <AlertDialogTitle className="text-yellow-400 flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5" /> Cadastro Interrompido
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-emerald-100/70 text-base">
                        Este cliente já possui um contrato <strong>Ativo</strong> ou <strong>Aguardando Assinatura</strong>.
                        <br /><br />
                        Você só pode cadastrar um novo contrato se não houver um contrato vigente ou se o atual já estiver vencido.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogAction 
                        onClick={() => { 
                            setIsBlockedModalOpen(false); 
                            // Limpa o cliente para evitar que fique travado e force a mensagem novamente
                            if (!isEditing) setFormData(prev => ({ ...prev, cliente_id: null, pessoa: null })); 
                        }} 
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        Entendido
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <div className="relative max-w-4xl mx-auto">
                {isSaving && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col justify-center items-center z-20 rounded-xl p-8 outline-none">
                        {progress < 100 ? (
                            <>
                                <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
                                <p className="text-white mt-4 text-lg">Salvando e gerando PDF...</p>
                                <p className="text-emerald-300 text-sm mb-4">Por favor, aguarde.</p>
                            </>
                        ) : (
                            <>
                                <CheckCircle className="w-10 h-10 text-emerald-400" />
                                <p className="text-white mt-4 text-lg">Concluído!</p>
                            </>
                        )}
                        <Progress value={progress} className="w-3/4 mt-4" />
                    </div>
                )}
                <Card className="bg-white/5 border-white/10 backdrop-blur-sm rounded-xl">
                    <CardHeader>
                        <CardTitle className="text-2xl text-white flex items-center justify-between">
                          {isEditing ? `Contrato: ${formData.numero_contrato}` : 'Novo Contrato'}
                        </CardTitle>
                        <CardDescription className="text-emerald-200/80">
                            Preencha os dados abaixo para {isEditing ? 'editar o' : 'criar um novo'} contrato.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ContratoFields 
                            formData={formData} 
                            setFormData={setFormData}
                            loading={loading}
                            errors={errors}
                            empresaTimezone={empresa?.timezone || 'America/Sao_Paulo'}
                            allowActiveStatus={isEditing && isContractCurrentlyActive(originalContrato, empresa?.timezone)}
                        />
                    </CardContent>
                    <CardFooter className="flex justify-between">
                        <Button variant="outline" onClick={() => navigate('/test/cadastro/contratos')} disabled={isSaving}>
                            <ArrowLeft className="mr-2 h-4 w-4" /> Voltar
                        </Button>
                        <div className="flex flex-wrap justify-end gap-2">
                            {isEditing && (
                                <Button
                                    variant="outline"
                                    onClick={() => setIsHistoryOpen(true)}
                                    disabled={isSaving}
                                >
                                    <History className="mr-2 h-4 w-4" /> Histórico de versões
                                </Button>
                            )}
                            <Button onClick={handleSave} disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                {isSaving ? 'Salvando...' : (isEditing ? 'Salvar Alterações' : 'Salvar')}
                            </Button>
                        </div>
                    </CardFooter>
                </Card>
            </div>
            <div ref={pdfContainerRef} style={{ position: 'absolute', left: '-9999px', top: 0, zIndex: -1 }}>
                {pdfData && empresa && <ContratoPDF contrato={pdfData} empresa={empresa} />}
            </div>
        </>
    );
};

export default ContratoForm;