import { Router } from 'express';
import { authenticate, type AuthRequest } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { exerciseRepository } from '../repositories/exerciseRepository.js';

export const exerciseRouter = Router();

exerciseRouter.use(authenticate);

exerciseRouter.get('/', (req: AuthRequest, res) => {
  const includeInactive = req.query.includeInactive === 'true';
  const exercises = exerciseRepository.list(req.userId!, includeInactive);
  res.json({ exercises });
});

exerciseRouter.get('/:id', (req: AuthRequest, res) => {
  const exercise = exerciseRepository.getById(req.userId!, Number(req.params.id));
  if (!exercise) {
    throw new AppError('Exercício não encontrado.', 404);
  }
  res.json({ exercise });
});

exerciseRouter.post('/', (req: AuthRequest, res) => {
  const id = exerciseRepository.create(req.userId!, req.body);
  const exercise = exerciseRepository.getById(req.userId!, id);
  res.status(201).json({ exercise });
});

exerciseRouter.put('/:id', (req: AuthRequest, res) => {
  const exerciseId = Number(req.params.id);
  const ok = exerciseRepository.update(req.userId!, exerciseId, req.body);
  if (!ok) {
    throw new AppError('Exercício não encontrado.', 404);
  }
  const exercise = exerciseRepository.getById(req.userId!, exerciseId);
  res.json({ exercise });
});

exerciseRouter.patch('/:id/status', (req: AuthRequest, res) => {
  const exerciseId = Number(req.params.id);
  const ok = exerciseRepository.update(req.userId!, exerciseId, {
    is_active: Boolean(req.body.is_active),
  });
  if (!ok) {
    throw new AppError('Exercício não encontrado.', 404);
  }
  const exercise = exerciseRepository.getById(req.userId!, exerciseId);
  res.json({ exercise });
});
