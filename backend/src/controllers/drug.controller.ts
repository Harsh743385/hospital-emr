import { Response, NextFunction } from 'express';
import * as drugService from '../services/drug.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';

export async function search(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const q = req.query.q ? String(req.query.q) : '';
    if (!q) throw ApiError.badRequest('q query param is required');

    const category = req.query.category ? String(req.query.category) : undefined;
    const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10)));

    const drugs = await drugService.search(q, category, limit);
    sendSuccess(res, drugs);
  } catch (err) {
    next(err);
  }
}
