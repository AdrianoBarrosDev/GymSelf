import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { runInTransaction } from '../config/database.js';
import { seedUserDefaults } from '../db/seed.js';
import { AppError } from '../middlewares/errorHandler.js';
import {
  toPublicUser,
  userRepository,
  type PublicUser,
} from '../repositories/userRepository.js';
import type { XpConfig } from '../utils/gamification.js';

function signToken(userId: number): string {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: '30d' });
}

export const authService = {
  register(name: string, email: string, password: string): { token: string; user: PublicUser } {
    if (!name?.trim() || !email?.trim() || !password) {
      throw new AppError('Nome, e-mail e senha são obrigatórios.');
    }
    if (password.length < 6) {
      throw new AppError('A senha deve ter pelo menos 6 caracteres.');
    }

    const existing = userRepository.findByEmail(email.trim());
    if (existing) {
      throw new AppError('Já existe uma conta cadastrada com este e-mail.', 409);
    }

    const passwordHash = bcrypt.hashSync(password, 10);

    const createdUser = runInTransaction(() => {
      const user = userRepository.createUser(name.trim(), email.trim(), passwordHash);
      seedUserDefaults(user.id);
      return user;
    });

    return {
      token: signToken(createdUser.id),
      user: toPublicUser(createdUser),
    };
  },

  login(email: string, password: string): { token: string; user: PublicUser } {
    if (!email?.trim() || !password) {
      throw new AppError('E-mail e senha são obrigatórios.');
    }

    const user = userRepository.findByEmail(email.trim());
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      throw new AppError('E-mail ou senha inválidos.', 401);
    }

    return {
      token: signToken(user.id),
      user: toPublicUser(user),
    };
  },

  getProfile(userId: number): PublicUser {
    const user = userRepository.findById(userId);
    if (!user) {
      throw new AppError('Usuário não encontrado.', 404);
    }
    return toPublicUser(user);
  },

  updateProfile(
    userId: number,
    data: { name?: string; weekly_goal?: number; xp_config?: Partial<XpConfig> }
  ): PublicUser {
    const current = this.getProfile(userId);
    const weeklyGoal =
      data.weekly_goal !== undefined
        ? Math.max(1, Math.min(14, Number(data.weekly_goal)))
        : current.weekly_goal;

    const xpConfig: XpConfig = {
      set_xp: Math.max(0, Number(data.xp_config?.set_xp ?? current.xp_config.set_xp)),
      exercise_xp: Math.max(0, Number(data.xp_config?.exercise_xp ?? current.xp_config.exercise_xp)),
      workout_xp: Math.max(0, Number(data.xp_config?.workout_xp ?? current.xp_config.workout_xp)),
      pr_xp: Math.max(0, Number(data.xp_config?.pr_xp ?? current.xp_config.pr_xp)),
      weekly_goal_xp: Math.max(
        0,
        Number(data.xp_config?.weekly_goal_xp ?? current.xp_config.weekly_goal_xp)
      ),
    };

    const updated = userRepository.updateProfile(userId, {
      name: data.name,
      weekly_goal: weeklyGoal,
      xp_config: xpConfig,
    });
    return toPublicUser(updated);
  },
};
