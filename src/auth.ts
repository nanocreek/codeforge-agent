/**
 * Authentication middleware for CodeForge management endpoints
 *
 * Protects /onboard and /lite endpoints with password authentication
 */

import type { Request, Response, NextFunction } from 'express';

export function createAuthMiddleware(password: string) {
  if (!password) {
    console.error('ERROR: SETUP_PASSWORD environment variable is required');
    console.error('Generate one with: openssl rand -hex 24');
    process.exit(1);
  }

  return (req: Request, res: Response, next: NextFunction) => {
    // Check Authorization header (Bearer token)
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const [type, token] = authHeader.split(' ');
      if (type === 'Bearer' && token === password) {
        return next();
      }
    }

    // Check query parameter (for browser access)
    if (req.query.password === password) {
      res.cookie('codeforge_auth', password, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });
      return next();
    }

    // Check cookie (for subsequent requests after login)
    if (req.cookies && req.cookies.codeforge_auth === password) {
      return next();
    }

    // For browser requests: redirect to /login
    const acceptsHtml = (req.headers.accept || '').includes('text/html');
    if (acceptsHtml) {
      const redirectTo = encodeURIComponent(req.originalUrl);
      return res.redirect(`/login?redirect=${redirectTo}`);
    }

    res.status(401).json({ error: 'Authentication required' });
  };
}
