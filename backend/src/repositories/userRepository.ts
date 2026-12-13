import { getDb } from '../config/database.js';
import { DEFAULT_XP_CONFIG, type XpConfig } from '../utils/gamification.js';

export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  weekly_goal: number;
  xp_config: string;
  created_at: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  weekly_goal: number;
  xp_config: XpConfig;
  created_at: string;
}

export function parseXpConfig(raw: string): XpConfig {
  try {
    const parsed = JSON.parse(raw) as Partial<XpConfig>;
    return {
      set_xp: Number(parsed.set_xp ?? DEFAULT_XP_CONFIG.set_xp),
      exercise_xp: Number(parsed.exercise_xp ?? DEFAULT_XP_CONFIG.exercise_xp),
      workout_xp: Number(parsed.workout_xp ?? DEFAULT_XP_CONFIG.workout_xp),
      pr_xp: Number(parsed.pr_xp ?? DEFAULT_XP_CONFIG.pr_xp),
      weekly_goal_xp: Number(parsed.weekly_goal_xp ?? DEFAULT_XP_CONFIG.weekly_goal_xp),
    };
  } catch {
    return { ...DEFAULT_XP_CONFIG };
  }
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.email ? row.name : row.name,
    email: row.email,
    weekly_goal: row.weekly_goal,
    xp_config: parseXpConfig(row.xp_config),
    created_at: row.created_at,
  };
}

export const userRepository = {
  findByEmail(email: string): UserRow | undefined {
    const db = getDb();
    return db
      .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
      .get(email) as UserRow | undefined;
  },

  findById(id: number): UserRow | undefined {
    const db = getDb();
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
  },

  createUser(name: string, email: string, passwordHash: string): UserRow {
    const db = getDb();
    const res = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email.toLowerCase().trim(), passwordHash);
    const created = this.findById(Number(res.lastInsertRowid));
    if (!created) {
      throw new Error('Falha ao criar usuário.');
    }
    return created;
  },

  updateProfile(
    userId: number,
    data: { name?: string; weekly_goal?: number; xp_config?: XpConfig }
  ): UserRow {
    const existing = this.findById(userId);
    if (!existing) {
      throw new Error('Usuário não encontrado.');
    }
    const nextName = data.name?.trim() || existing.name;
    const nextGoal = data.weekly_goal ?? existing.weekly_goal;
    const nextConfig = data.xp_config
      ? JSON.stringify(data.xp_config)
      : existing.xp_config;

    const db = getDb();
    db.prepare(
      'UPDATE users SET name = ?, weekly_goal = ?, xp_config = ? WHERE id = ?'
    ).run(nextName, nextGoal, nextConfig, userId);

    return this.findById(userId)!;
  },
};
