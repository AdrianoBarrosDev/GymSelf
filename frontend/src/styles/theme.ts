export const theme = {
  colors: {
    bg: '#090b10',
    bgSecondary: '#0e121a',
    card: '#121722',
    cardHover: '#171d2b',
    border: 'rgba(255, 255, 255, 0.07)',
    borderStrong: 'rgba(255, 255, 255, 0.14)',
    text: '#f8fafc',
    textMuted: '#94a3b8',
    textSubtle: '#64748b',
    accent: '#3b82f6',
    accentBright: '#60a5fa',
    accentDark: '#2563eb',
    accentGlow: 'rgba(59, 130, 246, 0.14)',
    danger: '#ef4444',
    warning: '#f59e0b',
    info: '#38bdf8',
  },
  fonts: {
    display: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    body: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  ranks: {
    Ferro: '#71717a',
    Bronze: '#cd7f32',
    Prata: '#cbd5e1',
    Ouro: '#facc15',
    Platina: '#2dd4bf',
    Diamante: '#38bdf8',
    Mestre: '#a855f7',
  } as Record<string, string>,
  radii: {
    sm: '8px',
    md: '12px',
    lg: '16px',
    full: '9999px',
  },
  breakpoints: {
    mobile: '768px',
    tablet: '1080px',
  },
};

export type AppTheme = typeof theme;
