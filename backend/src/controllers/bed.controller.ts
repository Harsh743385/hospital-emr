import { Response, NextFunction } from 'express';
import * as bedService from '../services/bed.service';
import { AuthRequest } from '../types';
import { sendSuccess } from '../utils/response';

export async function getAll(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const ward = req.query.ward ? String(req.query.ward) : undefined;
    const status = req.query.status ? String(req.query.status) : undefined;
    const beds = await bedService.getAll(ward, status);
    sendSuccess(res, beds);
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const bed = await bedService.updateStatus(id, req.body.status);
    sendSuccess(res, bed);
  } catch (err) {
    next(err);
  }
}

export async function getWardSummary(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const summary = await bedService.getWardSummary();
    sendSuccess(res, summary);
  } catch (err) {
    next(err);
  }
}
