import { NextFunction, Request, Response } from 'express';

const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const UNSANITIZED_FIELDS = new Set(['password']);

function isUnsafeKey(key: string): boolean {
  return key.startsWith('$') || key.includes('.') || PROTOTYPE_KEYS.has(key);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === '[object Object]';
}

function sanitizeString(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/\bon\w+\s*=/gi, '');
}

function deepSanitize(target: unknown, field?: string): unknown {
  if (typeof target === 'string') {
    return field && UNSANITIZED_FIELDS.has(field)
      ? target
      : sanitizeString(target);
  }

  if (Array.isArray(target)) {
    return target.map((item) => deepSanitize(item, field));
  }

  if (isPlainObject(target)) {
    const sanitized: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(target)) {
      if (isUnsafeKey(key)) {
        continue;
      }

      sanitized[key] = deepSanitize(value, key);
    }

    return sanitized;
  }

  return target;
}

export function sanitizeRequest(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (req.body !== undefined) {
    req.body = deepSanitize(req.body);
  }

  // No Express 5, req.query é um getter: precisa ser redefinido, não reatribuído
  Object.defineProperty(req, 'query', {
    value: deepSanitize(req.query),
    writable: true,
    enumerable: true,
    configurable: true,
  });

  next();
}
