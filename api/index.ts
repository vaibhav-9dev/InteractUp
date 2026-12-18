import type { Request, Response } from 'express';
import { createApiApp } from '../server/createApiApp.ts';

const app = createApiApp();

export default function handler(req: Request, res: Response) {
  if (req.url && req.url.startsWith('/api/index')) {
    const matched = req.headers['x-matched-path'];
    const origUrl = Array.isArray(matched) ? matched[0] : matched;
    if (typeof origUrl === 'string' && origUrl.startsWith('/api/')) {
      req.url = origUrl;
    }
  }
  return app(req, res);
}
