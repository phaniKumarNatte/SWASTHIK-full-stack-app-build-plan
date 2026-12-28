import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ForeignKeyConstraintError, UniqueConstraintError } from 'sequelize';
import { AppError } from '../errors/app-error';

function isClientHttpError(err: unknown): err is { status: number } {
  return (
    err instanceof Error &&
    'status' in err &&
    typeof err.status === 'number' &&
    err.status >= 400 &&
    err.status < 500
  );
}

function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof UniqueConstraintError) return AppError.conflict('This record already exists');
  if (err instanceof ForeignKeyConstraintError) {
    return AppError.conflict('This record is linked to other data');
  }
  // Raised by Express itself, e.g. malformed JSON or an oversized body.
  if (isClientHttpError(err)) {
    return new AppError(err.status, 'BAD_REQUEST', 'The request could not be processed');
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
}

export const notFoundHandler: RequestHandler = () => {
  throw AppError.notFound('Route not found');
};

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const appError = toAppError(err);
  if (appError.status >= 500) req.log.error({ err }, 'unhandled error');
  res.status(appError.status).json({
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details && { details: appError.details }),
      requestId: req.id,
    },
  });
};
