import { Router } from 'express';
import { authenticate, type AuthRequest } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { workoutRepository } from '../repositories/workoutRepository.js';

export const workoutRouter = Router();

workoutRouter.use(authenticate);

workoutRouter.get('/', (req: AuthRequest, res) => {
  const workouts = workoutRepository.list(req.userId!);
  res.json({ workouts });
});

workoutRouter.get('/:id', (req: AuthRequest, res) => {
  const workout = workoutRepository.getById(req.userId!, Number(req.params.id));
  if (!workout) {
    throw new AppError('Treino não encontrado.', 404);
  }
  res.json({ workout });
});

workoutRouter.post('/', (req: AuthRequest, res) => {
  const id = workoutRepository.create(req.userId!, req.body);
  const workout = workoutRepository.getById(req.userId!, id);
  res.status(201).json({ workout });
});

workoutRouter.put('/:id', (req: AuthRequest, res) => {
  const workoutId = Number(req.params.id);
  const ok = workoutRepository.update(req.userId!, workoutId, req.body);
  if (!ok) {
    throw new AppError('Treino não encontrado.', 404);
  }
  const workout = workoutRepository.getById(req.userId!, workoutId);
  res.json({ workout });
});

workoutRouter.delete('/:id', (req: AuthRequest, res) => {
  const ok = workoutRepository.delete(req.userId!, Number(req.params.id));
  if (!ok) {
    throw new AppError('Treino não encontrado.', 404);
  }
  res.json({ success: true });
});
