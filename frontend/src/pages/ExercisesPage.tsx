import React, { useEffect, useState } from 'react';
import { Edit2, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../services/api';
import {
  Alert,
  Badge,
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
  Select,
  Textarea,
} from '../components/ui';

interface MuscleOption {
  id: number;
  name: string;
  group_name: string;
}

interface ExerciseMuscle {
  muscle_id: number;
  muscle_name?: string;
  contribution_percentage: number;
  role: 'primary' | 'secondary';
}

interface Exercise {
  id: number;
  name: string;
  description: string;
  equipment: string;
  exercise_type: string;
  video_url: string;
  is_active: boolean;
  muscles: ExerciseMuscle[];
}

export const ExercisesPage: React.FC = () => {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [muscles, setMuscles] = useState<MuscleOption[]>([]);
  const [search, setSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [formName, setFormName] = useState('');
  const [formEquipment, setFormEquipment] = useState('');
  const [formType, setFormType] = useState('Composto');
  const [formDesc, setFormDesc] = useState('');
  const [formVideo, setFormVideo] = useState('');
  const [formMuscles, setFormMuscles] = useState<ExerciseMuscle[]>([]);
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [exRes, mRes] = await Promise.all([
        apiFetch<{ exercises: Exercise[] }>(`/exercises?includeInactive=${includeInactive}`),
        apiFetch<{ muscles: MuscleOption[] }>('/muscles'),
      ]);
      setExercises(exRes.exercises);
      setMuscles(mRes.muscles);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar exercícios.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [includeInactive]);

  const openCreate = () => {
    setEditing(null);
    setFormName('');
    setFormEquipment('');
    setFormType('Composto');
    setFormDesc('');
    setFormVideo('');
    setFormMuscles(
      muscles[0]
        ? [{ muscle_id: muscles[0].id, contribution_percentage: 100, role: 'primary' }]
        : []
    );
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (ex: Exercise) => {
    setEditing(ex);
    setFormName(ex.name);
    setFormEquipment(ex.equipment);
    setFormType(ex.exercise_type);
    setFormDesc(ex.description);
    setFormVideo(ex.video_url || '');
    setFormMuscles(
      ex.muscles.map((m) => ({
        muscle_id: m.muscle_id,
        contribution_percentage: m.contribution_percentage,
        role: m.role,
      }))
    );
    setFormError('');
    setModalOpen(true);
  };

  const totalPct = formMuscles.reduce((s, m) => s + Number(m.contribution_percentage || 0), 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (totalPct !== 100) {
      setFormError(`A soma dos percentuais deve ser 100% (atual: ${totalPct}%).`);
      return;
    }

    try {
      const payload = {
        name: formName,
        equipment: formEquipment,
        exercise_type: formType,
        description: formDesc,
        video_url: formVideo,
        muscles: formMuscles,
      };
      if (editing) {
        await apiFetch(`/exercises/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/exercises', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar exercício.');
    }
  };

  const toggleStatus = async (ex: Exercise) => {
    await apiFetch(`/exercises/${ex.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !ex.is_active }),
    });
    await loadData();
  };

  const filtered = exercises.filter(
    (ex) =>
      ex.name.toLowerCase().includes(search.toLowerCase()) ||
      ex.muscles.some((m) => m.muscle_name?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div>
      <PageHeaderWrap>
        <div>
          <PageTitle>Biblioteca de Exercícios</PageTitle>
          <PageSubtitle>
            Gerencie exercícios e configure a distribuição percentual de XP por músculo.
          </PageSubtitle>
        </div>
        <Button onClick={openCreate}>
          <Plus size={16} /> Novo Exercício
        </Button>
      </PageHeaderWrap>

      {error && <Alert $type="error">{error}</Alert>}

      <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        <Input
          placeholder="Buscar por exercício ou músculo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ maxWidth: 320 }}
        />
        <Button
          $variant="ghost"
          $size="sm"
          onClick={() => setIncludeInactive((v) => !v)}
        >
          {includeInactive ? 'Ocultar desativados' : 'Mostrar desativados'}
        </Button>
      </div>

      {loading ? (
        <p style={{ color: '#98a2b3' }}>Carregando exercícios...</p>
      ) : (
        <Grid $minWidth="300px">
          {filtered.map((ex) => (
            <Card key={ex.id} style={{ opacity: ex.is_active ? 1 : 0.55 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{ex.name}</h3>
                  <span style={{ fontSize: '0.8rem', color: '#98a2b3' }}>
                    {ex.exercise_type} {ex.equipment ? `• ${ex.equipment}` : ''}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <Button $variant="ghost" $size="sm" onClick={() => openEdit(ex)} title="Editar">
                    <Edit2 size={14} />
                  </Button>
                  <Button
                    $variant="ghost"
                    $size="sm"
                    onClick={() => toggleStatus(ex)}
                    title={ex.is_active ? 'Desativar' : 'Reativar'}
                  >
                    {ex.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                  </Button>
                </div>
              </div>

              {ex.description && (
                <p style={{ fontSize: '0.84rem', color: '#98a2b3', marginTop: 8 }}>
                  {ex.description}
                </p>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                {ex.muscles.map((m) => (
                  <Badge
                    key={m.muscle_id}
                    $color={m.role === 'primary' ? '#3b82f6' : '#94a3b8'}
                  >
                    {m.muscle_name} {m.contribution_percentage}%
                  </Badge>
                ))}
              </div>
            </Card>
          ))}
        </Grid>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Exercício' : 'Novo Exercício'}
      >
        {formError && <Alert $type="error">{formError}</Alert>}
        <form onSubmit={handleSave}>
          <FormGroup>
            <Label>Nome do exercício</Label>
            <Input
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Ex: Supino reto"
              required
            />
          </FormGroup>

          <Grid $cols={2}>
            <FormGroup>
              <Label>Tipo</Label>
              <Select value={formType} onChange={(e) => setFormType(e.target.value)}>
                <option value="Composto">Composto</option>
                <option value="Isolado">Isolado</option>
                <option value="Peso Corporal">Peso Corporal</option>
                <option value="Máquina">Máquina</option>
              </Select>
            </FormGroup>

            <FormGroup>
              <Label>Equipamento</Label>
              <Input
                value={formEquipment}
                onChange={(e) => setFormEquipment(e.target.value)}
                placeholder="Ex: Barra, Halteres..."
              />
            </FormGroup>
          </Grid>

          <FormGroup>
            <Label>Descrição</Label>
            <Textarea
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Detalhes de execução..."
            />
          </FormGroup>

          <FormGroup>
            <Label>URL de Vídeo / Imagem demonstrativa (opcional)</Label>
            <Input
              value={formVideo}
              onChange={(e) => setFormVideo(e.target.value)}
              placeholder="https://..."
            />
          </FormGroup>

          <div style={{ marginTop: 16, marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Label style={{ margin: 0 }}>
                Distribuição de XP ({totalPct}% / 100%)
              </Label>
              <Button
                type="button"
                $variant="secondary"
                $size="sm"
                onClick={() =>
                  muscles[0] &&
                  setFormMuscles([
                    ...formMuscles,
                    { muscle_id: muscles[0].id, contribution_percentage: 0, role: 'secondary' },
                  ])
                }
              >
                <Plus size={14} /> Adicionar músculo
              </Button>
            </div>

            {formMuscles.map((fm, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 100px 80px 36px',
                  gap: 8,
                  marginBottom: 8,
                  alignItems: 'center',
                }}
              >
                <Select
                  value={fm.muscle_id}
                  onChange={(e) => {
                    const copy = [...formMuscles];
                    copy[idx].muscle_id = Number(e.target.value);
                    setFormMuscles(copy);
                  }}
                >
                  {muscles.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.group_name})
                    </option>
                  ))}
                </Select>

                <Select
                  value={fm.role}
                  onChange={(e) => {
                    const copy = [...formMuscles];
                    copy[idx].role = e.target.value as 'primary' | 'secondary';
                    setFormMuscles(copy);
                  }}
                >
                  <option value="primary">Principal</option>
                  <option value="secondary">Secundário</option>
                </Select>

                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={fm.contribution_percentage}
                  onChange={(e) => {
                    const copy = [...formMuscles];
                    copy[idx].contribution_percentage = Number(e.target.value);
                    setFormMuscles(copy);
                  }}
                />

                <Button
                  type="button"
                  $variant="ghost"
                  $size="sm"
                  onClick={() => setFormMuscles(formMuscles.filter((_, i) => i !== idx))}
                  disabled={formMuscles.length <= 1}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
            <Button type="button" $variant="secondary" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={totalPct !== 100}>
              Salvar Exercício
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
