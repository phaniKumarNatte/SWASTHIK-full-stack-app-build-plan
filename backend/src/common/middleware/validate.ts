import type { Request } from 'express';
import type { z } from 'zod';
import { AppError } from '../errors/app-error';

/** Parses one part of the request, throwing a 400 with field-level details when invalid. */
export function parseRequest<T extends z.ZodType>(
  schema: T,
  req: Request,
  part: 'body' | 'query' | 'params',
): z.infer<T> {
  const result = schema.safeParse(req[part]);
  if (!result.success) {
    throw AppError.badRequest(
      'Please check the highlighted fields',
      result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    );
  }
  return result.data;
}
