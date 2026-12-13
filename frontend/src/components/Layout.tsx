import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import styled from 'styled-components';
import {
  Activity,
  Award,
  Calendar,
  Dumbbell,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Shell = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
  overflow-x: clip;
`;

const TopNavWrap = styled.header`
  position: sticky;
  top: 14px;
  z-index: 60;
  width: 100%;
  padding-top: 14px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    top: 10px;
    padding-top: 10px;
  }
`;

const FloatingNavbar = styled.div`
  width: 86%;
  max-width: 1720px;
  margin: 0 auto;
  padding: 9px 16px;
  border-radius: 14px;
  background: rgba(14, 18, 26, 0.82);
  backdrop-filter: blur(16px);
  border: 1px solid ${({ theme }) => theme.colors.border};
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 92%;
    padding: 8px 12px;
  }
`;

const Brand = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
`;

const BrandIcon = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(59, 130, 246, 0.14);
  border: 1px solid rgba(59, 130, 246, 0.32);
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.accentBright};
`;

const BrandTitle = styled.span`
  font-size: 1.12rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: ${({ theme }) => theme.colors.text};
  span {
    color: ${({ theme }) => theme.colors.accentBright};
  }
`;

const DesktopNavList = styled.nav`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  flex: 1;
  min-width: 0;

  @media (max-width: ${({ theme }) => theme.breakpoints.tablet}) {
    display: none;
  }
`;

const StyledNavLink = styled(NavLink)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 11px;
  border-radius: 8px;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 0.84rem;
  font-weight: 500;
  white-space: nowrap;
  border: 1px solid transparent;
  transition: all 0.15s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.05);
    color: ${({ theme }) => theme.colors.text};
  }

  &.active {
    background: rgba(59, 130, 246, 0.14);
    color: ${({ theme }) => theme.colors.text};
    font-weight: 600;
    border-color: rgba(59, 130, 246, 0.34);

    svg {
      color: ${({ theme }) => theme.colors.accentBright};
    }
  }
`;

const RightActions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
`;

const UserChip = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid ${({ theme }) => theme.colors.border};

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    display: none;
  }
`;

const LogoutBtn = styled.button`
  background: transparent;
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textMuted};
  cursor: pointer;
  padding: 7px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;

  &:hover {
    color: ${({ theme }) => theme.colors.danger};
    background: rgba(239, 68, 68, 0.12);
    border-color: rgba(239, 68, 68, 0.35);
  }
`;

const MobileMenuToggle = styled.button`
  display: none;
  background: transparent;
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;
  padding: 7px;
  border-radius: 8px;
  align-items: center;
  justify-content: center;

  @media (max-width: ${({ theme }) => theme.breakpoints.tablet}) {
    display: inline-flex;
  }
`;

const MobileDrawer = styled.nav`
  display: none;
  width: 86%;
  max-width: 1720px;
  margin: 8px auto 0;
  padding: 10px;
  border-radius: 14px;
  background: rgba(14, 18, 26, 0.96);
  backdrop-filter: blur(16px);
  border: 1px solid ${({ theme }) => theme.colors.borderStrong};
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.5);

  @media (max-width: ${({ theme }) => theme.breakpoints.tablet}) {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    gap: 6px;
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 92%;
  }
`;

const Content = styled.main`
  width: 86%;
  max-width: 1720px;
  margin: 0 auto;
  padding: 28px 0 48px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    width: 92%;
    padding: 20px 0 36px;
  }
`;

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/muscles', label: 'Músculos', icon: Activity },
  { to: '/workouts', label: 'Treinos', icon: ListChecks },
  { to: '/exercises', label: 'Exercícios', icon: Dumbbell },
  { to: '/history', label: 'Histórico', icon: Calendar },
  { to: '/achievements', label: 'Conquistas', icon: Award },
  { to: '/profile', label: 'Perfil', icon: User },
];

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <Shell>
      <TopNavWrap>
        <FloatingNavbar>
          <Brand to="/" onClick={() => setMenuOpen(false)}>
            <BrandIcon>
              <Dumbbell size={17} />
            </BrandIcon>
            <BrandTitle>
              Gym<span>Self</span>
            </BrandTitle>
          </Brand>

          <DesktopNavList>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <StyledNavLink key={item.to} to={item.to} end={item.to === '/'}>
                  <Icon size={15} />
                  {item.label}
                </StyledNavLink>
              );
            })}
          </DesktopNavList>

          <RightActions>
            <UserChip>
              <span
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 500,
                  maxWidth: 100,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {user?.name}
              </span>
              <span style={{ fontSize: '0.75rem', color: '#60a5fa', fontWeight: 600 }}>
                {user?.weekly_goal}x/sem
              </span>
            </UserChip>

            <LogoutBtn onClick={logout} title="Sair">
              <LogOut size={16} />
            </LogoutBtn>

            <MobileMenuToggle
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Abrir navegação"
            >
              {menuOpen ? <X size={17} /> : <Menu size={17} />}
            </MobileMenuToggle>
          </RightActions>
        </FloatingNavbar>

        {menuOpen && (
          <MobileDrawer>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <StyledNavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon size={15} />
                  {item.label}
                </StyledNavLink>
              );
            })}
          </MobileDrawer>
        )}
      </TopNavWrap>

      <Content>
        <Outlet />
      </Content>
    </Shell>
  );
};
