import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { authRouter } from './routes/authRoutes.js';
import { muscleRouter } from './routes/muscleRoutes.js';
import { exerciseRouter } from './routes/exerciseRoutes.js';
import { workoutRouter } from './routes/workoutRoutes.js';
import { sessionRouter } from './routes/sessionRoutes.js';
import { gamificationRouter } from './routes/gamificationRoutes.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'GymSelf API' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/muscles', muscleRouter);
  app.use('/api/exercises', exerciseRouter);
  app.use('/api/workouts', workoutRouter);
  app.use('/api/sessions', sessionRouter);
  app.use('/api/gamification', gamificationRouter);

  app.use(errorHandler);
  return app;
}
