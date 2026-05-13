import { Response, NextFunction } from 'express';
import * as vitalsService from '../services/vitals.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';
import { paramString } from '../utils/params';

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { patient_id, bp_sys, bp_dia, pulse, temp, spo2, weight, height } = req.body;
    if (!patient_id) throw ApiError.badRequest('patient_id is required');

    const vitals = await vitalsService.create({
      patient_id,
      recorded_by: req.user?.userId,
      bp_sys, bp_dia, pulse, temp, spo2, weight, height,
    });
    sendSuccess(res, vitals, 201);
  } catch (err) {
    next(err);
  }
}

export async function getByPatient(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patientId = paramString(req.params.patientId);
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit ?? '50'), 10)));
    const vitals = await vitalsService.getByPatient(patientId, limit);
    sendSuccess(res, vitals);
  } catch (err) {
    next(err);
  }
}

export async function getLatest(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patientId = paramString(req.params.patientId);
    const vitals = await vitalsService.getLatest(patientId);
    sendSuccess(res, vitals);
  } catch (err) {
    next(err);
  }
}
