import { Response, NextFunction } from 'express';
import * as admissionService from '../services/admission.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';
import { paramString } from '../utils/params';

export async function search(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const status = req.query.status ? String(req.query.status) : undefined;
    const type = req.query.type ? String(req.query.type) : undefined;
    const doctor_id = req.query.doctor_id ? String(req.query.doctor_id) : undefined;
    const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10)));

    const result = await admissionService.search({ status, type, doctor_id, page, limit });
    sendSuccess(res, result.admissions, 200, {
      page: result.page,
      limit: result.limit,
      total: result.total,
    });
  } catch (err) {
    next(err);
  }
}

export async function getById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const admission = await admissionService.getById(paramString(req.params.id));
    sendSuccess(res, admission);
  } catch (err) {
    next(err);
  }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { patient_id, bed_id, doctor_id, type } = req.body;
    if (!patient_id || !type) {
      throw ApiError.badRequest('patient_id and type are required');
    }
    if (!['IPD', 'OPD'].includes(type)) {
      throw ApiError.badRequest('type must be IPD or OPD');
    }
    const admission = await admissionService.create({ patient_id, bed_id, doctor_id, type });
    sendSuccess(res, admission, 201);
  } catch (err) {
    next(err);
  }
}

export async function discharge(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const admission = await admissionService.discharge(paramString(req.params.id));
    sendSuccess(res, admission);
  } catch (err) {
    next(err);
  }
}
