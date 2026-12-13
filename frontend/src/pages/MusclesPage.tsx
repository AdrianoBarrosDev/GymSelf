import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit2, Eye, EyeOff, Plus } from 'lucide-react';
import { apiFetch } from '../services/api';
import { AnatomicalMap } from '../components/AnatomicalMap';
import {
  Alert,
  Button,
  Card,
  FormGroup,
  Grid,
  Input,
  Label,
  Modal,
  PageHeaderWrap,
  PageSubtitle,
  PageTitle,
  ProgressBar,
  RankBadge,
  Select,
  Textarea,
} from '../components/ui';

interface MuscleGroup {
  id: number;
  name: string;
  description: string;
}

interface Muscle {
  id: number;
  muscle_group_id: number;
  group_name: string;
  slug: string;
  name: string;
  anatomical_region: string;
  description: string;
  is_active: boolean;
  total_xp: number;
  current_level: number;
  current_rank: string;
  progress_percentage: number;
  workouts_count: number;
}

export const MusclesPage: React.FC = () => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<MuscleGroup[]>([]);
  const [muscles, setMuscles] = useState<Muscle[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('map');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMuscle, setEditingMuscle] = useState<Muscle | null>(null);
  const [formName, setFormName] = useState('');
  const [formGroupId, setFormGroupId] = useState<number>(0);
  const [formRegion, setFormRegion] = useState('front');
  const [formDesc, setFormDesc] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [gRes, mRes] = await Promise.all([
        apiFetch<{ groups: MuscleGroup[] }>('/muscles/groups'),
        apiFetch<{ muscles: Muscle[] }>(`/muscles?includeInactive=${includeInactive}`),
      ]);
      setGroups(gRes.groups);
      setMuscles(mRes.muscles);
      if (gRes.groups.length > 0 && formGroupId === 0) {
        setFormGroupId(gRes.groups[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar músculos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [includeInactive]);

  const openCreate = () => {
    setEditingMuscle(null);
    setFormName('');
    setFormGroupId(groups[0]?.id ?? 0);
    setFormRegion('front');
    setFormDesc('');
    setModalOpen(true);
  };

  const openEdit = (m: Muscle, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingMuscle(m);
    setFormName(m.name);
    setFormGroupId(m.muscle_group_id);
    setFormRegion(m.anatomical_region);
    setFormDesc(m.description);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMuscle) {
        await apiFetch(`/muscles/${editingMuscle.id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: formName,
            muscle_group_id: Number(formGroupId),
            anatomical_region: formRegion,
            description: formDesc,
          }),
        });
      } else {
        await apiFetch('/muscles', {
          method: 'POST',
          body: JSON.stringify({
            name: formName,
            muscle_group_id: Number(formGroupId),
            anatomical_region: formRegion,
            description: formDesc,
          }),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar músculo.');
    }
  };

  const toggleStatus = async (m: Muscle, e: React.MouseEvent) => {
    e.stopPropagation();
    await apiFetch(`/muscles/${m.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !m.is_active }),
    });
    await loadData();
  };

  const activeMuscles = muscles.filter((m) => m.is_active);

  return (
    <div>
      <PageHeaderWrap>
        <div>
          <PageTitle>Meus Músculos</PageTitle>
          <PageSubtitle>
            Acompanhe o nível, rank e evolução individual de cada grupo muscular.
          </PageSubtitle>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Button
            $variant={viewMode === 'map' ? 'primary' : 'secondary'}
            onClick={() => setViewMode('map')}
          >
            Mapa Anatômico
          </Button>
          <Button
            $variant={viewMode === 'list' ? 'primary' : 'secondary'}
            onClick={() => setViewMode('list')}
          >
            Lista por Grupo
          </Button>
          <Button onClick={openCreate}>
            <Plus size={16} /> Novo Músculo
          </Button>
        </div>
      </PageHeaderWrap>

      {error && <Alert $type="error">{error}</Alert>}

      {loading ? (
        <p style={{ color: '#94a3b8' }}>Carregando biblioteca muscular...</p>
      ) : viewMode === 'map' ? (
        <Card>
          <AnatomicalMap muscles={activeMuscles} />
        </Card>
      ) : (
        <>
          <div style={{ marginBottom: 16 }}>
            <Button
              $variant="ghost"
              $size="sm"
              onClick={() => setIncludeInactive((v) => !v)}
            >
              {includeInactive ? 'Ocultar desativados' : 'Mostrar desativados'}
            </Button>
          </div>

          {groups.map((group) => {
            const groupMuscles = muscles.filter((m) => m.muscle_group_id === group.id);
            if (groupMuscles.length === 0) return null;

            return (
              <div key={group.id} style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: '1.08rem', fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 12 }}>
                  {group.name}
                </h2>
                <Grid $minWidth="270px">
                  {groupMuscles.map((m) => (
                    <Card
                      key={m.id}
                      $interactive
                      onClick={() => navigate(`/muscles/${m.id}`)}
                      style={{ opacity: m.is_active ? 1 : 0.55 }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 8,
                          marginBottom: 10,
                        }}
                      >
                        <div>
                          <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{m.name}</h3>
                          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                            {m.workouts_count} treinos realizados
                          </span>
                        </div>
                        <RankBadge rank={m.current_rank} level={m.current_level} />
                      </div>

                      <ProgressBar percent={m.progress_percentage} />

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 10,
                          fontSize: '0.8rem',
                          color: '#94a3b8',
                        }}
                      >
                        <span>{m.total_xp} XP ({m.progress_percentage}%)</span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <Button
                            $variant="ghost"
                            $size="sm"
                            onClick={(e) => openEdit(m, e)}
                            title="Editar"
                          >
                            <Edit2 size={14} />
                          </Button>
                          <Button
                            $variant="ghost"
                            $size="sm"
                            onClick={(e) => toggleStatus(m, e)}
                            title={m.is_active ? 'Desativar' : 'Reativar'}
                          >
                            {m.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </Grid>
              </div>
            );
          })}
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMuscle ? 'Editar Músculo' : 'Novo Músculo'}
      >
        <form onSubmit={handleSave}>
          <FormGroup>
            <Label>Nome do músculo</Label>
            <Input
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Ex: Peitoral superior"
              required
            />
          </FormGroup>
          <FormGroup>
            <Label>Grupo muscular</Label>
            <Select
              value={formGroupId}
              onChange={(e) => setFormGroupId(Number(e.target.value))}
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </Select>
          </FormGroup>
          <FormGroup>
            <Label>Região anatômica</Label>
            <Select
              value={formRegion}
              onChange={(e) => setFormRegion(e.target.value)}
            >
              <option value="front">Frontal</option>
              <option value="back">Posterior</option>
              <option value="both">Ambos</option>
            </Select>
          </FormGroup>
          <FormGroup>
            <Label>Descrição</Label>
            <Textarea
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Descrição anatômica ou observações..."
            />
          </FormGroup>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="button" $variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
