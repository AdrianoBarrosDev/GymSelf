import React, { useState } from 'react';
import styled from 'styled-components';
import { Dumbbell } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Alert, Button, Card, FormGroup, Input, Label } from '../components/ui';

const Wrapper = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: radial-gradient(
    ellipse 60% 40% at 50% 0%,
    rgba(59, 130, 246, 0.1),
    transparent 70%
  );
`;

const AuthCard = styled(Card)`
  width: 100%;
  max-width: 400px;
  padding: 32px;
  border-color: ${({ theme }) => theme.colors.borderStrong};
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
`;

const LogoHeader = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 24px;
`;

const LogoIcon = styled.div`
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: rgba(59, 130, 246, 0.14);
  border: 1px solid rgba(59, 130, 246, 0.32);
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.accentBright};
  margin-bottom: 14px;
`;

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Wrapper>
      <AuthCard>
        <LogoHeader>
          <LogoIcon>
            <Dumbbell size={22} />
          </LogoIcon>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.025em' }}>
            Gym<span style={{ color: '#60a5fa' }}>Self</span>
          </h1>
          <p style={{ color: '#94a3b8', fontSize: '0.88rem', marginTop: 6 }}>
            Evolução muscular e treinos no seu ritmo
          </p>
        </LogoHeader>

        {error && <Alert $type="error">{error}</Alert>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <FormGroup>
              <Label>Nome</Label>
              <Input
                type="text"
                placeholder="Seu nome"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </FormGroup>
          )}

          <FormGroup>
            <Label>E-mail</Label>
            <Input
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </FormGroup>

          <FormGroup>
            <Label>Senha</Label>
            <Input
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </FormGroup>

          <Button
            type="submit"
            $size="lg"
            disabled={submitting}
            style={{ width: '100%', marginTop: 8 }}
          >
            {submitting
              ? 'Carregando...'
              : isRegister
              ? 'Criar conta e começar'
              : 'Entrar'}
          </Button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 18, fontSize: '0.86rem', color: '#94a3b8' }}>
          {isRegister ? 'Já possui uma conta?' : 'Ainda não tem conta?'}{' '}
          <button
            type="button"
            onClick={() => {
              setIsRegister((r) => !r);
              setError('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: '#60a5fa',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {isRegister ? 'Fazer login' : 'Cadastre-se'}
          </button>
        </div>
      </AuthCard>
    </Wrapper>
  );
};
