import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trophy } from 'lucide-react';
import { apiFetch } from '../services/api';
import {
  Badge,
  Button,
  Card,
  Grid,
  PageHeaderWrap,
  PageSubtitle,
  PageTitle,
  ProgressBar,
  RankBadge,
} from '../components/ui';

interface MuscleDetail {
  id: number;
  name: string;
  group_name: string;
  anatomical_region: string;
  description: string;
  total_xp: number;
  current_level: number;
  current_rank: string;
  progress_percentage: number;
  xp_in_level: number;
  xp_needed_for_next: number;
  workouts_count: number;
  exercises: {
    id: number;
    name: string;
    equipment: string;
    contribution_percentage: number;
    role: string;
  }[];
  xp_history: {
    id: number;
    xp_amount: number;
    source: string;
    description: string;
    created_at: string;
    workout_name?: string;
  }[];
  load_evolution: {
    session_date: string;
    max_weight: number;
    total_volume: number;
  }[];
  personal_records: {
    id: number;
    exercise_name: string;
    record_type: string;
    value: number;
    weight: number;
    repetitions: number;
    achieved_at: string;
  }[];
}

const MiniLineChart: React.FC<{
  data: { label: string; value: number }[];
  unit: string;
}> = ({ data, unit }) => {
  const gradId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');

  if (data.length === 0) {
    return (
      <p style={{ color: '#98a2b3', fontSize: '0.88rem' }}>
        Ainda não há dados suficientes para exibir o gráfico.
      </p>
    );
  }
  const max = Math.max(...data.map((d) => d.value), 1);
  const min = Math.min(...data.map((d) => d.value), 0);
  const span = Math.max(1, max - min);
  const w = 360;
  const h = 120;
  const pad = 16;

  const coords = data.map((d, i) => {
    const x =
      data.length === 1
        ? w / 2
        : pad + (i / (data.length - 1)) * (w - pad * 2);
    const y = h - pad - ((d.value - min) / span) * (h - pad * 2);
    return { x, y, ...d };
  });

  const points = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x},${h - pad} L ${coords.map((c) => `${c.x},${c.y}`).join(' L ')} L ${
          coords[coords.length - 1].x
        },${h - pad} Z`
      : '';

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 130 }}>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => {
          const y = pad + ratio * (h - pad * 2);
          return (
            <line
              key={ratio}
              x1={pad}
              x2={w - pad}
              y1={y}
              y2={y}
              stroke="rgba(255, 255, 255, 0.06)"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
          );
        })}
        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        <polyline
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {coords.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r="3.5" fill="#60a5fa" stroke="#090b10" strokeWidth="1.5">
            <title>{`${c.label}: ${c.value} ${unit}`}</title>
          </circle>
        ))}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#94a3b8' }}>
        <span>{data[0]?.label}</span>
        <span style={{ color: '#60a5fa', fontWeight: 600 }}>Máx: {max} {unit}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </div>
  );
};

export const MuscleDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [muscle, setMuscle] = useState<MuscleDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ muscle: MuscleDetail }>(`/muscles/${id}`)
      .then((res) => setMuscle(res.muscle))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <p style={{ color: '#98a2b3' }}>Carregando detalhes...</p>;
  if (!muscle) return <p>Músculo não encontrado.</p>;

  return (
    <div>
      <Button
        $variant="ghost"
        $size="sm"
        onClick={() => navigate('/muscles')}
        style={{ marginBottom: 12 }}
      >
        <ArrowLeft size={16} /> Voltar para Meus Músculos
      </Button>

      <PageHeaderWrap>
        <div>
          <PageTitle>{muscle.name}</PageTitle>
          <PageSubtitle>
            {muscle.group_name} • {muscle.description}
          </PageSubtitle>
        </div>
        <RankBadge rank={muscle.current_rank} level={muscle.current_level} />
      </PageHeaderWrap>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <strong>Nível {muscle.current_level}</strong>
          <span style={{ color: '#60a5fa', fontWeight: 600 }}>
            {muscle.xp_in_level} / {muscle.xp_needed_for_next} XP ({muscle.progress_percentage}%)
          </span>
        </div>
        <ProgressBar percent={muscle.progress_percentage} height={12} />
        <div
          style={{
            display: 'flex',
            gap: 24,
            flexWrap: 'wrap',
            marginTop: 14,
            fontSize: '0.88rem',
            color: '#98a2b3',
          }}
        >
          <span>XP Total: <strong style={{ color: '#f8fafc' }}>{muscle.total_xp}</strong></span>
          <span>Treinos realizados: <strong style={{ color: '#f8fafc' }}>{muscle.workouts_count}</strong></span>
          <span>Exercícios associados: <strong style={{ color: '#f8fafc' }}>{muscle.exercises.length}</strong></span>
        </div>
      </Card>

      <Grid $cols={2} style={{ marginBottom: 20 }}>
        <Card>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>
            Evolução de Carga Máxima (kg)
          </h3>
          <MiniLineChart
            data={muscle.load_evolution.map((d) => ({
              label: d.session_date,
              value: d.max_weight,
            }))}
            unit="kg"
          />
        </Card>

        <Card>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>
            Volume de Treinamento por Sessão (kg)
          </h3>
          <MiniLineChart
            data={muscle.load_evolution.map((d) => ({
              label: d.session_date,
              value: Math.round(d.total_volume),
            }))}
            unit="kg"
          />
        </Card>
      </Grid>

      <Grid $cols={2}>
        <Card>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>
            Exercícios Relacionados
          </h3>
          {muscle.exercises.length === 0 ? (
            <p style={{ color: '#98a2b3', fontSize: '0.88rem' }}>
              Nenhum exercício associado ainda.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {muscle.exercises.map((ex) => (
                <div
                  key={ex.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '9px 12px',
                    background: 'rgba(255, 255, 255, 0.025)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{ex.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{ex.equipment}</div>
                  </div>
                  <Badge>{ex.contribution_percentage}% XP</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>
            Histórico de XP & Recordes
          </h3>
          {muscle.personal_records.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              {muscle.personal_records.slice(0, 3).map((pr) => (
                <div
                  key={pr.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.85rem',
                    marginBottom: 6,
                    color: '#facc15',
                  }}
                >
                  <Trophy size={14} />
                  <span>
                    {pr.exercise_name}: {pr.weight}kg x {pr.repetitions} reps
                  </span>
                </div>
              ))}
            </div>
          )}

          {muscle.xp_history.length === 0 ? (
            <p style={{ color: '#98a2b3', fontSize: '0.88rem' }}>
              Conclua treinos para acumular XP neste músculo.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {muscle.xp_history.slice(0, 10).map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.85rem',
                    paddingBottom: 6,
                    borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
                  }}
                >
                  <span style={{ color: '#94a3b8' }}>
                    {tx.description || tx.workout_name || tx.source}
                  </span>
                  <strong style={{ color: '#60a5fa' }}>+{tx.xp_amount} XP</strong>
                </div>
              ))}
            </div>
          )}
        </Card>
      </Grid>
    </div>
  );
};
