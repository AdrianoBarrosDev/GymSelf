import React, { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { RankBadge } from './ui';
import {
  BACK_REGIONS,
  BACK_SILHOUETTE_GUIDES,
  BODY_SILHOUETTE_PATH,
  FRONT_REGIONS,
  FRONT_SILHOUETTE_GUIDES,
  SVG_VIEW_BOX,
  type MuscleRegionDef,
} from './anatomicalRegions';

export interface MapMuscle {
  id: number;
  slug: string;
  name: string;
  group_name: string;
  current_level: number;
  current_rank: string;
  total_xp: number;
  progress_percentage: number;
}

const MapContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  width: 100%;
`;

const ViewsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const BodyBox = styled.div`
  background: ${({ theme }) => theme.colors.bgSecondary};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const ViewTitle = styled.h3`
  font-size: 0.8rem;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
`;

const HoverInfo = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 14px;
  height: 46px;
  min-width: 0;
  width: 100%;
  background: ${({ theme }) => theme.colors.bgSecondary};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.sm};
  overflow: hidden;
`;

const HoverName = styled.div`
  min-width: 0;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.9rem;
`;

const HoverStats = styled.div`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
`;

const HoverHint = styled.span`
  min-width: 0;
  flex: 1;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 0.84rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Legend = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 0.76rem;
  color: ${({ theme }) => theme.colors.textMuted};
`;

const LegendItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const LegendDot = styled.span<{ $color: string }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
`;

const RANK_COLORS: Record<string, string> = {
  Ferro: '#52525b',
  Bronze: '#b45309',
  Prata: '#94a3b8',
  Ouro: '#eab308',
  Platina: '#14b8a6',
  Diamante: '#38bdf8',
  Mestre: '#a855f7',
};

export const AnatomicalMap: React.FC<{ muscles: MapMuscle[] }> = ({ muscles }) => {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState<MapMuscle | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const bySlug = new Map<string, MapMuscle>();
  for (const m of muscles) {
    if (m.slug) bySlug.set(m.slug, m);
  }

  const renderSvg = (
    viewKey: string,
    title: string,
    regions: MuscleRegionDef[],
    guides: string[]
  ) => {
    const bodyGradId = `${uid}-${viewKey}-body`;
    const haloGradId = `${uid}-${viewKey}-halo`;
    const volumeGradId = `${uid}-${viewKey}-volume`;

    return (
      <BodyBox>
        <ViewTitle>{title}</ViewTitle>
        <svg viewBox={SVG_VIEW_BOX} style={{ width: '100%', maxWidth: 280, height: 'auto' }}>
          <defs>
            <radialGradient id={haloGradId} cx="50%" cy="42%" r="52%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#090b10" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1f2735" />
              <stop offset="100%" stopColor="#121722" />
            </linearGradient>
            <radialGradient id={volumeGradId} cx="42%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#05080d" stopOpacity="0.32" />
            </radialGradient>
          </defs>

          <ellipse cx="130" cy="210" rx="104" ry="192" fill={`url(#${haloGradId})`} />

          {/* Sombra mínima de apoio sob os pés */}
          <ellipse cx="130" cy="427" rx="54" ry="6" fill="#040609" opacity="0.65" />

          {/* Silhueta anatômica base */}
          <path
            d={BODY_SILHOUETTE_PATH}
            fill={`url(#${bodyGradId})`}
            stroke="#2c3547"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />

          {/* Linhas anatômicas neutras */}
          <g
            fill="none"
            stroke="#2a3344"
            strokeWidth="0.95"
            strokeLinecap="round"
            opacity="0.7"
            style={{ pointerEvents: 'none' }}
          >
            {guides.map((d, idx) => (
              <path key={`guide-${idx}`} d={d} />
            ))}
          </g>

          {/* Grupos musculares */}
          {regions.map((reg) => {
            const muscle = bySlug.get(reg.slug);
            const color = muscle ? RANK_COLORS[muscle.current_rank] ?? '#3b82f6' : '#232b3b';
            const isHovered = Boolean(hovered && muscle && hovered.id === muscle.id);

            return (
              <g
                key={`${viewKey}-${reg.slug}`}
                style={{
                  cursor: muscle ? 'pointer' : 'default',
                  filter: isHovered
                    ? 'drop-shadow(0 0 6px rgba(96, 165, 250, 0.5))'
                    : undefined,
                  transition: 'filter 0.15s ease',
                }}
                onMouseEnter={() => muscle && setHovered(muscle)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => muscle && navigate(`/muscles/${muscle.id}`)}
              >
                <title>
                  {muscle
                    ? `${muscle.name} — Nv. ${muscle.current_level} (${muscle.current_rank})`
                    : reg.label}
                </title>

                {reg.paths.map((d, idx) => (
                  <React.Fragment key={idx}>
                    <path
                      d={d}
                      fill={color}
                      fillOpacity={isHovered ? 0.96 : 0.8}
                      stroke={isHovered ? '#93c5fd' : '#090b10'}
                      strokeWidth={isHovered ? 1.35 : 0.85}
                      strokeLinejoin="round"
                      style={{ transition: 'fill-opacity 0.15s ease, stroke 0.15s ease' }}
                    />
                    <path
                      d={d}
                      fill={`url(#${volumeGradId})`}
                      style={{ pointerEvents: 'none' }}
                    />
                  </React.Fragment>
                ))}

                {reg.detailLines?.map((line, idx) => (
                  <path
                    key={`detail-${idx}`}
                    d={line}
                    fill="none"
                    stroke="#090b10"
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                    style={{ pointerEvents: 'none' }}
                  />
                ))}
              </g>
            );
          })}
        </svg>
      </BodyBox>
    );
  };

  return (
    <MapContainer>
      <HoverInfo>
        {hovered ? (
          <>
            <HoverName>
              <strong>{hovered.name}</strong>{' '}
              <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>
                ({hovered.group_name})
              </span>
            </HoverName>
            <HoverStats>
              <RankBadge rank={hovered.current_rank} level={hovered.current_level} />
              <span style={{ fontSize: '0.82rem', color: '#60a5fa', fontWeight: 600 }}>
                {hovered.total_xp} XP ({hovered.progress_percentage}%)
              </span>
            </HoverStats>
          </>
        ) : (
          <HoverHint>Passe o mouse ou clique em um músculo.</HoverHint>
        )}
      </HoverInfo>

      <ViewsGrid>
        {renderSvg('front', 'Visão frontal', FRONT_REGIONS, FRONT_SILHOUETTE_GUIDES)}
        {renderSvg('back', 'Visão posterior', BACK_REGIONS, BACK_SILHOUETTE_GUIDES)}
      </ViewsGrid>

      <Legend>
        {Object.entries(RANK_COLORS).map(([rank, color]) => (
          <LegendItem key={rank}>
            <LegendDot $color={color} />
            {rank}
          </LegendItem>
        ))}
      </Legend>
    </MapContainer>
  );
};
