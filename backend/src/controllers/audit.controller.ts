import { Request, Response, NextFunction } from 'express';
import * as auditService from '../services/audit.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const { event_type, actor_id, patient_id, entity_id, diff_json } = req.body;
    if (!event_type) throw ApiError.badRequest('event_type is required');

    const ip = req.ip || req.socket.remoteAddress || null;
    const event = await auditService.create({
      event_type, actor_id, patient_id, entity_id, diff_json, ip_address: ip,
    });
    sendSuccess(res, event, 201);
  } catch (err) {
    next(err);
  }
}

export async function search(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const event_type = req.query.event_type ? String(req.query.event_type) : undefined;
    const actor_id = req.query.actor_id ? String(req.query.actor_id) : undefined;
    const patient_id = req.query.patient_id ? String(req.query.patient_id) : undefined;
    const from = req.query.from ? String(req.query.from) : undefined;
    const to = req.query.to ? String(req.query.to) : undefined;
    const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10)));

    const result = await auditService.search({ event_type, actor_id, patient_id, from, to, page, limit });
    sendSuccess(res, result.events, 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
    });
  } catch (err) {
    next(err);
  }
}
