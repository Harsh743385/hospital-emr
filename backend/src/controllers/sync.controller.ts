import { Response, NextFunction } from 'express';
import * as syncService from '../services/sync.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';

export async function batch(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      throw ApiError.badRequest('items array is required');
    }
    if (items.length > 100) {
      throw ApiError.badRequest('Maximum 100 items per batch');
    }
    const results = await syncService.processBatch(items);
    sendSuccess(res, results);
  } catch (err) {
    next(err);
  }
}

export async function getPending(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const limit = Math.min(500, Math.max(1, parseInt(String(req.query.limit ?? '100'), 10)));
    const items = await syncService.getPending(limit);
    sendSuccess(res, items);
  } catch (err) {
    next(err);
  }
}
