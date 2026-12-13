import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Award, Check, Clock, Flag, Plus, Timer, Trash2, Trophy } from 'lucide-react';
import { apiFetch } from '../services/api';
import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  PageHeaderWrap,
  PageSubtitle,
  PageTitle,
  RankBadge,
  Textarea,
} from '../components/ui';

interface SetLog {
  exercise_id: number;
  exercise_name: string;
  equipment: string;
  rest_seconds: number;
  set_number: number;
  weight: number;
  repetitions: number;
  completed: boolean;
  notes?: string;
}

interface SessionData {
  id: number;
  workout_name: string;
  logs: SetLog[];
}

interface FinishSummary {
  session_id: number;
  workout_name: string;
  duration_seconds: number;
  exercises_count: number;
  completed_sets_count: number;
  total_xp: number;
  new_prs: { exercise_name: string; record_type: string; value: number }[];
  unlocked_achievements: { name: string; description: string; xp_reward: number }[];
  muscles_evolved: {
    muscle_id: number;
    muscle_name: string;
    xp_gained: number;
    previous_level: number;
    new_level: number;
    previous_rank: string;
    new_rank: string;
  }[];
}

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ExecuteWorkoutPage: React.FC = () => {
  const { workoutId } = useParams();
  const navigate = useNavigate();

  const [sessionId, setSessionId] = useState<number | null>(null);
  const [workoutName, setWorkoutName] = useState('');
  const [logs, setLogs] = useState<SetLog[]>([]);
  const [notes, setNotes] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<FinishSummary | null>(null);

  useEffect(() => {
    const start = async () => {
      try {
        const res = await apiFetch<{ session: SessionData }>('/sessions/start', {
          method: 'POST',
          body: JSON.stringify({ workout_id: Number(workoutId) }),
        });
        setSessionId(res.session.id);
        setWorkoutName(res.session.workout_name);
        setLogs(res.session.logs);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao iniciar treino.');
      } finally {
        setLoading(false);
      }
    };
    start();
  }, [workoutId]);

  useEffect(() => {
    if (summary || loading) return;
    const interval = setInterval(() => {
      setElapsed((e) => e + 1);
      setRestRemaining((r) => (r > 0 ? r - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [summary, loading]);

  const groupedExercises = useMemo(() => {
    const map = new Map<
      number,
      { name: string; equipment: string; rest_seconds: number; sets: { index: number; data: SetLog }[] }
    >();
    logs.forEach((log, idx) => {
      const group = map.get(log.exercise_id) ?? {
        name: log.exercise_name,
        equipment: log.equipment,
        rest_seconds: log.rest_seconds,
        sets: [],
      };
      group.sets.push({ index: idx, data: log });
      map.set(log.exercise_id, group);
    });
    return Array.from(map.entries());
  }, [logs]);

  const updateSet = (idx: number, patch: Partial<SetLog>) => {
    setLogs((prev) => {
      const copy = [...prev];
      const next = { ...copy[idx], ...patch };
      copy[idx] = next;
      if (patch.completed === true && next.rest_seconds > 0) {
        setRestRemaining(next.rest_seconds);
      }
      return copy;
    });
  };

  const addSet = (exerciseId: number) => {
    const existing = logs.filter((l) => l.exercise_id === exerciseId);
    const last = existing[existing.length - 1];
    if (!last) return;
    setLogs((prev) => [
      ...prev,
      {
        ...last,
        set_number: existing.length + 1,
        completed: false,
      },
    ]);
  };

  const removeSet = (idx: number) => {
    setLogs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleFinish = async () => {
    if (!sessionId) return;
    const completedCount = logs.filter((l) => l.completed).length;
    if (completedCount === 0) {
      setError('Conclua pelo menos uma série antes de finalizar o treino.');
      return;
    }

    setError('');
    setFinishing(true);
    try {
      const res = await apiFetch<{ summary: FinishSummary }>(`/sessions/${sessionId}/finish`, {
        method: 'POST',
        body: JSON.stringify({
          duration_seconds: elapsed,
          notes,
          logs,
        }),
      });
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao finalizar treino.');
    } finally {
      setFinishing(false);
    }
  };

  if (loading) return <p style={{ color: '#94a3b8' }}>Preparando sessão de treino...</p>;

  if (summary) {
    return (
      <div style={{ maxWidth: 860, margin: '0 auto' }}>
        <Card style={{ textAlign: 'center', marginBottom: 20, borderColor: 'rgba(59, 130, 246, 0.45)' }}>
          <div style={{ fontSize: '2.2rem', marginBottom: 8 }}>🏆</div>
          <PageTitle>Treino Concluído!</PageTitle>
          <PageSubtitle>{summary.workout_name}</PageSubtitle>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 12,
              marginTop: 24,
            }}
          >
            <div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#60a5fa' }}>
                +{summary.total_xp} XP
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>XP Conquistado</div>
            </div>
            <div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#f8fafc' }}>
                {summary.exercises_count}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Exercícios</div>
            </div>
            <div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#f8fafc' }}>
                {summary.completed_sets_count}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Séries</div>
            </div>
            <div>
              <div style={{ fontSize: '1.45rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#f8fafc' }}>
                {formatTime(summary.duration_seconds)}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Duração</div>
            </div>
          </div>
        </Card>

        {summary.new_prs.length > 0 && (
          <Card style={{ marginBottom: 16, borderColor: '#facc15' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#facc15', marginBottom: 10 }}>
              <Trophy size={18} /> Novos Recordes Pessoais!
            </h3>
            {summary.new_prs.map((pr, idx) => (
              <div key={idx} style={{ fontSize: '0.9rem', marginBottom: 4 }}>
                <strong>{pr.exercise_name}</strong> — {pr.record_type}: {pr.value} kg
              </div>
            ))}
          </Card>
        )}

        {summary.unlocked_achievements.length > 0 && (
          <Card style={{ marginBottom: 16, borderColor: '#a855f7' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#c084fc', marginBottom: 10 }}>
              <Award size={18} /> Conquistas Desbloqueadas!
            </h3>
            {summary.unlocked_achievements.map((ach, idx) => (
              <div key={idx} style={{ fontSize: '0.9rem', marginBottom: 6 }}>
                <strong>{ach.name}</strong> — {ach.description}
              </div>
            ))}
          </Card>
        )}

        <Card style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 12 }}>
            Evolução dos Músculos Envolvidos
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {summary.muscles_evolved.map((m) => (
              <div
                key={m.muscle_id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 12px',
                  background: 'rgba(255, 255, 255, 0.025)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 8,
                }}
              >
                <div>
                  <strong>{m.muscle_name}</strong>
                  {m.new_level > m.previous_level && (
                    <Badge style={{ marginLeft: 8 }}>
                      Level Up! Nv. {m.previous_level} → {m.new_level}
                    </Badge>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: '#60a5fa', fontWeight: 600 }}>+{m.xp_gained} XP</span>
                  <RankBadge rank={m.new_rank} level={m.new_level} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
          <Button $variant="secondary" onClick={() => navigate('/history')}>
            Ver Histórico
          </Button>
          <Button onClick={() => navigate('/')}>Ir para o Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeaderWrap>
        <div>
          <PageTitle>{workoutName}</PageTitle>
          <PageSubtitle>Registre suas cargas e repetições em tempo real</PageSubtitle>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Badge $color="#60a5fa" style={{ fontSize: '0.9rem', padding: '6px 12px' }}>
            <Clock size={15} /> {formatTime(elapsed)}
          </Badge>

          {restRemaining > 0 && (
            <Badge
              $color="#f5c451"
              style={{ fontSize: '0.9rem', padding: '6px 12px', cursor: 'pointer' }}
              onClick={() => setRestRemaining(0)}
              title="Clique para pular descanso"
            >
              <Timer size={15} /> Descanso: {formatTime(restRemaining)} (Pular)
            </Badge>
          )}

          <Button onClick={handleFinish} disabled={finishing}>
            <Flag size={16} /> {finishing ? 'Finalizando...' : 'Finalizar Treino'}
          </Button>
        </div>
      </PageHeaderWrap>

      {error && <Alert $type="error">{error}</Alert>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {groupedExercises.map(([exId, group]) => (
          <Card key={exId}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{group.name}</h3>
                <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                  {group.equipment} • Descanso padrão: {group.rest_seconds}s
                </span>
              </div>
              <Button $variant="secondary" $size="sm" onClick={() => addSet(exId)}>
                <Plus size={14} /> Série
              </Button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {group.sets.map(({ index, data }, setIdx) => (
                <div
                  key={index}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '50px 1fr 1fr auto auto',
                    gap: 10,
                    alignItems: 'center',
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: data.completed ? 'rgba(59, 130, 246, 0.12)' : 'rgba(255, 255, 255, 0.025)',
                    border: `1px solid ${data.completed ? 'rgba(59, 130, 246, 0.45)' : 'rgba(255, 255, 255, 0.07)'}`,
                  }}
                >
                  <strong style={{ fontSize: '0.88rem', color: data.completed ? '#60a5fa' : '#94a3b8' }}>
                    #{setIdx + 1}
                  </strong>

                  <div>
                    <Input
                      type="number"
                      min={0}
                      step={0.5}
                      value={data.weight}
                      onChange={(e) => updateSet(index, { weight: Number(e.target.value) })}
                      placeholder="Carga (kg)"
                    />
                  </div>

                  <div>
                    <Input
                      type="number"
                      min={0}
                      value={data.repetitions}
                      onChange={(e) => updateSet(index, { repetitions: Number(e.target.value) })}
                      placeholder="Reps"
                    />
                  </div>

                  <Button
                    type="button"
                    $variant={data.completed ? 'primary' : 'secondary'}
                    $size="sm"
                    onClick={() => updateSet(index, { completed: !data.completed })}
                  >
                    <Check size={15} /> {data.completed ? 'Feita' : 'Marcar'}
                  </Button>

                  <Button
                    type="button"
                    $variant="ghost"
                    $size="sm"
                    onClick={() => removeSet(index)}
                    disabled={group.sets.length <= 1}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        ))}

        <Card>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 600, marginBottom: 8 }}>
            Observações do Treino
          </h3>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Como foi o treino hoje? Sensação muscular, energia..."
          />
        </Card>
      </div>
    </div>
  );
};
