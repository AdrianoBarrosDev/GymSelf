import { Router } from 'express';
import { getDb } from '../config/database.js';
import { authenticate, type AuthRequest } from '../middlewares/auth.js';
import { muscleRepository } from '../repositories/muscleRepository.js';
import { getLevelProgress } from '../utils/gamification.js';

export const gamificationRouter = Router();

gamificationRouter.use(authenticate);

gamificationRouter.get('/dashboard', (req: AuthRequest, res) => {
  const userId = req.userId!;
  const db = getDb();

  const user = db
    .prepare('SELECT id, name, weekly_goal FROM users WHERE id = ?')
    .get(userId) as { id: number; name: string; weekly_goal: number };

  const muscles = muscleRepository.listMuscles(userId, false);
  const totalXp = muscles.reduce((s, m) => s + m.total_xp, 0);
  const overallProgress = getLevelProgress(totalXp);

  const totalWorkouts = (
    db
      .prepare("SELECT COUNT(*) AS cnt FROM workout_sessions WHERE user_id = ? AND status = 'completed'")
      .get(userId) as { cnt: number }
  ).cnt;

  const weeklyWorkouts = (
    db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM workout_sessions
         WHERE user_id = ? AND status = 'completed'
           AND strftime('%Y-%W', finished_at) = strftime('%Y-%W', 'now')`
      )
      .get(userId) as { cnt: number }
  ).cnt;

  const lastWorkout = db
    .prepare(
      `SELECT id, workout_id, workout_name, finished_at, duration_seconds, total_xp
       FROM workout_sessions
       WHERE user_id = ? AND status = 'completed'
       ORDER BY finished_at DESC, id DESC
       LIMIT 1`
    )
    .get(userId) as { id: number; workout_id: number | null; workout_name: string } | undefined;

  // Suggest next workout (different from the last one if possible)
  const nextWorkout = db
    .prepare(
      `SELECT id, name, category FROM workouts
       WHERE user_id = ? AND (? IS NULL OR id != ?)
       ORDER BY updated_at DESC LIMIT 1`
    )
    .get(userId, lastWorkout?.workout_id ?? null, lastWorkout?.workout_id ?? -1) ??
    db
      .prepare('SELECT id, name, category FROM workouts WHERE user_id = ? ORDER BY id ASC LIMIT 1')
      .get(userId);

  const sortedByXp = [...muscles].sort((a, b) => b.total_xp - a.total_xp);
  const topMuscles = sortedByXp.slice(0, 4);

  const sortedByFreq = [...muscles].sort(
    (a, b) => a.workouts_count - b.workouts_count || a.total_xp - b.total_xp
  );
  const leastTrainedMuscles = sortedByFreq.slice(0, 4);

  const recentAchievements = db
    .prepare(
      `SELECT a.id, a.name, a.description, a.icon, a.xp_reward, ua.unlocked_at
       FROM user_achievements ua
       JOIN achievements a ON a.id = ua.achievement_id
       WHERE ua.user_id = ?
       ORDER BY ua.unlocked_at DESC
       LIMIT 4`
    )
    .all(userId);

  res.json({
    dashboard: {
      user_name: user.name,
      weekly_goal: user.weekly_goal,
      weekly_workouts: weeklyWorkouts,
      total_workouts: totalWorkouts,
      overall: overallProgress,
      last_workout: lastWorkout ?? null,
      next_workout: nextWorkout ?? null,
      muscles,
      top_muscles: topMuscles,
      least_trained_muscles: leastTrainedMuscles,
      recent_achievements: recentAchievements,
    },
  });
});

gamificationRouter.get('/achievements', (req: AuthRequest, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT a.*,
              ua.unlocked_at,
              CASE WHEN ua.id IS NOT NULL THEN 1 ELSE 0 END AS unlocked
       FROM achievements a
       LEFT JOIN user_achievements ua ON ua.achievement_id = a.id AND ua.user_id = ?
       ORDER BY unlocked DESC, a.id ASC`
    )
    .all(req.userId!) as Record<string, unknown>[];

  res.json({
    achievements: rows.map((r) => ({
      ...r,
      unlocked: Boolean(r.unlocked),
    })),
  });
});

gamificationRouter.get('/records', (req: AuthRequest, res) => {
  const db = getDb();
  const records = db
    .prepare(
      `SELECT pr.*, e.name AS exercise_name
       FROM personal_records pr
       JOIN exercises e ON e.id = pr.exercise_id
       WHERE pr.user_id = ?
       ORDER BY pr.achieved_at DESC
       LIMIT 50`
    )
    .all(req.userId!);
  res.json({ records });
});
