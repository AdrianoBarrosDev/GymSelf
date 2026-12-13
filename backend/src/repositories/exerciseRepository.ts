import { getDb, runInTransaction } from '../config/database.js';
import { AppError } from '../middlewares/errorHandler.js';

export interface ExerciseMuscleInput {
  muscle_id: number;
  contribution_percentage: number;
  role: 'primary' | 'secondary';
}

export interface ExerciseInput {
  name: string;
  description?: string;
  equipment?: string;
  exercise_type?: string;
  instructions?: string;
  image?: string;
  video_url?: string;
  muscles: ExerciseMuscleInput[];
}

function validateMusclesDistribution(muscles: ExerciseMuscleInput[]) {
  if (!Array.isArray(muscles) || muscles.length === 0) {
    throw new AppError('Selecione pelo menos um músculo para o exercício.');
  }
  const hasPrimary = muscles.some((m) => m.role === 'primary');
  if (!hasPrimary) {
    throw new AppError('O exercício deve possuir pelo menos um músculo principal.');
  }
  const total = muscles.reduce((sum, m) => sum + Number(m.contribution_percentage || 0), 0);
  if (total !== 100) {
    throw new AppError(`A soma dos percentuais de XP deve ser 100% (atual: ${total}%).`);
  }
}

export const exerciseRepository = {
  list(userId: number, includeInactive = false) {
    const db = getDb();
    const filter = includeInactive ? '' : 'AND e.is_active = 1';
    const exercises = db
      .prepare(
        `SELECT * FROM exercises e
         WHERE e.user_id = ? ${filter}
         ORDER BY e.name ASC`
      )
      .all(userId) as Record<string, unknown>[];

    const muscleStmt = db.prepare(
      `SELECT em.muscle_id, em.contribution_percentage, em.role, m.name AS muscle_name, mg.name AS group_name
       FROM exercise_muscles em
       JOIN muscles m ON m.id = em.muscle_id
       JOIN muscle_groups mg ON mg.id = m.muscle_group_id
       WHERE em.exercise_id = ?
       ORDER BY em.role ASC, em.contribution_percentage DESC`
    );

    return exercises.map((ex) => ({
      ...ex,
      is_active: Boolean(ex.is_active),
      muscles: muscleStmt.all(Number(ex.id)),
    }));
  },

  getById(userId: number, exerciseId: number) {
    const db = getDb();
    const ex = db
      .prepare('SELECT * FROM exercises WHERE id = ? AND user_id = ?')
      .get(exerciseId, userId) as
      | {
          id: number;
          user_id: number;
          name: string;
          description: string;
          equipment: string;
          exercise_type: string;
          instructions: string;
          image: string;
          video_url: string;
          is_active: number;
        }
      | undefined;
    if (!ex) return null;

    const muscles = db
      .prepare(
        `SELECT em.muscle_id, em.contribution_percentage, em.role, m.name AS muscle_name, mg.name AS group_name
         FROM exercise_muscles em
         JOIN muscles m ON m.id = em.muscle_id
         JOIN muscle_groups mg ON mg.id = m.muscle_group_id
         WHERE em.exercise_id = ?
         ORDER BY em.role ASC, em.contribution_percentage DESC`
      )
      .all(exerciseId);

    return {
      ...ex,
      is_active: Boolean(ex.is_active),
      muscles,
    };
  },

  create(userId: number, data: ExerciseInput) {
    if (!data.name?.trim()) {
      throw new AppError('O nome do exercício é obrigatório.');
    }
    validateMusclesDistribution(data.muscles);

    return runInTransaction((db) => {
      const res = db
        .prepare(
          `INSERT INTO exercises (user_id, name, description, equipment, exercise_type, instructions, image, video_url, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
        )
        .run(
          userId,
          data.name.trim(),
          data.description?.trim() || '',
          data.equipment?.trim() || '',
          data.exercise_type || 'Composto',
          data.instructions?.trim() || '',
          data.image?.trim() || '',
          data.video_url?.trim() || ''
        );

      const exerciseId = Number(res.lastInsertRowid);
      const insertLink = db.prepare(
        `INSERT INTO exercise_muscles (exercise_id, muscle_id, contribution_percentage, role)
         VALUES (?, ?, ?, ?)`
      );
      for (const m of data.muscles) {
        insertLink.run(exerciseId, Number(m.muscle_id), Number(m.contribution_percentage), m.role);
      }
      return exerciseId;
    });
  },

  update(userId: number, exerciseId: number, data: Partial<ExerciseInput> & { is_active?: boolean }) {
    const existing = this.getById(userId, exerciseId);
    if (!existing) return false;

    if (data.muscles) {
      validateMusclesDistribution(data.muscles);
    }

    return runInTransaction((db) => {
      db.prepare(
        `UPDATE exercises
         SET name = ?, description = ?, equipment = ?, exercise_type = ?, instructions = ?,
             image = ?, video_url = ?, is_active = ?, updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`
      ).run(
        data.name?.trim() || String(existing.name),
        data.description !== undefined ? data.description.trim() : String(existing.description),
        data.equipment !== undefined ? data.equipment.trim() : String(existing.equipment),
        data.exercise_type ?? String(existing.exercise_type),
        data.instructions !== undefined ? data.instructions.trim() : String(existing.instructions),
        data.image !== undefined ? data.image.trim() : String(existing.image),
        data.video_url !== undefined ? data.video_url.trim() : String(existing.video_url),
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : existing.is_active ? 1 : 0,
        exerciseId,
        userId
      );

      if (data.muscles) {
        db.prepare('DELETE FROM exercise_muscles WHERE exercise_id = ?').run(exerciseId);
        const insertLink = db.prepare(
          `INSERT INTO exercise_muscles (exercise_id, muscle_id, contribution_percentage, role)
           VALUES (?, ?, ?, ?)`
        );
        for (const m of data.muscles) {
          insertLink.run(
            exerciseId,
            Number(m.muscle_id),
            Number(m.contribution_percentage),
            m.role
          );
        }
      }
      return true;
    });
  },
};
