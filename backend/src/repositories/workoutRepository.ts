import { getDb, runInTransaction } from '../config/database.js';
import { AppError } from '../middlewares/errorHandler.js';

export interface WorkoutExerciseInput {
  exercise_id: number;
  planned_sets: number;
  planned_repetitions: number;
  rest_seconds: number;
}

export interface WorkoutInput {
  name: string;
  description?: string;
  category?: string;
  notes?: string;
  suggested_frequency?: string;
  exercises: WorkoutExerciseInput[];
}

export const workoutRepository = {
  list(userId: number) {
    const db = getDb();
    const workouts = db
      .prepare(
        `SELECT * FROM workouts
         WHERE user_id = ?
         ORDER BY updated_at DESC, id DESC`
      )
      .all(userId) as Record<string, unknown>[];

    const exStmt = db.prepare(
      `SELECT we.*, e.name AS exercise_name, e.equipment
       FROM workout_exercises we
       JOIN exercises e ON e.id = we.exercise_id
       WHERE we.workout_id = ?
       ORDER BY we.position ASC`
    );

    return workouts.map((w) => ({
      ...w,
      exercises: exStmt.all(Number(w.id)),
    }));
  },

  getById(userId: number, workoutId: number) {
    const db = getDb();
    const workout = db
      .prepare('SELECT * FROM workouts WHERE id = ? AND user_id = ?')
      .get(workoutId, userId) as
      | {
          id: number;
          user_id: number;
          name: string;
          description: string;
          category: string;
          notes: string;
          suggested_frequency: string;
        }
      | undefined;

    if (!workout) return null;

    const exercises = db
      .prepare(
        `SELECT we.*, e.name AS exercise_name, e.equipment, e.exercise_type
         FROM workout_exercises we
         JOIN exercises e ON e.id = we.exercise_id
         WHERE we.workout_id = ?
         ORDER BY we.position ASC`
      )
      .all(workoutId);

    return {
      ...workout,
      exercises,
    };
  },

  create(userId: number, data: WorkoutInput) {
    if (!data.name?.trim()) {
      throw new AppError('O nome do treino é obrigatório.');
    }

    return runInTransaction((db) => {
      const res = db
        .prepare(
          `INSERT INTO workouts (user_id, name, description, category, notes, suggested_frequency)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          userId,
          data.name.trim(),
          data.description?.trim() || '',
          data.category?.trim() || 'Hipertrofia',
          data.notes?.trim() || '',
          data.suggested_frequency?.trim() || ''
        );

      const workoutId = Number(res.lastInsertRowid);
      const insertEx = db.prepare(
        `INSERT INTO workout_exercises (workout_id, exercise_id, position, planned_sets, planned_repetitions, rest_seconds)
         VALUES (?, ?, ?, ?, ?, ?)`
      );

      (data.exercises || []).forEach((ex, index) => {
        insertEx.run(
          workoutId,
          Number(ex.exercise_id),
          index + 1,
          Math.max(1, Number(ex.planned_sets || 3)),
          Math.max(1, Number(ex.planned_repetitions || 10)),
          Math.max(0, Number(ex.rest_seconds ?? 60))
        );
      });

      return workoutId;
    });
  },

  update(userId: number, workoutId: number, data: WorkoutInput) {
    const existing = this.getById(userId, workoutId);
    if (!existing) return false;

    return runInTransaction((db) => {
      db.prepare(
        `UPDATE workouts
         SET name = ?, description = ?, category = ?, notes = ?, suggested_frequency = ?, updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      ).run(
        data.name?.trim() || String(existing.name),
        data.description !== undefined ? data.description.trim() : String(existing.description),
        data.category !== undefined ? data.category.trim() : String(existing.category),
        data.notes !== undefined ? data.notes.trim() : String(existing.notes),
        data.suggested_frequency !== undefined
          ? data.suggested_frequency.trim()
          : String(existing.suggested_frequency),
        workoutId,
        userId
      );

      if (data.exercises) {
        db.prepare('DELETE FROM workout_exercises WHERE workout_id = ?').run(workoutId);
        const insertEx = db.prepare(
          `INSERT INTO workout_exercises (workout_id, exercise_id, position, planned_sets, planned_repetitions, rest_seconds)
           VALUES (?, ?, ?, ?, ?, ?)`
        );
        data.exercises.forEach((ex, index) => {
          insertEx.run(
            workoutId,
            Number(ex.exercise_id),
            index + 1,
            Math.max(1, Number(ex.planned_sets || 3)),
            Math.max(1, Number(ex.planned_repetitions || 10)),
            Math.max(0, Number(ex.rest_seconds ?? 60))
          );
        });
      }

      return true;
    });
  },

  delete(userId: number, workoutId: number) {
    const db = getDb();
    const res = db
      .prepare('DELETE FROM workouts WHERE id = ? AND user_id = ?')
      .run(workoutId, userId);
    return res.changes > 0;
  },
};
