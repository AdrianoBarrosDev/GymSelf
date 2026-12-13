import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Calendar, Dumbbell, Flame, Play, TrendingUp } from 'lucide-react';
import { apiFetch } from '../services/api';
import { AnatomicalMap, type MapMuscle } from '../components/AnatomicalMap';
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

interface DashboardData {
  user_name: string;
  weekly_goal: number;
  weekly_workouts: number;
  total_workouts: number;
  overall: {
    total_xp: number;
    current_level: number;
    current_rank: string;
    progress_percentage: number;
    xp_in_level: number;
    xp_needed_for_next: number;
  };
  last_workout: {
    id: number;
    workout_name: string;
    finished_at: string;
    total_xp: number;
  } | null;
  next_workout: {
    id: number;
    name: string;
    category: string;
  } | null;
  muscles: MapMuscle[];
  top_muscles: (MapMuscle & { workouts_count: number })[];
  least_trained_muscles: (MapMuscle & { workouts_count: number })[];
  recent_achievements: {
    id: number;
    name: string;
    description: string;
    xp_reward: number;
    unlocked_at: string;
  }[];
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ dashboard: DashboardData }>('/gamification/dashboard')
      .then((res) => setData(res.dashboard))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: '#94a3b8' }}>Carregando dashboard...</p>;
  if (!data) return <p>Não foi possível carregar o dashboard.</p>;

  const weeklyPercent = Math.min(
    100,
    Math.round((data.weekly_workouts / Math.max(1, data.weekly_goal)) * 100)
  );

  return (
    <div>
      <PageHeaderWrap>
        <div>
          <PageTitle>Olá, {data.user_name}!</PageTitle>
          <PageSubtitle>
            Acompanhe sua evolução muscular, frequência semanal e conquistas.
          </PageSubtitle>
        </div>

        {data.next_workout ? (
          <Button onClick={() => navigate(`/execute/${data.next_workout!.id}`)}>
            <Play size={16} /> Iniciar {data.next_workout.name}
          </Button>
        ) : (
          <Button onClick={() => navigate('/workouts/new')}>
            <Dumbbell size={16} /> Criar Primeiro Treino
          </Button>
        )}
      </PageHeaderWrap>

      <Grid $cols={4} style={{ marginBottom: 20 }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#94a3b8' }}>Nível geral</span>
            <RankBadge rank={data.overall.current_rank} level={data.overall.current_level} />
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', marginBottom: 10 }}>
            {data.overall.total_xp}{' '}
            <span style={{ color: '#60a5fa', fontSize: '0.95rem', fontWeight: 600 }}>XP</span>
          </div>
          <ProgressBar percent={data.overall.progress_percentage} />
          <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: 8 }}>
            {data.overall.xp_in_level} / {data.overall.xp_needed_for_next} XP para o próximo nível
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#94a3b8' }}>Frequência semanal</span>
            <Flame size={17} color="#60a5fa" />
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', marginBottom: 10 }}>
            {data.weekly_workouts} / {data.weekly_goal}{' '}
            <span style={{ fontSize: '0.95rem', fontWeight: 500, color: '#94a3b8' }}>treinos</span>
          </div>
          <ProgressBar percent={weeklyPercent} />
          <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: 8 }}>
            {weeklyPercent >= 100 ? 'Meta semanal atingida' : `${weeklyPercent}% da meta semanal`}
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#94a3b8' }}>Último treino</span>
            <Calendar size={17} color="#60a5fa" />
          </div>
          {data.last_workout ? (
            <>
              <div style={{ fontSize: '1.02rem', fontWeight: 600, marginBottom: 4 }}>
                {data.last_workout.workout_name}
              </div>
              <div style={{ fontSize: '0.84rem', color: '#60a5fa', fontWeight: 600 }}>
                +{data.last_workout.total_xp} XP
              </div>
              <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: 4 }}>
                {new Date(data.last_workout.finished_at).toLocaleDateString('pt-BR')}
              </div>
            </>
          ) : (
            <div style={{ fontSize: '0.88rem', color: '#94a3b8' }}>
              Nenhum treino registrado ainda.
            </div>
          )}
        </Card>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#94a3b8' }}>Total de treinos</span>
            <TrendingUp size={17} color="#60a5fa" />
          </div>
          <div style={{ fontSize: '1.55rem', fontWeight: 700, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', marginBottom: 8 }}>
            {data.total_workouts}
          </div>
          {data.next_workout && (
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Próximo: <strong style={{ color: '#f8fafc', fontWeight: 600 }}>{data.next_workout.name}</strong>
            </div>
          )}
        </Card>
      </Grid>

      <Grid $cols={2} style={{ marginBottom: 20 }}>
        <Card>
          <h2 style={{ fontSize: '1.02rem', fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 14 }}>
            Visualização anatômica
          </h2>
          <AnatomicalMap muscles={data.muscles} />
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <Card>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 12 }}>
              Músculos mais desenvolvidos
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.top_muscles.map((m) => (
                <div
                  key={m.id}
                  onClick={() => navigate(`/muscles/${m.id}`)}
                  style={{
                    cursor: 'pointer',
                    padding: '10px 12px',
                    background: 'rgba(255, 255, 255, 0.025)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <strong style={{ fontSize: '0.88rem', fontWeight: 600 }}>{m.name}</strong>
                    <RankBadge rank={m.current_rank} level={m.current_level} />
                  </div>
                  <ProgressBar percent={m.progress_percentage} height={6} />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 style={{ fontSize: '1.02rem', fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 12 }}>
              Menor frequência de treinamento
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.least_trained_muscles.map((m) => (
                <div
                  key={m.id}
                  onClick={() => navigate(`/muscles/${m.id}`)}
                  style={{
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '9px 12px',
                    background: 'rgba(255, 255, 255, 0.025)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                    fontSize: '0.88rem',
                  }}
                >
                  <span>{m.name}</span>
                  <span style={{ color: '#94a3b8' }}>{m.workouts_count} treinos</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.02rem', fontWeight: 600, letterSpacing: '-0.01em' }}>
                Conquistas recentes
              </h2>
              <Button $variant="ghost" $size="sm" onClick={() => navigate('/achievements')}>
                Ver todas
              </Button>
            </div>
            {data.recent_achievements.length === 0 ? (
              <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                Conclua seu primeiro treino para desbloquear conquistas!
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {data.recent_achievements.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '9px 12px',
                      background: 'rgba(255, 255, 255, 0.025)',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: 8,
                      fontSize: '0.86rem',
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Award size={16} color="#60a5fa" />
                      {a.name}
                    </span>
                    <Badge>+{a.xp_reward} XP</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </Grid>
    </div>
  );
};
