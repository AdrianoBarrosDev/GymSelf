import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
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
} from '../components/ui';

export const ProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [weeklyGoal, setWeeklyGoal] = useState(user?.weekly_goal ?? 4);
  const [xpConfig, setXpConfig] = useState(
    user?.xp_config ?? {
      set_xp: 5,
      exercise_xp: 10,
      workout_xp: 20,
      pr_xp: 30,
      weekly_goal_xp: 50,
    }
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await updateProfile({
        name,
        weekly_goal: Number(weeklyGoal),
        xp_config: xpConfig,
      });
      setMessage({ type: 'success', text: 'Configurações salvas com sucesso!' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao salvar perfil.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeaderWrap>
        <div>
          <PageTitle>Perfil e Configurações</PageTitle>
          <PageSubtitle>
            Personalize sua meta semanal e os valores de pontuação de XP do sistema.
          </PageSubtitle>
        </div>
      </PageHeaderWrap>

      {message && <Alert $type={message.type}>{message.text}</Alert>}

      <form onSubmit={handleSave}>
        <Grid $cols={2}>
          <Card>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>
              Dados do Usuário
            </h2>
            <FormGroup>
              <Label>Nome</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </FormGroup>
            <FormGroup>
              <Label>E-mail</Label>
              <Input value={user?.email ?? ''} disabled />
            </FormGroup>
            <FormGroup>
              <Label>Meta semanal de treinos</Label>
              <Input
                type="number"
                min={1}
                max={14}
                value={weeklyGoal}
                onChange={(e) => setWeeklyGoal(Number(e.target.value))}
              />
            </FormGroup>
          </Card>

          <Card>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>
              Regras de Pontuação (XP)
            </h2>
            <FormGroup>
              <Label>XP por série concluída</Label>
              <Input
                type="number"
                min={0}
                value={xpConfig.set_xp}
                onChange={(e) =>
                  setXpConfig({ ...xpConfig, set_xp: Number(e.target.value) })
                }
              />
            </FormGroup>
            <FormGroup>
              <Label>XP bônus por exercício concluído</Label>
              <Input
                type="number"
                min={0}
                value={xpConfig.exercise_xp}
                onChange={(e) =>
                  setXpConfig({ ...xpConfig, exercise_xp: Number(e.target.value) })
                }
              />
            </FormGroup>
            <FormGroup>
              <Label>XP bônus ao finalizar treino</Label>
              <Input
                type="number"
                min={0}
                value={xpConfig.workout_xp}
                onChange={(e) =>
                  setXpConfig({ ...xpConfig, workout_xp: Number(e.target.value) })
                }
              />
            </FormGroup>
            <FormGroup>
              <Label>XP por recorde pessoal (PR)</Label>
              <Input
                type="number"
                min={0}
                value={xpConfig.pr_xp}
                onChange={(e) =>
                  setXpConfig({ ...xpConfig, pr_xp: Number(e.target.value) })
                }
              />
            </FormGroup>
            <FormGroup>
              <Label>XP por completar meta semanal</Label>
              <Input
                type="number"
                min={0}
                value={xpConfig.weekly_goal_xp}
                onChange={(e) =>
                  setXpConfig({ ...xpConfig, weekly_goal_xp: Number(e.target.value) })
                }
              />
            </FormGroup>
          </Card>
        </Grid>

        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
          <Button type="submit" $size="lg" disabled={saving}>
            <Save size={18} />
            {saving ? 'Salvando...' : 'Salvar configurações'}
          </Button>
        </div>
      </form>
    </div>
  );
};
