import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface AppRequest {
  method: string;
  pathname: string;
  query: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  ip: string;
  requestId: string;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getHeader(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string | undefined {
  const lower = name.toLowerCase();
  const val = headers[lower] ?? headers[name];
  if (Array.isArray(val)) return val[0];
  return val;
}

export function applyCorsHeaders(req: AppRequest, res: ServerResponse): void {
  const origin = getHeader(req.headers, 'origin');
  const host = getHeader(req.headers, 'x-forwarded-host') || getHeader(req.headers, 'host');

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const isSameOrigin = Boolean(host && originHost === host);
      const isLocalDev =
        originHost.startsWith('localhost:') || originHost.startsWith('127.0.0.1:');
      const allowedAppUrl = process.env.APP_URL ? new URL(process.env.APP_URL).host : null;
      const isAllowedApp = Boolean(allowedAppUrl && originHost === allowedAppUrl);

      if (isSameOrigin || isLocalDev || isAllowedApp) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      }
    } catch {
      // Ignore malformed Origin header
    }
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

export function sendOk<T>(res: ServerResponse, data: T, status = 200): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ ok: true, data }));
}

export function sendError(
  res: ServerResponse,
  status: number,
  code: string,
  message: string,
  details?: unknown
): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const payload = details ? { code, message, details } : { code, message };
  res.end(JSON.stringify({ ok: false, error: payload }));
}

const MAX_BODY_BYTES = 100 * 1024; // 100 KB limit

export async function readJsonBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (!req.body.trim()) return {};
      return JSON.parse(req.body);
    }
    return req.body;
  }

  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        reject(new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body exceeds 100 KB limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new ApiError(400, 'INVALID_JSON', 'Request body must be valid JSON.'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

export function createRequestId(): string {
  return crypto.randomUUID().slice(0, 8);
}

/**
 * Best-effort per-IP in-memory rate limiter for inquiry/public write endpoints.
 * Note: On serverless platforms, state resets across cold starts/instances;
 * this is strictly abuse-deterrence and never stores business data.
 */
const rateBucket = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): void {
  const now = Date.now();
  const entry = rateBucket.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  if (entry.count >= maxRequests) {
    throw new ApiError(
      429,
      'RATE_LIMITED',
      'Too many requests. Please wait a minute and try again.'
    );
  }
  entry.count += 1;
}
