import type { Request, Response, NextFunction } from 'express';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
}

// Not authentication: the id only scopes stored data to one anonymous browser.
export function requireUser(req: Request, res: Response, next: NextFunction) {
  const id = req.header('x-user-id');
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return res.status(400).json({ error: 'Missing or invalid x-user-id header' });
  res.locals.userId = id;
  next();
}

export function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.header('x-user-id') ?? ''}|${req.ip}`;
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return res.status(429).json({ error: 'Too many requests' });
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  let status = 500;
  let msg = 'Internal server error';
  if (err instanceof HttpError) { status = err.status; msg = err.message; }
  else if (err?.type === 'entity.too.large') { status = 413; msg = 'Request body too large'; }
  else if (err?.type === 'entity.parse.failed') { status = 400; msg = 'Invalid JSON'; }
  else console.error(err?.message);
  res.status(status).json({ error: msg });
}

// Express 4 does not forward rejected promises to the error handler.
export const ah = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { fn(req, res).catch(next); };
