import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { clearAuthCookie, requireAuth, setAuthCookie } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { pick } from '../utils/crud.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Wait 15 minutes and try again.' },
});

router.post('/register', authLimiter, async (req, res) => {
  const data = pick(req.body, ['name', 'email', 'password', 'interest', 'phone']);
  if (!data.password || String(data.password).length < 8) {
    throw new HttpError(400, 'Use a password with at least 8 characters.');
  }
  const user = await User.create({ ...data, role: 'user' });
  setAuthCookie(res, user);
  res.status(201).json(user);
});

router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body ?? {};
  const user = email && (await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password'));
  if (!user || !password || !(await user.comparePassword(String(password)))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  setAuthCookie(res, user);
  res.json(user);
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
});

router.get('/me', (req, res) => {
  res.json(req.user ?? null);
});

router.patch('/me', requireAuth, async (req, res) => {
  req.user.set(pick(req.body, ['name', 'interest', 'phone']));
  await req.user.save();
  res.json(req.user);
});

export default router;
