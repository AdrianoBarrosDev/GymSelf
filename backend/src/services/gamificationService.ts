import type { DatabaseSync } from 'node:sqlite';
import { runInTransaction } from '../config/database.js';
import { AppError } from '../middlewares/errorHandler.js';
import { parseXpConfig } from '../repositories/userRepository.js';
import {
  calculateLevelFromXp,
  calculateRankFromLevel,
} from '../utils/gamification.js';

interface ExerciseMuscleDist {
  muscle_id: number;
  muscle_name: string;
  contribution_percentage: number;
}

export interface MuscleEvolutionSummary {
  muscle_id: number;
  muscle_name: string;
  xp_gained: number;
  previous_level: number;
  new_level: number;
  previous_rank: string;
  new_rank: string;
  total_xp: number;
}

export interface FinishSummary {
  session_id: number;
  workout_name: string;
  duration_seconds: number;
  exercises_count: number;
  completed_sets_count: number;
  total_xp: number;
  new_prs: { exercise_name: string; record_type: string; value: number }[];
  unlocked_achievements: { name: string; description: string; xp_reward: number }[];
  muscles_evolved: MuscleEvolutionSummary[];
}

function distributeXpByPercentage(
  totalXp: number,
  muscles: ExerciseMuscleDist[]
): { muscle_id: number; muscle_name: string; xp: number }[] {
  if (totalXp <= 0 || muscles.length === 0) return [];
  const raw = muscles.map((m) => ({
    muscle_id: m.muscle_id,
    muscle_name: m.muscle_name,
    exact: (totalXp * m.contribution_percentage) / 100,
  }));

  const floored = raw.map((r) => ({
    ...r,
    xp: Math.floor(r.exact),
    remainder: r.exact - Math.floor(r.exact),
  }));

  let remaining = totalXp - floored.reduce((s, r) => s + r.xp, 0);
  floored.sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < floored.length && remaining > 0; i++) {
    floored[i].xp += 1;
    remaining -= 1;
  }

  return floored.filter((f) => f.xp > 0).map(({ muscle_id, muscle_name, xp }) => ({
    muscle_id,
    muscle_name,
    xp,
  }));
}

export const gamificationService = {
  recalculateUserMuscles(db: DatabaseSync, userId: number): void {
    const muscles = db
      .prepare('SELECT id FROM muscles WHERE user_id = ?')
      .all(userId) as { id: number }[];

    const sumStmt = db.prepare(
      'SELECT COALESCE(SUM(xp_amount), 0) AS total FROM xp_transactions WHERE user_id = ? AND muscle_id = ?'
    );
    const upsertStmt = db.prepare(
      `INSERT INTO muscle_progress (user_id, muscle_id, total_xp, current_level, current_rank, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, muscle_id) DO UPDATE SET
         total_xp = excluded.total_xp,
         current_level = excluded.current_level,
         current_rank = excluded.current_rank,
         updated_at = datetime('now')`
    );

    for (const m of muscles) {
      const row = sumStmt.get(userId, m.id) as { total: number };
      const safeXp = Math.max(0, Number(row?.total ?? 0));
      const level = calculateLevelFromXp(safeXp);
      const rank = calculateRankFromLevel(level);
      upsertStmt.run(userId, m.id, safeXp, level, rank);
    }
  },

  processSessionCompletion(
    userId: number,
    sessionId: number,
    durationSeconds: number,
    notes?: string
  ): FinishSummary {
    return runInTransaction((db) => {
      const session = db
        .prepare('SELECT * FROM workout_sessions WHERE id = ? AND user_id = ?')
        .get(sessionId, userId) as
        | { id: number; workout_name: string; status: string }
        | undefined;

      if (!session) {
        throw new AppError('Sessão de treino não encontrada.', 404);
      }
      if (session.status === 'completed') {
        throw new AppError('Este treino já foi finalizado (pontuação duplicada bloqueada).', 409);
      }

      // Anti-duplicity: ensure no existing XP transactions for this session
      const existingTx = db
        .prepare('SELECT COUNT(*) AS cnt FROM xp_transactions WHERE session_id = ?')
        .get(sessionId) as { cnt: number };
      if (existingTx.cnt > 0) {
        throw new AppError('XP já computado para esta sessão.', 409);
      }

      const userRow = db
        .prepare('SELECT weekly_goal, xp_config FROM users WHERE id = ?')
        .get(userId) as { weekly_goal: number; xp_config: string };
      const xpConfig = parseXpConfig(userRow.xp_config);

      // Snapshot previous muscle states
      const prevProgressRows = db
        .prepare(
          `SELECT mp.muscle_id, m.name AS muscle_name, mp.total_xp, mp.current_level, mp.current_rank
           FROM muscle_progress mp
           JOIN muscles m ON m.id = mp.muscle_id
           WHERE mp.user_id = ?`
        )
        .all(userId) as {
        muscle_id: number;
        muscle_name: string;
        total_xp: number;
        current_level: number;
        current_rank: string;
      }[];
      const prevMap = new Map(prevProgressRows.map((r) => [r.muscle_id, r]));

      // Load completed logs grouped by exercise
      const logs = db
        .prepare(
          `SELECT el.*, e.name AS exercise_name
           FROM exercise_logs el
           JOIN exercises e ON e.id = el.exercise_id
           WHERE el.session_id = ? AND el.completed = 1`
        )
        .all(sessionId) as {
        exercise_id: number;
        exercise_name: string;
        weight: number;
        repetitions: number;
      }[];

      const byExercise = new Map<
        number,
        { name: string; sets: { weight: number; repetitions: number }[] }
      >();
      for (const l of logs) {
        const entry = byExercise.get(l.exercise_id) ?? { name: l.exercise_name, sets: [] };
        entry.sets.push({ weight: Number(l.weight), repetitions: Number(l.repetitions) });
        byExercise.set(l.exercise_id, entry);
      }

      const insertTx = db.prepare(
        `INSERT INTO xp_transactions (user_id, muscle_id, session_id, source, xp_amount, description)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      const getExMuscles = db.prepare(
        `SELECT em.muscle_id, m.name AS muscle_name, em.contribution_percentage
         FROM exercise_muscles em
         JOIN muscles m ON m.id = em.muscle_id
         WHERE em.exercise_id = ?`
      );

      const sessionMuscleXp = new Map<number, { name: string; xp: number }>();
      const newPrs: { exercise_name: string; record_type: string; value: number }[] = [];

      const addMuscleXp = (
        muscleId: number,
        muscleName: string,
        amount: number,
        source: string,
        description: string
      ) => {
        if (amount <= 0) return;
        insertTx.run(userId, muscleId, sessionId, source, amount, description);
        const cur = sessionMuscleXp.get(muscleId) ?? { name: muscleName, xp: 0 };
        cur.xp += amount;
        sessionMuscleXp.set(muscleId, cur);
      };

      // 1. Exercise & Sets XP + Personal Records
      for (const [exerciseId, exData] of byExercise.entries()) {
        const muscles = getExMuscles.all(exerciseId) as unknown as ExerciseMuscleDist[];
        const exXp = exData.sets.length * xpConfig.set_xp + xpConfig.exercise_xp;
        const distributed = distributeXpByPercentage(exXp, muscles);

        for (const d of distributed) {
          addMuscleXp(
            d.muscle_id,
            d.muscle_name,
            d.xp,
            'workout_completion',
            `${exData.name} (${exData.sets.length} séries)`
          );
        }

        // Check PRs (max_weight & max_exercise_volume)
        const maxWeightSet = exData.sets.reduce(
          (best, s) => (s.weight > best.weight ? s : best),
          { weight: 0, repetitions: 0 }
        );
        const totalVolume = exData.sets.reduce((s, r) => s + r.weight * r.repetitions, 0);

        const prevMaxWeight = db
          .prepare(
            `SELECT COALESCE(MAX(value), 0) AS val FROM personal_records
             WHERE user_id = ? AND exercise_id = ? AND record_type = 'max_weight'`
          )
          .get(userId, exerciseId) as { val: number };

        if (maxWeightSet.weight > 0 && maxWeightSet.weight > prevMaxWeight.val) {
          db.prepare(
            `INSERT INTO personal_records (user_id, exercise_id, session_id, record_type, value, weight, repetitions)
             VALUES (?, ?, ?, 'max_weight', ?, ?, ?)`
          ).run(
            userId,
            exerciseId,
            sessionId,
            maxWeightSet.weight,
            maxWeightSet.weight,
            maxWeightSet.repetitions
          );
          newPrs.push({
            exercise_name: exData.name,
            record_type: 'Carga máxima',
            value: maxWeightSet.weight,
          });
          for (const d of distributeXpByPercentage(xpConfig.pr_xp, muscles)) {
            addMuscleXp(
              d.muscle_id,
              d.muscle_name,
              d.xp,
              'personal_record',
              `Recorde de carga: ${exData.name} (${maxWeightSet.weight}kg)`
            );
          }
        }

        const prevMaxVol = db
          .prepare(
            `SELECT COALESCE(MAX(value), 0) AS val FROM personal_records
             WHERE user_id = ? AND exercise_id = ? AND record_type = 'max_exercise_volume'`
          )
          .get(userId, exerciseId) as { val: number };

        if (totalVolume > 0 && totalVolume > prevMaxVol.val) {
          db.prepare(
            `INSERT INTO personal_records (user_id, exercise_id, session_id, record_type, value, weight, repetitions)
             VALUES (?, ?, ?, 'max_exercise_volume', ?, ?, ?)`
          ).run(
            userId,
            exerciseId,
            sessionId,
            totalVolume,
            maxWeightSet.weight,
            maxWeightSet.repetitions
          );
          newPrs.push({
            exercise_name: exData.name,
            record_type: 'Volume máximo',
            value: Math.round(totalVolume),
          });
        }
      }

      // 2. Workout completion bonus distributed across worked muscles
      const workedMuscles = Array.from(sessionMuscleXp.entries()).map(([id, v]) => ({
        muscle_id: id,
        muscle_name: v.name,
        xp: v.xp,
      }));
      const totalWorked = workedMuscles.reduce((s, m) => s + m.xp, 0);
      if (workedMuscles.length > 0 && xpConfig.workout_xp > 0 && totalWorked > 0) {
        const workoutDist: ExerciseMuscleDist[] = workedMuscles.map((m) => ({
          muscle_id: m.muscle_id,
          muscle_name: m.muscle_name,
          contribution_percentage: Math.round((m.xp / totalWorked) * 100),
        }));
        // Adjust rounding to 100
        const sumPct = workoutDist.reduce((s, d) => s + d.contribution_percentage, 0);
        if (workoutDist[0]) workoutDist[0].contribution_percentage += 100 - sumPct;

        for (const d of distributeXpByPercentage(xpConfig.workout_xp, workoutDist)) {
          addMuscleXp(
            d.muscle_id,
            d.muscle_name,
            d.xp,
            'workout_completion',
            `Conclusão: ${session.workout_name}`
          );
        }
      }

      // 3. Weekly goal bonus check
      const weekSessions = db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM workout_sessions
           WHERE user_id = ? AND status = 'completed'
             AND strftime('%Y-%W', finished_at) = strftime('%Y-%W', 'now')`
        )
        .get(userId) as { cnt: number };

      const weeklyGoalAlreadyAwarded = db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM xp_transactions
           WHERE user_id = ? AND source = 'weekly_goal'
             AND strftime('%Y-%W', created_at) = strftime('%Y-%W', 'now')`
        )
        .get(userId) as { cnt: number };

      if (
        weekSessions.cnt + 1 >= userRow.weekly_goal &&
        weeklyGoalAlreadyAwarded.cnt === 0 &&
        workedMuscles.length > 0 &&
        xpConfig.weekly_goal_xp > 0
      ) {
        const share = Math.max(1, Math.floor(xpConfig.weekly_goal_xp / workedMuscles.length));
        for (const m of workedMuscles) {
          addMuscleXp(
            m.muscle_id,
            m.muscle_name,
            share,
            'weekly_goal',
            'Meta semanal concluída!'
          );
        }
      }

      // Mark session completed
      const totalSessionXp = Array.from(sessionMuscleXp.values()).reduce((s, v) => s + v.xp, 0);
      db.prepare(
        `UPDATE workout_sessions
         SET status = 'completed',
             finished_at = datetime('now'),
             duration_seconds = ?,
             total_xp = ?,
             notes = COALESCE(?, notes)
         WHERE id = ? AND user_id = ?`
      ).run(Math.max(0, durationSeconds), totalSessionXp, notes ?? null, sessionId, userId);

      // Recalculate muscle progress
      this.recalculateUserMuscles(db, userId);

      // Check Achievements
      const unlockedAchievements = this.checkAndUnlockAchievements(db, userId, sessionId);

      // Build evolution summary
      const musclesEvolved: MuscleEvolutionSummary[] = [];
      for (const [muscleId, info] of sessionMuscleXp.entries()) {
        const prev = prevMap.get(muscleId);
        const updated = db
          .prepare(
            'SELECT total_xp, current_level, current_rank FROM muscle_progress WHERE user_id = ? AND muscle_id = ?'
          )
          .get(userId, muscleId) as {
          total_xp: number;
          current_level: number;
          current_rank: string;
        };

        musclesEvolved.push({
          muscle_id: muscleId,
          muscle_name: info.name,
          xp_gained: info.xp,
          previous_level: prev?.current_level ?? 1,
          new_level: updated?.current_level ?? 1,
          previous_rank: prev?.current_rank ?? 'Ferro',
          new_rank: updated?.current_rank ?? 'Ferro',
          total_xp: updated?.total_xp ?? info.xp,
        });
      }

      return {
        session_id: sessionId,
        workout_name: session.workout_name,
        duration_seconds: Math.max(0, durationSeconds),
        exercises_count: byExercise.size,
        completed_sets_count: logs.length,
        total_xp: totalSessionXp,
        new_prs: newPrs,
        unlocked_achievements: unlockedAchievements,
        muscles_evolved: musclesEvolved,
      };
    });
  },

  checkAndUnlockAchievements(
    db: DatabaseSync,
    userId: number,
    _sessionId: number
  ): { name: string; description: string; xp_reward: number }[] {
    const allAchievements = db.prepare('SELECT * FROM achievements').all() as {
      id: number;
      code: string;
      name: string;
      description: string;
      xp_reward: number;
    }[];

    const alreadyUnlocked = new Set(
      (
        db
          .prepare('SELECT achievement_id FROM user_achievements WHERE user_id = ?')
          .all(userId) as { achievement_id: number }[]
      ).map((r) => r.achievement_id)
    );

    const completedWorkouts = (
      db
        .prepare("SELECT COUNT(*) AS cnt FROM workout_sessions WHERE user_id = ? AND status = 'completed'")
        .get(userId) as { cnt: number }
    ).cnt;

    const prsCount = (
      db
        .prepare('SELECT COUNT(*) AS cnt FROM personal_records WHERE user_id = ?')
        .get(userId) as { cnt: number }
    ).cnt;

    const maxMuscleLevel = (
      db
        .prepare('SELECT COALESCE(MAX(current_level), 1) AS lvl FROM muscle_progress WHERE user_id = ?')
        .get(userId) as { lvl: number }
    ).lvl;

    const groupsTrainedWeek = (
      db
        .prepare(
          `SELECT COUNT(DISTINCT m.muscle_group_id) AS cnt
           FROM workout_sessions ws
           JOIN exercise_logs el ON el.session_id = ws.id AND el.completed = 1
           JOIN exercise_muscles em ON em.exercise_id = el.exercise_id
           JOIN muscles m ON m.id = em.muscle_id
           WHERE ws.user_id = ? AND ws.status = 'completed'
             AND strftime('%Y-%W', ws.finished_at) = strftime('%Y-%W', 'now')`
        )
        .get(userId) as { cnt: number }
    ).cnt;

    const totalGroups = (
      db.prepare('SELECT COUNT(*) AS cnt FROM muscle_groups WHERE user_id = ?').get(userId) as {
        cnt: number;
      }
    ).cnt;

    const unlockedNow: { name: string; description: string; xp_reward: number }[] = [];
    const insertUnlock = db.prepare(
      'INSERT OR IGNORE INTO user_achievements (user_id, achievement_id) VALUES (?, ?)'
    );

    for (const ach of allAchievements) {
      if (alreadyUnlocked.has(ach.id)) continue;

      let met = false;
      if (ach.code === 'FIRST_WORKOUT' && completedWorkouts >= 1) met = true;
      if (ach.code === 'TEN_WORKOUTS' && completedWorkouts >= 10) met = true;
      if (ach.code === 'FIRST_PR' && prsCount >= 1) met = true;
      if (ach.code === 'FIRST_LVL_10' && maxMuscleLevel >= 10) met = true;
      if (ach.code === 'FIRST_DIAMOND' && maxMuscleLevel >= 41) met = true;
      if (ach.code === 'ALL_GROUPS_WEEK' && totalGroups > 0 && groupsTrainedWeek >= totalGroups) {
        met = true;
      }

      if (met) {
        insertUnlock.run(userId, ach.id);
        unlockedNow.push({
          name: ach.name,
          description: ach.description,
          xp_reward: ach.xp_reward,
        });
      }
    }

    return unlockedNow;
  },
};
