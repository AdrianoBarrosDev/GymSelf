import { getDb, runInTransaction } from '../config/database.js';
import { getLevelProgress } from '../utils/gamification.js';

export interface MuscleRow {
  id: number;
  user_id: number;
  muscle_group_id: number;
  group_name: string;
  slug: string;
  name: string;
  anatomical_region: string;
  description: string;
  image: string;
  is_active: number;
  total_xp: number;
  current_level: number;
  current_rank: string;
  workouts_count: number;
}

export const muscleRepository = {
  listGroups(userId: number) {
    const db = getDb();
    return db
      .prepare(
        `SELECT mg.*, COUNT(m.id) AS muscles_count
         FROM muscle_groups mg
         LEFT JOIN muscles m ON m.muscle_group_id = mg.id AND m.is_active = 1
         WHERE mg.user_id = ?
         GROUP BY mg.id
         ORDER BY mg.id ASC`
      )
      .all(userId);
  },

  listMuscles(userId: number, includeInactive = false) {
    const db = getDb();
    const activeFilter = includeInactive ? '' : 'AND m.is_active = 1';
    const rows = db
      .prepare(
        `SELECT m.*,
                mg.name AS group_name,
                COALESCE(mp.total_xp, 0) AS total_xp,
                COALESCE(mp.current_level, 1) AS current_level,
                COALESCE(mp.current_rank, 'Ferro') AS current_rank,
                (
                  SELECT COUNT(DISTINCT ws.id)
                  FROM workout_sessions ws
                  JOIN exercise_logs el ON el.session_id = ws.id AND el.completed = 1
                  JOIN exercise_muscles em ON em.exercise_id = el.exercise_id
                  WHERE ws.user_id = m.user_id
                    AND ws.status = 'completed'
                    AND em.muscle_id = m.id
                ) AS workouts_count
         FROM muscles m
         JOIN muscle_groups mg ON mg.id = m.muscle_group_id
         LEFT JOIN muscle_progress mp ON mp.muscle_id = m.id AND mp.user_id = m.user_id
         WHERE m.user_id = ? ${activeFilter}
         ORDER BY mg.id ASC, m.id ASC`
      )
      .all(userId) as unknown as MuscleRow[];

    return rows.map((r) => ({
      ...r,
      is_active: Boolean(r.is_active),
      ...getLevelProgress(r.total_xp),
    }));
  },

  getMuscleDetail(userId: number, muscleId: number) {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT m.*,
                mg.name AS group_name,
                COALESCE(mp.total_xp, 0) AS total_xp,
                COALESCE(mp.current_level, 1) AS current_level,
                COALESCE(mp.current_rank, 'Ferro') AS current_rank
         FROM muscles m
         JOIN muscle_groups mg ON mg.id = m.muscle_group_id
         LEFT JOIN muscle_progress mp ON mp.muscle_id = m.id AND mp.user_id = m.user_id
         WHERE m.id = ? AND m.user_id = ?`
      )
      .get(muscleId, userId) as MuscleRow | undefined;

    if (!row) return null;

    const exercises = db
      .prepare(
        `SELECT e.id, e.name, e.equipment, e.exercise_type, em.contribution_percentage, em.role
         FROM exercise_muscles em
         JOIN exercises e ON e.id = em.exercise_id
         WHERE em.muscle_id = ? AND e.user_id = ? AND e.is_active = 1
         ORDER BY em.contribution_percentage DESC`
      )
      .all(muscleId, userId);

    const xpHistory = db
      .prepare(
        `SELECT xt.id, xt.xp_amount, xt.source, xt.description, xt.created_at, ws.workout_name
         FROM xp_transactions xt
         LEFT JOIN workout_sessions ws ON ws.id = xt.session_id
         WHERE xt.user_id = ? AND xt.muscle_id = ?
         ORDER BY xt.created_at DESC, xt.id DESC
         LIMIT 50`
      )
      .all(userId, muscleId);

    const loadEvolution = db
      .prepare(
        `SELECT date(ws.finished_at) AS session_date,
                MAX(el.weight) AS max_weight,
                SUM(el.weight * el.repetitions) AS total_volume
         FROM exercise_logs el
         JOIN workout_sessions ws ON ws.id = el.session_id
         JOIN exercise_muscles em ON em.exercise_id = el.exercise_id
         WHERE ws.user_id = ? AND ws.status = 'completed' AND el.completed = 1 AND em.muscle_id = ?
         GROUP BY date(ws.finished_at)
         ORDER BY session_date ASC
         LIMIT 30`
      )
      .all(userId, muscleId);

    const personalRecords = db
      .prepare(
        `SELECT pr.*, e.name AS exercise_name
         FROM personal_records pr
         JOIN exercises e ON e.id = pr.exercise_id
         JOIN exercise_muscles em ON em.exercise_id = e.id
         WHERE pr.user_id = ? AND em.muscle_id = ?
         ORDER BY pr.achieved_at DESC
         LIMIT 20`
      )
      .all(userId, muscleId);

    const workoutsCountRow = db
      .prepare(
        `SELECT COUNT(DISTINCT ws.id) AS cnt
         FROM workout_sessions ws
         JOIN exercise_logs el ON el.session_id = ws.id AND el.completed = 1
         JOIN exercise_muscles em ON em.exercise_id = el.exercise_id
         WHERE ws.user_id = ? AND ws.status = 'completed' AND em.muscle_id = ?`
      )
      .get(userId, muscleId) as { cnt: number };

    return {
      ...row,
      is_active: Boolean(row.is_active),
      workouts_count: workoutsCountRow?.cnt ?? 0,
      ...getLevelProgress(row.total_xp),
      exercises,
      xp_history: xpHistory,
      load_evolution: loadEvolution,
      personal_records: personalRecords,
    };
  },

  createMuscle(
    userId: number,
    data: {
      name: string;
      muscle_group_id: number;
      anatomical_region: string;
      description?: string;
    }
  ) {
    return runInTransaction((db) => {
      const slug = data.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-');

      const res = db
        .prepare(
          `INSERT INTO muscles (user_id, muscle_group_id, slug, name, anatomical_region, description, is_active)
           VALUES (?, ?, ?, ?, ?, ?, 1)`
        )
        .run(
          userId,
          data.muscle_group_id,
          slug,
          data.name.trim(),
          data.anatomical_region || 'front',
          data.description?.trim() || ''
        );

      const muscleId = Number(res.lastInsertRowid);
      db.prepare(
        `INSERT INTO muscle_progress (user_id, muscle_id, total_xp, current_level, current_rank)
         VALUES (?, ?, 0, 1, 'Ferro')`
      ).run(userId, muscleId);

      return muscleId;
    });
  },

  updateMuscle(
    userId: number,
    muscleId: number,
    data: {
      name?: string;
      muscle_group_id?: number;
      anatomical_region?: string;
      description?: string;
      is_active?: boolean;
    }
  ) {
    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM muscles WHERE id = ? AND user_id = ?')
      .get(muscleId, userId) as MuscleRow | undefined;

    if (!existing) return false;

    db.prepare(
      `UPDATE muscles
       SET name = ?, muscle_group_id = ?, anatomical_region = ?, description = ?, is_active = ?
       WHERE id = ? AND user_id = ?`
    ).run(
      data.name?.trim() || existing.name,
      data.muscle_group_id ?? existing.muscle_group_id,
      data.anatomical_region ?? existing.anatomical_region,
      data.description !== undefined ? data.description.trim() : existing.description,
      data.is_active !== undefined ? (data.is_active ? 1 : 0) : existing.is_active,
      muscleId,
      userId
    );
    return true;
  },
};
