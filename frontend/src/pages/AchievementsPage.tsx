import React, { useEffect, useState } from 'react';
import { Award, Lock, Trophy } from 'lucide-react';
import { apiFetch } from '../services/api';
import {
  Badge,
  Card,
  Grid,
  PageHeaderWrap,
  PageSubtitle,
  PageTitle,
} from '../components/ui';

interface Achievement {
  id: number;
  code: string;
  name: string;
  description: string;
  xp_reward: number;
  unlocked: boolean;
  unlocked_at?: string;
}

interface PersonalRecord {
  id: number;
  exercise_name: string;
  record_type: string;
  value: number;
  weight: number;
  repetitions: number;
  achieved_at: string;
}

export const AchievementsPage: React.FC = () => {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ achievements: Achievement[] }>('/gamification/achievements'),
      apiFetch<{ records: PersonalRecord[] }>('/gamification/records'),
    ])
      .then(([aRes, rRes]) => {
        setAchievements(aRes.achievements);
        setRecords(rRes.records);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p style={{ color: '#94a3b8' }}>Carregando conquistas e recordes...</p>;

  return (
    <div>
      <PageHeaderWrap>
        <div>
          <PageTitle>Conquistas & Recordes</PageTitle>
          <PageSubtitle>
            Desbloqueie medalhas de consistência e acompanhe seus recordes pessoais (PRs).
          </PageSubtitle>
        </div>
      </PageHeaderWrap>

      <h2 style={{ fontSize: '1.08rem', fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 12 }}>
        Conquistas ({achievements.filter((a) => a.unlocked).length}/{achievements.length})
      </h2>

      <Grid $minWidth="280px" style={{ marginBottom: 32 }}>
        {achievements.map((ach) => (
          <Card
            key={ach.id}
            style={{
              opacity: ach.unlocked ? 1 : 0.55,
              borderColor: ach.unlocked ? 'rgba(59, 130, 246, 0.45)' : undefined,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 8,
                    border: ach.unlocked
                      ? '1px solid rgba(59, 130, 246, 0.35)'
                      : '1px solid rgba(255, 255, 255, 0.07)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: ach.unlocked ? 'rgba(59, 130, 246, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                    color: ach.unlocked ? '#60a5fa' : '#64748b',
                  }}
                >
                  {ach.unlocked ? <Award size={19} /> : <Lock size={17} />}
                </div>
                <div>
                  <h3 style={{ fontSize: '0.98rem', fontWeight: 600 }}>{ach.name}</h3>
                  <Badge $color={ach.unlocked ? '#3b82f6' : '#71717a'}>
                    +{ach.xp_reward} XP
                  </Badge>
                </div>
              </div>
            </div>

            <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: 10 }}>
              {ach.description}
            </p>

            {ach.unlocked && ach.unlocked_at && (
              <div style={{ fontSize: '0.75rem', color: '#60a5fa', marginTop: 8 }}>
                Desbloqueada em {new Date(ach.unlocked_at).toLocaleDateString('pt-BR')}
              </div>
            )}
          </Card>
        ))}
      </Grid>

      <h2 style={{ fontSize: '1.08rem', fontWeight: 600, letterSpacing: '-0.01em', marginBottom: 12 }}>
        Hall da Fama — Recordes Pessoais (PRs)
      </h2>

      {records.length === 0 ? (
        <Card>
          <p style={{ color: '#94a3b8' }}>
            Conclua treinos registrando cargas e repetições para bater seus primeiros recordes!
          </p>
        </Card>
      ) : (
        <Grid $minWidth="260px">
          {records.map((pr) => (
            <Card key={pr.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#facc15', marginBottom: 6 }}>
                <Trophy size={16} />
                <strong>{pr.exercise_name}</strong>
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#f8fafc' }}>
                {pr.record_type === 'max_weight'
                  ? `${pr.value} kg (Carga Máxima)`
                  : `${Math.round(pr.value)} kg (Volume Máximo)`}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: 4 }}>
                {pr.weight} kg × {pr.repetitions} reps •{' '}
                {new Date(pr.achieved_at).toLocaleDateString('pt-BR')}
              </div>
            </Card>
          ))}
        </Grid>
      )}
    </div>
  );
};
