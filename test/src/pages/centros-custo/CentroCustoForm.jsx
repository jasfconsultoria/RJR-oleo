import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Save, PlusCircle, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { logAction } from '@/lib/logger';

const CentroCustoForm = ({ onSaveSuccess, isModal = false }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const isEditing = Boolean(id) && !isModal; // If it's a modal, it's always for new creation

  const [nome, setNome] = useState('');
  const [parentId, setParentId] = useState(null);
  const [centrosCusto, setCentrosCusto] = useState([]);
  const [hasChildren, setHasChildren] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState('');

  const fetchCentrosCusto = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('centro_custos')
      .select('id, codigo, codigo_nivel, nome, nome_local, parent_id')
      .order('codigo_nivel', { ascending: true });

    if (error) {
      toast({ title: 'Erro ao buscar centros de custo', description: error.message, variant: 'destructive' });
      setCentrosCusto([]);
      if (isEditing && !isModal) navigate('/test/centros-custo');
    } else {
      const centers = data || [];
      setCentrosCusto(centers);

      if (isEditing) {
        const currentCenter = centers.find((center) => center.id === id);
        if (!currentCenter) {
          toast({ title: 'Centro de custo não encontrado', variant: 'destructive' });
          if (!isModal) navigate('/test/centros-custo');
        } else {
          setNome(currentCenter.nome_local || currentCenter.nome);
          setParentId(currentCenter.parent_id || null);
          setHasChildren(centers.some((center) => center.parent_id === id));
        }
      }
    }
    setLoading(false);
  }, [id, isEditing, navigate, toast, isModal]);

  useEffect(() => {
    fetchCentrosCusto();
  }, [fetchCentrosCusto]);

  const validateName = useCallback(async (name, selectedParentId = parentId) => {
    if (!name.trim()) {
      setNameError('O nome do grupo ou item é obrigatório.');
      return false;
    }

    const parent = centrosCusto.find((center) => center.id === selectedParentId);
    if (selectedParentId && !parent) {
      setNameError('Selecione um grupo válido.');
      return false;
    }

    const localName = name.trim();
    const fullName = parent ? `${parent.nome_local || parent.nome} - ${localName}` : localName;
    let query = supabase
      .from('centro_custos')
      .select('id', { count: 'exact' })
      .eq('nome', fullName);

    if (id) {
      query = query.not('id', 'eq', id);
    }

    const { count, error } = await query;

    if (error) {
      console.error("Erro ao verificar unicidade do nome:", error);
      setNameError('Erro ao verificar nome. Tente novamente.');
      return false;
    }
    if (count > 0) {
      setNameError('Já existe um centro de custo com este nome completo.');
      return false;
    }
    setNameError('');
    return true;
  }, [centrosCusto, id, parentId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const nameIsValid = await validateName(nome);
    if (!nameIsValid) {
      setSaving(false);
      return;
    }

    const parent = centrosCusto.find((center) => center.id === parentId);
    const localName = nome.trim();
    const fullName = parent ? `${parent.nome_local || parent.nome} - ${localName}` : localName;
    const dataToSave = {
      nome: fullName,
      nome_local: localName,
      parent_id: parentId || null,
      user_id: user.id,
    };

    let result;
    if (isEditing) {
      result = await supabase.from('centro_custos').update(dataToSave).eq('id', id).select().single();
    } else {
      result = await supabase.from('centro_custos').insert(dataToSave).select().single();
    }

    const { data, error } = result;

    if (error) {
      let title = `Erro ao ${isEditing ? 'atualizar' : 'cadastrar'} centro de custo`;
      let description = error.message;
      if (error.code === '23505') { // Unique constraint violation
        title = 'Nome já existe';
        description = `O centro de custo "${nome}" já está cadastrado.`;
        setNameError(description);
      }
      toast({ title, description, variant: 'destructive' });
      await logAction(isEditing ? 'update_cost_center_failed' : 'create_cost_center_failed', { error: error.message, cost_center_name: nome });
    } else {
      toast({ title: `Centro de custo ${isEditing ? 'atualizado' : 'cadastrado'} com sucesso!`, description: `${nome} foi salvo.` });
      await logAction(isEditing ? 'update_cost_center_success' : 'create_cost_center_success', { cost_center_id: data.id, cost_center_name: data.nome });
      if (onSaveSuccess) {
        onSaveSuccess(data);
      } else {
        navigate('/test/centros-custo');
      }
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={isModal ? "" : "max-w-2xl mx-auto p-4"}
    >
      <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white rounded-xl shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl md:text-3xl font-bold flex items-center gap-3 text-emerald-300">
            <PlusCircle className="w-8 h-8" />
            {isEditing ? 'Editar Centro de Custo' : 'Novo Centro de Custo'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="parent_id" className="text-lg">Grupo Principal</Label>
              <Select
                value={parentId || 'none'}
                onValueChange={(value) => {
                  const nextParentId = value === 'none' ? null : value;
                  if (isEditing && !parentId && nextParentId) {
                    const separatorIndex = nome.indexOf(' - ');
                    if (separatorIndex >= 0) {
                      setNome(nome.slice(separatorIndex + 3).trim());
                    }
                  }
                  setParentId(nextParentId);
                  setNameError('');
                }}
                disabled={saving || hasChildren}
              >
                <SelectTrigger id="parent_id" className="bg-white/5 border-white/20 rounded-xl">
                  <SelectValue placeholder="Criar como grupo principal" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 text-white border-gray-700 rounded-xl">
                  <SelectItem value="none">Sem grupo (grupo principal)</SelectItem>
                  {centrosCusto
                    .filter((center) => !center.parent_id && center.id !== id)
                    .map((center) => (
                      <SelectItem key={center.id} value={center.id}>
                        {center.codigo_nivel ? `${String(center.codigo_nivel).padStart(2, '0')} - ` : ''}{center.nome_local || center.nome}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              {hasChildren && (
                <p className="text-emerald-200/80 text-xs mt-1">
                  Este grupo já possui itens e não pode ser movido para outro grupo.
                </p>
              )}
              {!hasChildren && (
                <p className="text-emerald-200/80 text-xs mt-1">
                  Sem grupo, o cadastro será um grupo principal; ao selecionar um grupo, será um item.
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="nome" className="text-lg">
                {parentId ? 'Nome do Item' : 'Nome do Grupo'} <span className="text-red-500">*</span>
              </Label>
              <Input
                id="nome"
                name="nome"
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  setNameError(''); // Clear error on change
                }}
                onBlur={(e) => validateName(e.target.value, parentId)}
                placeholder={parentId ? 'Ex: ACESSÓRIOS CELULAR, ÁGUA' : 'Ex: ADMINISTRATIVO, DESPESAS AVULSAS'}
                required
                className="bg-white/5 border-white/20 rounded-xl"
              />
              {nameError && <p className="text-yellow-400 text-xs mt-1">{nameError}</p>}
            </div>
            <div className="flex justify-between items-center pt-6">
              {!isModal && (
                <Button type="button" onClick={() => navigate('/test/centros-custo')} variant="outline" className="rounded-xl">
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  Voltar
                </Button>
              )}
              <Button type="submit" disabled={saving || nameError} className="bg-emerald-600 hover:bg-emerald-700 rounded-xl">
                {saving ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
                {saving ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default CentroCustoForm;