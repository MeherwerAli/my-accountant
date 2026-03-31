import jwt from 'jsonwebtoken';
import { env } from '../env';

export type JwtPayload = {
  userId: string;
  role: string;
};

export const generateAccessToken = (payload: JwtPayload) =>
  jwt.sign(payload, env.jwtSecret, { expiresIn: env.accessTokenExpires });

export const generateRefreshToken = (payload: JwtPayload) =>
  jwt.sign(payload, env.refreshSecret, { expiresIn: env.refreshTokenExpires });

export const verifyAccessToken = (token: string): JwtPayload => {
  return jwt.verify(token, env.jwtSecret) as JwtPayload;
};

export const verifyRefreshToken = (token: string): JwtPayload => {
  return jwt.verify(token, env.refreshSecret) as JwtPayload;
};
