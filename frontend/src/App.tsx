import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from 'styled-components';
import { theme } from './styles/theme';
import { GlobalStyle } from './styles/GlobalStyle';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { MusclesPage } from './pages/MusclesPage';
import { MuscleDetailPage } from './pages/MuscleDetailPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { WorkoutsPage } from './pages/WorkoutsPage';
import { WorkoutFormPage } from './pages/WorkoutFormPage';
import { ExecuteWorkoutPage } from './pages/ExecuteWorkoutPage';
import { HistoryPage } from './pages/HistoryPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { DashboardPage } from './pages/DashboardPage';

const ProtectedRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Carregando GymSelf...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/muscles" element={<MusclesPage />} />
        <Route path="/muscles/:id" element={<MuscleDetailPage />} />
        <Route path="/workouts" element={<WorkoutsPage />} />
        <Route path="/workouts/new" element={<WorkoutFormPage />} />
        <Route path="/workouts/:id/edit" element={<WorkoutFormPage />} />
        <Route path="/exercises" element={<ExercisesPage />} />
        <Route path="/execute/:workoutId" element={<ExecuteWorkoutPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <AuthProvider>
        <BrowserRouter>
          <ProtectedRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
