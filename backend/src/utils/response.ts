import { Response } from 'express';
import { ApiResponse } from '../types';

export function sendSuccess<T>(res: Response, data: T, statusCode = 200, meta?: ApiResponse['meta']) {
  const response: ApiResponse<T> = { success: true, data };
  if (meta) response.meta = meta;
  return res.status(statusCode).json(response);
}

export function sendError(res: Response, statusCode: number, message: string, details?: unknown) {
  const response: ApiResponse = { success: false, error: message };
  if (details) response.data = details;
  return res.status(statusCode).json(response);
}
