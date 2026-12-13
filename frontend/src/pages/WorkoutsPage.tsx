import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit2, Play, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../services/api';
import {
  Alert,
  Badge,
  Button,
  Card,
  Grid,
  PageHeaderWrap,
  PageSubtitle,
  PageTitle,
} from '../components/ui';

interface WorkoutExercise {
  id: number;
  exercise_id: number;
  exercise_name: string;
  planned_sets: number;
  planned_repetitions: number;
  rest_seconds: number;
}

interface Workout {
  id: number;
  name: string;
  description: string;
  category: string;
  suggested_frequency: string;
  exercises: WorkoutExercise[];
}

export const WorkoutsPage: React.FC = () => {
  const navigate = useNavigate();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWorkouts = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ workouts: Workout[] }>('/workouts');
      setWorkouts(res.workouts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar treinos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkouts();
  }, []);

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Deseja excluir o treino "${name}"?`)) return;
    await apiFetch(`/workouts/${id}`, { method: 'DELETE' });
    await loadWorkouts();
  };

  return (
    <div>
      <PageHeaderWrap>
        <div>
          <PageTitle>Meus Treinos</PageTitle>
          <PageSubtitle>
            Monte suas divisões de treino e inicie sessões em tempo real.
          </PageSubtitle>
        </div>
        <Button onClick={() => navigate('/workouts/new')}>
          <Plus size={16} /> Criar Treino
        </Button>
      </PageHeaderWrap>

      {error && <Alert $type="error">{error}</Alert>}

      {loading ? (
        <p style={{ color: '#98a2b3' }}>Carregando treinos...</p>
      ) : workouts.length === 0 ? (
        <Card>
          <p style={{ color: '#98a2b3', marginBottom: 12 }}>
            Você ainda não criou nenhum treino. Crie seu primeiro treino (ex: Treino A — Peito e Tríceps)!
          </p>
          <Button onClick={() => navigate('/workouts/new')}>
            <Plus size={16} /> Criar meu primeiro treino
          </Button>
        </Card>
      ) : (
        <Grid $minWidth="320px">
          {workouts.map((w) => (
            <Card key={w.id} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{w.name}</h3>
                  <Badge>{w.category || 'Geral'}</Badge>
                </div>

                {w.description && (
                  <p style={{ fontSize: '0.85rem', color: '#98a2b3', marginTop: 6 }}>
                    {w.description}
                  </p>
                )}

                {w.suggested_frequency && (
                  <div style={{ fontSize: '0.78rem', color: '#60a5fa', marginTop: 6 }}>
                    Frequência sugerida: {w.suggested_frequency}
                  </div>
                )}

                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {w.exercises.map((ex, i) => (
                    <div
                      key={ex.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.84rem',
                        padding: '6px 10px',
                        background: 'rgba(255, 255, 255, 0.025)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        borderRadius: 8,
                      }}
                    >
                      <span>
                        {i + 1}. {ex.exercise_name}
                      </span>
                      <span style={{ color: '#94a3b8' }}>
                        {ex.planned_sets}x{ex.planned_repetitions} ({ex.rest_seconds}s)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid rgba(255, 255, 255, 0.07)' }}>
                <Button
                  style={{ flex: 1 }}
                  onClick={() => navigate(`/execute/${w.id}`)}
                  disabled={w.exercises.length === 0}
                >
                  <Play size={16} /> Iniciar Treino
                </Button>
                <Button
                  $variant="secondary"
                  onClick={() => navigate(`/workouts/${w.id}/edit`)}
                  title="Editar"
                >
                  <Edit2 size={16} />
                </Button>
                <Button
                  $variant="danger"
                  onClick={() => handleDelete(w.id, w.name)}
                  title="Excluir"
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </Card>
          ))}
        </Grid>
      )}
    </div>
  );
};
