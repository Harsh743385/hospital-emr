import { Response, NextFunction } from 'express';
import * as nursingService from '../services/nursing.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { patient_id, note_text, scribble_ref_id } = req.body;
    if (!patient_id) throw ApiError.badRequest('patient_id is required');
    if (!req.user) throw ApiError.unauthorized();

    const note = await nursingService.create({
      patient_id,
      nurse_id: req.user.userId,
      note_text,
      scribble_ref_id,
    });
    sendSuccess(res, note, 201);
  } catch (err) {
    next(err);
  }
}

export async function search(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patient_id = req.query.patient_id ? String(req.query.patient_id) : undefined;
    if (!patient_id) throw ApiError.badRequest('patient_id query param is required');

    const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10)));

    const result = await nursingService.search({ patient_id, page, limit });
    sendSuccess(res, result.notes, 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
    });
  } catch (err) {
    next(err);
  }
}
