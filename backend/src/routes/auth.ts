import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma';
import { loginSchema, refreshSchema } from '../schemas/authSchemas';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { authenticate } from '../middleware/auth';
import { env } from '../env';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (!user) return res.status(401).json({ error: { message: 'Invalid credentials' } });

    const valid = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: { message: 'Invalid credentials' } });

    const payload = { userId: user.id, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
      },
    });

    res.json({ accessToken, refreshToken, user: { id: user.id, email: user.email, role: user.role, name: user.name } });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    const existing = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!existing) return res.status(401).json({ error: { message: 'Invalid refresh token' } });

    const payload = verifyRefreshToken(refreshToken);
    const accessToken = generateAccessToken({ userId: payload.userId, role: payload.role });
    res.json({ accessToken });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const parsed = refreshSchema.safeParse(req.body);
    if (parsed.success) {
      await prisma.refreshToken.deleteMany({ where: { token: parsed.data.refreshToken } });
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, email: true, name: true, role: true } });
    res.json({ user, clientUrl: env.clientUrl });
  } catch (err) {
    next(err);
  }
});

export default router;
