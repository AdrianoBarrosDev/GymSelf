import { Router } from 'express';
import { authenticate, type AuthRequest } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { muscleRepository } from '../repositories/muscleRepository.js';

export const muscleRouter = Router();

muscleRouter.use(authenticate);

muscleRouter.get('/groups', (req: AuthRequest, res) => {
  const groups = muscleRepository.listGroups(req.userId!);
  res.json({ groups });
});

muscleRouter.get('/', (req: AuthRequest, res) => {
  const includeInactive = req.query.includeInactive === 'true';
  const muscles = muscleRepository.listMuscles(req.userId!, includeInactive);
  res.json({ muscles });
});

muscleRouter.get('/:id', (req: AuthRequest, res) => {
  const muscleId = Number(req.params.id);
  const muscle = muscleRepository.getMuscleDetail(req.userId!, muscleId);
  if (!muscle) {
    throw new AppError('Músculo não encontrado.', 404);
  }
  res.json({ muscle });
});

muscleRouter.post('/', (req: AuthRequest, res) => {
  const { name, muscle_group_id, anatomical_region, description } = req.body;
  if (!name?.trim() || !muscle_group_id) {
    throw new AppError('Nome e grupo muscular são obrigatórios.');
  }
  const id = muscleRepository.createMuscle(req.userId!, {
    name,
    muscle_group_id: Number(muscle_group_id),
    anatomical_region: anatomical_region || 'front',
    description,
  });
  const muscle = muscleRepository.getMuscleDetail(req.userId!, id);
  res.status(201).json({ muscle });
});

muscleRouter.put('/:id', (req: AuthRequest, res) => {
  const muscleId = Number(req.params.id);
  const ok = muscleRepository.updateMuscle(req.userId!, muscleId, req.body);
  if (!ok) {
    throw new AppError('Músculo não encontrado.', 404);
  }
  const muscle = muscleRepository.getMuscleDetail(req.userId!, muscleId);
  res.json({ muscle });
});

muscleRouter.patch('/:id/status', (req: AuthRequest, res) => {
  const muscleId = Number(req.params.id);
  const { is_active } = req.body;
  const ok = muscleRepository.updateMuscle(req.userId!, muscleId, {
    is_active: Boolean(is_active),
  });
  if (!ok) {
    throw new AppError('Músculo não encontrado.', 404);
  }
  const muscle = muscleRepository.getMuscleDetail(req.userId!, muscleId);
  res.json({ muscle });
});
