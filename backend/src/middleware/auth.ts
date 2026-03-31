import { NextFunction, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { verifyAccessToken } from '../utils/jwt';

export type AuthUser = { id: string; role: Role };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: { message: 'Missing Authorization header' } });
  const token = authHeader.replace('Bearer ', '');
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.userId, role: payload.role as Role };
    return next();
  } catch (err) {
    return res.status(401).json({ error: { message: 'Invalid or expired token' } });
  }
};

export const requireRole = (roles: Role[]) => (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) return res.status(401).json({ error: { message: 'Unauthorized' } });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: { message: 'Forbidden' } });
  }
  return next();
};

export const requireWriteAccess = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) return res.status(401).json({ error: { message: 'Unauthorized' } });
  if (req.user.role === Role.VIEWER) return res.status(403).json({ error: { message: 'Read only role' } });
  return next();
};
