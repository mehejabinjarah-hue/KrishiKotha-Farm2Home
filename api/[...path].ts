import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createRequestId, getHeader, readJsonBody, sendError } from '../server/http.js';
import { routeApiRequest } from '../server/router.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const requestId = createRequestId();

  try {
    const rawUrl = req.url || '/api';
    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const query: Record<string, string | string[] | undefined> = {};

    for (const [k, v] of parsedUrl.searchParams.entries()) {
      const existing = query[k];
      if (existing === undefined) {
        query[k] = v;
      } else if (Array.isArray(existing)) {
        existing.push(v);
      } else {
        query[k] = [existing, v];
      }
    }

    const body =
      req.method && ['POST', 'PUT', 'PATCH'].includes(req.method.toUpperCase())
        ? await readJsonBody(req)
        : undefined;

    const forwardedFor = getHeader(req.headers, 'x-forwarded-for');
    const ip = (forwardedFor ? forwardedFor.split(',')[0] : req.socket?.remoteAddress || 'unknown').trim();

    await routeApiRequest(
      {
        method: req.method || 'GET',
        pathname: parsedUrl.pathname,
        query,
        headers: req.headers,
        body,
        ip,
        requestId,
      },
      res
    );
  } catch (err) {
    console.error(`[Vercel Entry Error reqId=${requestId}]`, err);
    sendError(res, 400, 'BAD_REQUEST', 'Malformed request.');
  }
}
