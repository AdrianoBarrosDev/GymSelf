import { getDb, runInTransaction } from '../config/database.js';
import { AppError } from '../middlewares/errorHandler.js';
import { gamificationService } from '../services/gamificationService.js';

export interface LogSetInput {
  exercise_id: number;
  set_number: number;
  weight: number;
  repetitions: number;
  completed: boolean;
  notes?: string;
}

export const sessionRepository = {
  startSession(userId: number, workoutId: number) {
    const db = getDb();
    const workout = db
      .prepare('SELECT * FROM workouts WHERE id = ? AND user_id = ?')
      .get(workoutId, userId) as { id: number; name: string } | undefined;

    if (!workout) {
      throw new AppError('Treino não encontrado.', 404);
    }

    const plannedExercises = db
      .prepare(
        `SELECT we.*, e.name AS exercise_name, e.equipment
         FROM workout_exercises we
         JOIN exercises e ON e.id = we.exercise_id
         WHERE we.workout_id = ?
         ORDER BY we.position ASC`
      )
      .all(workoutId) as {
      exercise_id: number;
      exercise_name: string;
      equipment: string;
      planned_sets: number;
      planned_repetitions: number;
      rest_seconds: number;
    }[];

    return runInTransaction((txDb) => {
      const res = txDb
        .prepare(
          `INSERT INTO workout_sessions (user_id, workout_id, workout_name, status)
           VALUES (?, ?, ?, 'in_progress')`
        )
        .run(userId, workoutId, workout.name);

      const sessionId = Number(res.lastInsertRowid);
      const insertLog = txDb.prepare(
        `INSERT INTO exercise_logs (session_id, exercise_id, weight, repetitions, set_number, completed)
         VALUES (?, ?, 0, ?, ?, 0)`
      );

      // Pre-populate sets with last recorded weight if available
      const lastWeightStmt = txDb.prepare(
        `SELECT el.weight FROM exercise_logs el
         JOIN workout_sessions ws ON ws.id = el.session_id
         WHERE ws.user_id = ? AND el.exercise_id = ? AND el.completed = 1
         ORDER BY el.created_at DESC LIMIT 1`
      );

      for (const ex of plannedExercises) {
        const last = lastWeightStmt.get(userId, ex.exercise_id) as { weight: number } | undefined;
        const defaultWeight = last?.weight ?? 0;

        for (let s = 1; s <= ex.planned_sets; s++) {
          txDb
            .prepare(
              `INSERT INTO exercise_logs (session_id, exercise_id, weight, repetitions, set_number, completed)
               VALUES (?, ?, ?, ?, ?, 0)`
            )
            .run(sessionId, ex.exercise_id, defaultWeight, ex.planned_repetitions, s);
        }
      }

      // Suppress unused variable warning if needed
      void insertLog;

      return this.getSessionDetail(userId, sessionId);
    });
  },

  getSessionDetail(userId: number, sessionId: number) {
    const db = getDb();
    const session = db
      .prepare('SELECT * FROM workout_sessions WHERE id = ? AND user_id = ?')
      .get(sessionId, userId) as Record<string, unknown> | undefined;

    if (!session) return null;

    const logs = db
      .prepare(
        `SELECT el.*, e.name AS exercise_name, e.equipment,
                COALESCE(we.rest_seconds, 60) AS rest_seconds
         FROM exercise_logs el
         JOIN exercises e ON e.id = el.exercise_id
         LEFT JOIN workout_exercises we ON we.workout_id = ? AND we.exercise_id = el.exercise_id
         WHERE el.session_id = ?
         ORDER BY COALESCE(we.position, 999) ASC, el.exercise_id ASC, el.set_number ASC`
      )
      .all(session.workout_id ? Number(session.workout_id) : -1, sessionId) as Record<
      string,
      unknown
    >[];

    return {
      ...session,
      logs: logs.map((l) => ({
        ...l,
        completed: Boolean(l.completed),
      })),
    };
  },

  saveLogs(userId: number, sessionId: number, logs: LogSetInput[]) {
    const db = getDb();
    const session = db
      .prepare('SELECT * FROM workout_sessions WHERE id = ? AND user_id = ?')
      .get(sessionId, userId) as { id: number; status: string } | undefined;

    if (!session) {
      throw new AppError('Sessão não encontrada.', 404);
    }

    runInTransaction((txDb) => {
      txDb.prepare('DELETE FROM exercise_logs WHERE session_id = ?').run(sessionId);
      const insert = txDb.prepare(
        `INSERT INTO exercise_logs (session_id, exercise_id, weight, repetitions, set_number, completed, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      for (const l of logs) {
        insert.run(
          sessionId,
          Number(l.exercise_id),
          Math.max(0, Number(l.weight || 0)),
          Math.max(0, Number(l.repetitions || 0)),
          Math.max(1, Number(l.set_number || 1)),
          l.completed ? 1 : 0,
          l.notes?.trim() || ''
        );
      }

      // If editing a completed session, log an adjustment & recalculate muscle XP
      if (session.status === 'completed') {
        gamificationService.recalculateUserMuscles(txDb, userId);
      }
    });

    return this.getSessionDetail(userId, sessionId);
  },

  listHistory(userId: number) {
    const db = getDb();
    const sessions = db
      .prepare(
        `SELECT ws.*,
                (SELECT COUNT(*) FROM exercise_logs el WHERE el.session_id = ws.id AND el.completed = 1) AS completed_sets,
                (SELECT COUNT(DISTINCT el.exercise_id) FROM exercise_logs el WHERE el.session_id = ws.id AND el.completed = 1) AS exercises_count
         FROM workout_sessions ws
         WHERE ws.user_id = ? AND ws.status = 'completed'
         ORDER BY ws.finished_at DESC, ws.id DESC`
      )
      .all(userId) as Record<string, unknown>[];

    const musclesStmt = db.prepare(
      `SELECT DISTINCT m.id, m.name
       FROM exercise_logs el
       JOIN exercise_muscles em ON em.exercise_id = el.exercise_id
       JOIN muscles m ON m.id = em.muscle_id
       WHERE el.session_id = ? AND el.completed = 1`
    );

    return sessions.map((s) => ({
      ...s,
      muscles: musclesStmt.all(Number(s.id)),
    }));
  },

  deleteSession(userId: number, sessionId: number) {
    return runInTransaction((db) => {
      const res = db
        .prepare('DELETE FROM workout_sessions WHERE id = ? AND user_id = ?')
        .run(sessionId, userId);
      if (res.changes === 0) return false;
      gamificationService.recalculateUserMuscles(db, userId);
      return true;
    });
  },
};
