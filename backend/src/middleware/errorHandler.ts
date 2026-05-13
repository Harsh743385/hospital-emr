import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { sendError } from '../utils/response';
import { env } from '../config/env';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return sendError(res, err.statusCode, err.message, err.details);
  }

  console.error('Unhandled error:', err);
  const message = env.isDev ? err.message : 'Internal server error';
  return sendError(res, 500, message);
}
