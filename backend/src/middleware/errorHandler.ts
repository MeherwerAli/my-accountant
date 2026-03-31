import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

type ApiError = Error & { status?: number; details?: unknown };

export const errorHandler = (err: ApiError, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: { message: 'Validation failed', details: err.errors } });
  }
  const status = err.status || 500;
  const message = err.message || 'Unexpected error';
  return res.status(status).json({ error: { message, details: err.details } });
};
