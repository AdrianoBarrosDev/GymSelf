import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Eye, List, Trash2 } from 'lucide-react';
import { apiFetch } from '../services/api';
import {
  Alert,
  Badge,
  Button,
  Card,
  Modal,
  PageHeaderWrap,
  PageSubtitle,
  PageTitle,
} from '../components/ui';

interface SessionItem {
  id: number;
  workout_name: string;
  started_at: string;
  finished_at: string;
  duration_seconds: number;
  total_xp: number;
  completed_sets: number;
  exercises_count: number;
  muscles: { id: number; name: string }[];
}

interface SessionDetail {
  id: number;
  workout_name: string;
  finished_at: string;
  duration_seconds: number;
  total_xp: number;
  notes: string;
  logs: {
    exercise_id: number;
    exercise_name: string;
    set_number: number;
    weight: number;
    repetitions: number;
    completed: boolean;
  }[];
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  return `${m} min`;
}

export const HistoryPage: React.FC = () => {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<SessionDetail | null>(null);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ sessions: SessionItem[] }>('/sessions');
      setSessions(res.sessions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar histórico.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const openDetail = async (id: number) => {
    const res = await apiFetch<{ session: SessionDetail }>(`/sessions/${id}`);
    setDetail(res.session);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Excluir este registro de treino? O XP associado será recalculado.')) {
      return;
    }
    await apiFetch(`/sessions/${id}`, { method: 'DELETE' });
    setDetail(null);
    await loadHistory();
  };

  // Calendar helpers
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const sessionsByDate = new Map<string, SessionItem[]>();
  for (const s of sessions) {
    const dateKey = (s.finished_at || s.started_at || '').slice(0, 10);
    const list = sessionsByDate.get(dateKey) ?? [];
    list.push(s);
    sessionsByDate.set(dateKey, list);
  }

  return (
    <div>
      <PageHeaderWrap>
        <div>
          <PageTitle>Histórico de Treinos</PageTitle>
          <PageSubtitle>
            Consulte todas as sessões realizadas, cargas utilizadas e XP conquistado.
          </PageSubtitle>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <Button
            $variant={view === 'list' ? 'primary' : 'secondary'}
            onClick={() => setView('list')}
          >
            <List size={16} /> Lista
          </Button>
          <Button
            $variant={view === 'calendar' ? 'primary' : 'secondary'}
            onClick={() => setView('calendar')}
          >
            <CalendarIcon size={16} /> Calendário
          </Button>
        </div>
      </PageHeaderWrap>

      {error && <Alert $type="error">{error}</Alert>}

      {loading ? (
        <p style={{ color: '#98a2b3' }}>Carregando histórico...</p>
      ) : sessions.length === 0 ? (
        <Card>
          <p style={{ color: '#98a2b3' }}>
            Nenhum treino concluído ainda. Inicie um treino em "Meus Treinos"!
          </p>
        </Card>
      ) : view === 'list' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sessions.map((s) => (
            <Card key={s.id}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                }}
              >
                <div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{s.workout_name}</h3>
                  <div style={{ fontSize: '0.82rem', color: '#98a2b3', marginTop: 2 }}>
                    {new Date(s.finished_at || s.started_at).toLocaleString('pt-BR')} •{' '}
                    {formatDuration(s.duration_seconds)} • {s.exercises_count} exercícios •{' '}
                    {s.completed_sets} séries
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {s.muscles.map((m) => (
                      <Badge key={m.id}>{m.name}</Badge>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: '#60a5fa', fontWeight: 700, fontSize: '1.02rem' }}>
                    +{s.total_xp} XP
                  </span>
                  <Button $variant="secondary" $size="sm" onClick={() => openDetail(s.id)}>
                    <Eye size={14} /> Detalhes
                  </Button>
                  <Button $variant="danger" $size="sm" onClick={() => handleDelete(s.id)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Button
              $variant="secondary"
              $size="sm"
              onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
            >
              ← Anterior
            </Button>
            <h3 style={{ textTransform: 'capitalize', fontWeight: 700 }}>
              {currentMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
            </h3>
            <Button
              $variant="secondary"
              $size="sm"
              onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
            >
              Próximo →
            </Button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              gap: 8,
            }}
          >
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
              <div
                key={d}
                style={{
                  textAlign: 'center',
                  fontSize: '0.78rem',
                  color: '#98a2b3',
                  fontWeight: 600,
                }}
              >
                {d}
              </div>
            ))}

            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const daySessions = sessionsByDate.get(dateKey) ?? [];
              const hasWorkout = daySessions.length > 0;

              return (
                <div
                  key={day}
                  onClick={() => daySessions[0] && openDetail(daySessions[0].id)}
                  style={{
                    minHeight: 68,
                    padding: 8,
                    borderRadius: 8,
                    background: hasWorkout ? 'rgba(59, 130, 246, 0.14)' : 'rgba(255, 255, 255, 0.025)',
                    border: `1px solid ${hasWorkout ? 'rgba(59, 130, 246, 0.45)' : 'rgba(255, 255, 255, 0.06)'}`,
                    cursor: hasWorkout ? 'pointer' : 'default',
                  }}
                >
                  <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>{day}</div>
                  {daySessions.map((ds) => (
                    <div
                      key={ds.id}
                      style={{
                        fontSize: '0.72rem',
                        color: '#60a5fa',
                        marginTop: 4,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {ds.workout_name}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.workout_name ?? 'Detalhes do Treino'}
      >
        {detail && (
          <div>
            <div style={{ fontSize: '0.85rem', color: '#98a2b3', marginBottom: 14 }}>
              {new Date(detail.finished_at).toLocaleString('pt-BR')} •{' '}
              {formatDuration(detail.duration_seconds)} •{' '}
              <strong style={{ color: '#60a5fa' }}>+{detail.total_xp} XP</strong>
            </div>

            {detail.notes && (
              <p style={{ fontSize: '0.88rem', marginBottom: 14, fontStyle: 'italic' }}>
                "{detail.notes}"
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {detail.logs
                .filter((l) => l.completed)
                .map((l, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      background: 'rgba(255, 255, 255, 0.025)',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: 8,
                      fontSize: '0.86rem',
                    }}
                  >
                    <span>
                      {l.exercise_name} (Série {l.set_number})
                    </span>
                    <strong>
                      {l.weight} kg × {l.repetitions} reps
                    </strong>
                  </div>
                ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
