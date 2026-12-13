import { Router } from 'express';
import { authenticate, type AuthRequest } from '../middlewares/auth.js';
import { AppError } from '../middlewares/errorHandler.js';
import { sessionRepository } from '../repositories/sessionRepository.js';
import { gamificationService } from '../services/gamificationService.js';

export const sessionRouter = Router();

sessionRouter.use(authenticate);

sessionRouter.get('/', (req: AuthRequest, res) => {
  const sessions = sessionRepository.listHistory(req.userId!);
  res.json({ sessions });
});

sessionRouter.get('/:id', (req: AuthRequest, res) => {
  const session = sessionRepository.getSessionDetail(req.userId!, Number(req.params.id));
  if (!session) {
    throw new AppError('Sessão de treino não encontrada.', 404);
  }
  res.json({ session });
});

sessionRouter.post('/start', (req: AuthRequest, res) => {
  const { workout_id } = req.body;
  if (!workout_id) {
    throw new AppError('workout_id é obrigatório.');
  }
  const session = sessionRepository.startSession(req.userId!, Number(workout_id));
  res.status(201).json({ session });
});

sessionRouter.put('/:id/logs', (req: AuthRequest, res) => {
  const { logs } = req.body;
  if (!Array.isArray(logs)) {
    throw new AppError('Lista de séries (logs) é obrigatória.');
  }
  const session = sessionRepository.saveLogs(req.userId!, Number(req.params.id), logs);
  res.json({ session });
});

sessionRouter.post('/:id/finish', (req: AuthRequest, res) => {
  const sessionId = Number(req.params.id);
  const { duration_seconds, notes, logs } = req.body;

  if (Array.isArray(logs)) {
    sessionRepository.saveLogs(req.userId!, sessionId, logs);
  }

  const summary = gamificationService.processSessionCompletion(
    req.userId!,
    sessionId,
    Number(duration_seconds || 0),
    notes
  );
  res.json({ summary });
});

sessionRouter.delete('/:id', (req: AuthRequest, res) => {
  const ok = sessionRepository.deleteSession(req.userId!, Number(req.params.id));
  if (!ok) {
    throw new AppError('Sessão não encontrada.', 404);
  }
  res.json({ success: true });
});
