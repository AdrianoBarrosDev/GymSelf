import React from 'react';
import styled, { css } from 'styled-components';

export const Card = styled.div<{ $interactive?: boolean }>`
  position: relative;
  min-width: 0;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.22);
  transition: border-color 0.18s ease, transform 0.16s ease, background 0.18s ease;

  ${({ $interactive, theme }) =>
    $interactive &&
    css`
      cursor: pointer;
      &:hover {
        background: ${theme.colors.cardHover};
        border-color: rgba(59, 130, 246, 0.45);
        transform: translateY(-1px);
      }
    `}
`;

export const Button = styled.button<{
  $variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  $size?: 'sm' | 'md' | 'lg';
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-weight: 600;
  border-radius: ${({ theme }) => theme.radii.sm};
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.15s ease;

  ${({ $size = 'md' }) => {
    if ($size === 'sm') return css`padding: 6px 12px; font-size: 0.84rem;`;
    if ($size === 'lg') return css`padding: 11px 20px; font-size: 0.96rem;`;
    return css`padding: 8px 16px; font-size: 0.88rem;`;
  }}

  ${({ $variant = 'primary', theme }) => {
    if ($variant === 'secondary') {
      return css`
        background: #161c28;
        border-color: ${theme.colors.borderStrong};
        color: ${theme.colors.text};
        &:hover:not(:disabled) {
          background: #1c2434;
          border-color: rgba(255, 255, 255, 0.24);
        }
      `;
    }
    if ($variant === 'danger') {
      return css`
        background: rgba(239, 68, 68, 0.12);
        border-color: rgba(239, 68, 68, 0.35);
        color: #fca5a5;
        &:hover:not(:disabled) {
          background: rgba(239, 68, 68, 0.22);
          border-color: ${theme.colors.danger};
        }
      `;
    }
    if ($variant === 'ghost') {
      return css`
        background: transparent;
        color: ${theme.colors.textMuted};
        &:hover:not(:disabled) {
          color: ${theme.colors.text};
          background: rgba(255, 255, 255, 0.05);
        }
      `;
    }
    return css`
      background: ${theme.colors.accent};
      color: #ffffff;
      &:hover:not(:disabled) {
        background: ${theme.colors.accentDark};
      }
    `;
  }}

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
`;

const inputStyles = css`
  width: 100%;
  background: ${({ theme }) => theme.colors.bgSecondary};
  border: 1px solid ${({ theme }) => theme.colors.borderStrong};
  border-radius: ${({ theme }) => theme.radii.sm};
  padding: 10px 12px;
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.92rem;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:focus {
    border-color: ${({ theme }) => theme.colors.accent};
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.16);
  }
`;

export const Input = styled.input`
  ${inputStyles}
`;

export const Select = styled.select`
  ${inputStyles}
`;

export const Textarea = styled.textarea`
  ${inputStyles}
  min-height: 80px;
  resize: vertical;
`;

export const Label = styled.label`
  display: block;
  font-size: 0.84rem;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-bottom: 6px;
`;

export const FormGroup = styled.div`
  margin-bottom: 14px;
`;

export const Grid = styled.div<{ $cols?: number; $minWidth?: string }>`
  display: grid;
  gap: 16px;
  grid-template-columns: ${({ $cols, $minWidth }) =>
    $cols
      ? `repeat(${$cols}, minmax(0, 1fr))`
      : `repeat(auto-fill, minmax(${$minWidth ?? '260px'}, 1fr))`};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Badge = styled.span<{ $color?: string }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: ${({ theme }) => theme.radii.full};
  font-size: 0.74rem;
  font-weight: 600;
  background: ${({ $color, theme }) =>
    $color ? `${$color}1c` : theme.colors.accentGlow};
  color: ${({ $color, theme }) => $color ?? theme.colors.accentBright};
  border: 1px solid ${({ $color }) => ($color ? `${$color}44` : 'rgba(59, 130, 246, 0.35)')};
`;

export const RankBadge: React.FC<{ rank: string; level?: number }> = ({ rank, level }) => {
  const rankColors: Record<string, string> = {
    Ferro: '#71717a',
    Bronze: '#cd7f32',
    Prata: '#cbd5e1',
    Ouro: '#facc15',
    Platina: '#2dd4bf',
    Diamante: '#38bdf8',
    Mestre: '#a855f7',
  };
  const color = rankColors[rank] ?? '#3b82f6';
  return (
    <Badge $color={color}>
      {rank}
      {level !== undefined ? ` • Nv. ${level}` : ''}
    </Badge>
  );
};

const ProgressTrack = styled.div<{ $height?: number }>`
  width: 100%;
  height: ${({ $height = 7 }) => $height}px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: ${({ theme }) => theme.radii.full};
  overflow: hidden;
`;

const ProgressFill = styled.div<{ $percent: number; $color?: string }>`
  height: 100%;
  width: ${({ $percent }) => Math.min(100, Math.max(0, $percent))}%;
  background: ${({ $color }) =>
    $color ?? 'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)'};
  border-radius: ${({ theme }) => theme.radii.full};
  transition: width 0.35s ease;
`;

export const ProgressBar: React.FC<{
  percent: number;
  color?: string;
  height?: number;
}> = ({ percent, color, height }) => (
  <ProgressTrack $height={height}>
    <ProgressFill $percent={percent} $color={color} />
  </ProgressTrack>
);

export const PageHeaderWrap = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 24px;
`;

export const PageTitle = styled.h1`
  font-size: 1.65rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.2;
  color: ${({ theme }) => theme.colors.text};
`;

export const PageSubtitle = styled.p`
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-top: 4px;
`;

export const Alert = styled.div<{ $type?: 'error' | 'success' | 'info' }>`
  padding: 12px 16px;
  border-radius: ${({ theme }) => theme.radii.sm};
  font-size: 0.9rem;
  margin-bottom: 16px;
  border: 1px solid
    ${({ $type = 'info', theme }) =>
      $type === 'error'
        ? theme.colors.danger
        : $type === 'success'
        ? theme.colors.accent
        : theme.colors.info};
  background: ${({ $type = 'info' }) =>
    $type === 'error'
      ? 'rgba(239, 68, 68, 0.1)'
      : $type === 'success'
      ? 'rgba(59, 130, 246, 0.12)'
      : 'rgba(56, 189, 248, 0.1)'};
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(4, 6, 10, 0.76);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 100;
`;

const ModalBox = styled(Card)`
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  border-color: ${({ theme }) => theme.colors.borderStrong};
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.6);
`;

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <ModalOverlay onClick={onClose}>
      <ModalBox onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
            paddingBottom: 12,
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, letterSpacing: '-0.015em' }}>
            {title}
          </h2>
          <Button $variant="ghost" $size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>
        {children}
      </ModalBox>
    </ModalOverlay>
  );
};
