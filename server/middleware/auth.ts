import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AdminJwtPayload {
  id: number;
  email: string;
  name: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AdminJwtPayload;
    }
  }
}

export function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'naidu-gari-dev-jwt-secret-change-in-prod';
}

export function signAdminToken(payload: AdminJwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const cookieToken = req.cookies?.ng_admin_token as string | undefined;
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const token = cookieToken || bearerToken;

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in to Admin Dashboard.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AdminJwtPayload;
    req.admin = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired admin session. Please log in again.' });
  }
}
