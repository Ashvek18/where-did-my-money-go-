import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'where-did-my-money-go-super-secret-salt-key-2026';

export interface AuthRequest extends Request {
  userId?: string;
  userEmail?: string;
  isAdmin?: boolean;
}

/**
 * Sign a payload into a secure JWT-like signed token string
 */
export function signToken(payload: { userId: string; email: string; isAdmin?: boolean }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 86400000 * 7 })).toString('base64url'); // 7 days expiration
  
  const signatureInput = `${header}.${body}`;
  const hmac = crypto.createHmac('sha256', JWT_SECRET);
  hmac.update(signatureInput);
  const signature = hmac.digest('base64url');
  
  return `${header}.${body}.${signature}`;
}

/**
 * Verify a token and extract the payload, returning null if invalid/expired
 */
export function verifyToken(token: string): { userId: string; email: string; isAdmin?: boolean } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    
    const [header, body, signature] = parts;
    const signatureInput = `${header}.${body}`;
    
    const hmac = crypto.createHmac('sha256', JWT_SECRET);
    hmac.update(signatureInput);
    const expectedSignature = hmac.digest('base64url');
    
    if (signature !== expectedSignature) {
      return null;
    }
    
    const parsedBody = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    
    // Check expiration
    if (parsedBody.exp && Date.now() > parsedBody.exp) {
      return null; // Expired
    }
    
    return {
      userId: parsedBody.userId,
      email: parsedBody.email,
      isAdmin: parsedBody.isAdmin
    };
  } catch (err) {
    return null;
  }
}

/**
 * Authentication check middleware for Express endpoints
 */
export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization token required. Please sign in.' });
  }
  
  const token = authHeader.split(' ')[1];
  const payload = verifyToken(token);
  
  if (!payload) {
    return res.status(401).json({ error: 'Session expired or token invalid. Please log in again.' });
  }
  
  // Find user to confirm actual existance
  const user = db.findUserById(payload.userId);
  if (!user) {
    return res.status(401).json({ error: 'User does not exist in store.' });
  }
  
  req.userId = payload.userId;
  req.userEmail = payload.email;
  req.isAdmin = !!user.isAdmin;
  next();
}

/**
 * Utility to verify password against a saved crypt hash
 */
export function verifyPassword(passwordPlain: string, storedHash: string): boolean {
  try {
    const [salt, hash] = storedHash.split('.');
    if (!salt || !hash) return false;
    
    const calculatedHash = crypto.pbkdf2Sync(passwordPlain, salt, 1000, 64, 'sha512').toString('hex');
    return calculatedHash === hash;
  } catch (err) {
    return false;
  }
}
