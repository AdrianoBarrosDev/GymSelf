import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { apiFetch } from '../services/api';
import {
  Alert,
  Button,
  Card,
  FormGroup,
  Grid,
  Input,
  Label,
  PageHeaderWrap,
  PageSubtitle,
  PageTitle,
  Select,
  Textarea,
} from '../components/ui';

interface ExerciseOption {
  id: number;
  name: string;
  equipment: string;
}

interface WorkoutExerciseRow {
  exercise_id: number;
  planned_sets: number;
  planned_repetitions: number;
  rest_seconds: number;
}

export const WorkoutFormPage: React.FC = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [availableExercises, setAvailableExercises] = useState<ExerciseOption[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Hipertrofia');
  const [suggestedFrequency, setSuggestedFrequency] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<WorkoutExerciseRow[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const exRes = await apiFetch<{ exercises: ExerciseOption[] }>('/exercises');
      setAvailableExercises(exRes.exercises);

      if (isEdit && id) {
        const wRes = await apiFetch<{
          workout: {
            name: string;
            description: string;
            category: string;
            suggested_frequency: string;
            notes: string;
            exercises: WorkoutExerciseRow[];
          };
        }>(`/workouts/${id}`);
        const w = wRes.workout;
        setName(w.name);
        setDescription(w.description || '');
        setCategory(w.category || 'Hipertrofia');
        setSuggestedFrequency(w.suggested_frequency || '');
        setNotes(w.notes || '');
        setItems(
          w.exercises.map((e) => ({
            exercise_id: e.exercise_id,
            planned_sets: e.planned_sets,
            planned_repetitions: e.planned_repetitions,
            rest_seconds: e.rest_seconds,
          }))
        );
      }
    };
    load();
  }, [id, isEdit]);

  const addExercise = () => {
    if (availableExercises.length === 0) return;
    setItems([
      ...items,
      {
        exercise_id: availableExercises[0].id,
        planned_sets: 3,
        planned_repetitions: 10,
        rest_seconds: 60,
      },
    ]);
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setItems(copy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        category,
        suggested_frequency: suggestedFrequency,
        notes,
        exercises: items,
      };
      if (isEdit && id) {
        await apiFetch(`/workouts/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/workouts', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      navigate('/workouts');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar treino.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Button
        $variant="ghost"
        $size="sm"
        onClick={() => navigate('/workouts')}
        style={{ marginBottom: 12 }}
      >
        <ArrowLeft size={16} /> Voltar para Meus Treinos
      </Button>

      <PageHeaderWrap>
        <div>
          <PageTitle>{isEdit ? 'Editar Treino' : 'Criar Treino'}</PageTitle>
          <PageSubtitle>
            Defina a ficha, a ordem dos exercícios, séries, repetições e descanso.
          </PageSubtitle>
        </div>
      </PageHeaderWrap>

      {error && <Alert $type="error">{error}</Alert>}

      <form onSubmit={handleSubmit}>
        <Card style={{ marginBottom: 20 }}>
          <Grid $cols={2}>
            <FormGroup>
              <Label>Nome do treino</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Treino A — Peito e Tríceps"
                required
              />
            </FormGroup>

            <FormGroup>
              <Label>Categoria</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Hipertrofia">Hipertrofia</option>
                <option value="Força">Força</option>
                <option value="Resistência">Resistência</option>
                <option value="Full Body">Full Body</option>
              </Select>
            </FormGroup>
          </Grid>

          <Grid $cols={2}>
            <FormGroup>
              <Label>Descrição</Label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Foco em empurrada superior..."
              />
            </FormGroup>

            <FormGroup>
              <Label>Frequência sugerida</Label>
              <Input
                value={suggestedFrequency}
                onChange={(e) => setSuggestedFrequency(e.target.value)}
                placeholder="Ex: 2x por semana"
              />
            </FormGroup>
          </Grid>

          <FormGroup>
            <Label>Observações</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Aquecimento, cadência, etc."
            />
          </FormGroup>
        </Card>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
              Exercícios do Treino ({items.length})
            </h3>
            <Button type="button" $variant="secondary" onClick={addExercise}>
              <Plus size={16} /> Adicionar Exercício
            </Button>
          </div>

          {items.length === 0 ? (
            <p style={{ color: '#98a2b3', fontSize: '0.9rem' }}>
              Nenhum exercício adicionado. Clique em "Adicionar Exercício" para montar sua ficha.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {items.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 90px 90px 100px auto',
                    gap: 10,
                    alignItems: 'end',
                    padding: 12,
                    background: 'rgba(255, 255, 255, 0.025)',
                    borderRadius: 8,
                    border: '1px solid rgba(255, 255, 255, 0.07)',
                  }}
                >
                  <div>
                    <Label>Exercício #{idx + 1}</Label>
                    <Select
                      value={item.exercise_id}
                      onChange={(e) => {
                        const copy = [...items];
                        copy[idx].exercise_id = Number(e.target.value);
                        setItems(copy);
                      }}
                    >
                      {availableExercises.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <Label>Séries</Label>
                    <Input
                      type="number"
                      min={1}
                      value={item.planned_sets}
                      onChange={(e) => {
                        const copy = [...items];
                        copy[idx].planned_sets = Number(e.target.value);
                        setItems(copy);
                      }}
                    />
                  </div>

                  <div>
                    <Label>Reps</Label>
                    <Input
                      type="number"
                      min={1}
                      value={item.planned_repetitions}
                      onChange={(e) => {
                        const copy = [...items];
                        copy[idx].planned_repetitions = Number(e.target.value);
                        setItems(copy);
                      }}
                    />
                  </div>

                  <div>
                    <Label>Descanso (s)</Label>
                    <Input
                      type="number"
                      min={0}
                      step={15}
                      value={item.rest_seconds}
                      onChange={(e) => {
                        const copy = [...items];
                        copy[idx].rest_seconds = Number(e.target.value);
                        setItems(copy);
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 4 }}>
                    <Button
                      type="button"
                      $variant="ghost"
                      $size="sm"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                    >
                      <ArrowUp size={14} />
                    </Button>
                    <Button
                      type="button"
                      $variant="ghost"
                      $size="sm"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                    >
                      <ArrowDown size={14} />
                    </Button>
                    <Button
                      type="button"
                      $variant="danger"
                      $size="sm"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
          <Button type="submit" $size="lg" disabled={saving}>
            <Save size={18} />
            {saving ? 'Salvando...' : 'Salvar Treino'}
          </Button>
        </div>
      </form>
    </div>
  );
};
