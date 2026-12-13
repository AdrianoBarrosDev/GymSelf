import { Router } from 'express';
import { authenticate, type AuthRequest } from '../middlewares/auth.js';
import { authService } from '../services/authService.js';

export const authRouter = Router();

authRouter.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  const result = authService.register(name, email, password);
  res.status(201).json(result);
});

authRouter.post('/login', (req, res) => {
  const { email, password } = req.body;
  const result = authService.login(email, password);
  res.json(result);
});

authRouter.get('/me', authenticate, (req: AuthRequest, res) => {
  const user = authService.getProfile(req.userId!);
  res.json({ user });
});

authRouter.put('/profile', authenticate, (req: AuthRequest, res) => {
  const { name, weekly_goal, xp_config } = req.body;
  const user = authService.updateProfile(req.userId!, { name, weekly_goal, xp_config });
  res.json({ user });
});
