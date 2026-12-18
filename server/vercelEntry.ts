import type { Request, Response } from 'express';
import { createApiApp } from './createApiApp.ts';

const app = createApiApp();

export default function handler(req: Request, res: Response) {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'http://localhost');

  if (parsed.searchParams.has('__vpath')) {
    const vpath = parsed.searchParams.get('__vpath') || '';
    parsed.searchParams.delete('__vpath');
    const cleanPath = vpath.replace(/^\/+/, '');
    const remainingQuery = parsed.searchParams.toString();
    req.url = `/api/${cleanPath}${remainingQuery ? `?${remainingQuery}` : ''}`;
  } else if (parsed.pathname === '/api/index' || parsed.pathname === '/api/index.mjs') {
    const matched = req.headers['x-matched-path'];
    const origPath = Array.isArray(matched) ? matched[0] : matched;
    if (
      typeof origPath === 'string' &&
      origPath.startsWith('/api/') &&
      !origPath.startsWith('/api/index')
    ) {
      const remainingQuery = parsed.searchParams.toString();
      req.url = `${origPath}${remainingQuery ? `?${remainingQuery}` : ''}`;
    }
  }

  return app(req, res);
}
