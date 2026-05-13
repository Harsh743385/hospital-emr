import { Response, NextFunction } from 'express';
import * as patientService from '../services/patient.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';
import { paramString } from '../utils/params';

export async function search(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const q = req.query.q ? String(req.query.q) : undefined;
    const mrn = req.query.mrn ? String(req.query.mrn) : undefined;
    const phone = req.query.phone ? String(req.query.phone) : undefined;
    const page = Math.max(1, parseInt(String(req.query.page ?? '1'), 10));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '20'), 10)));

    const result = await patientService.search({ q, mrn, phone, page, limit });
    sendSuccess(res, result.patients, 200, {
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
    const patient = await patientService.getById(paramString(req.params.id));
    sendSuccess(res, patient);
  } catch (err) {
    next(err);
  }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { mrn, name, dob, gender, phone, address_json, abha_id } = req.body;
    if (!mrn || !name) {
      throw ApiError.badRequest('MRN and name are required');
    }
    const patient = await patientService.create({ mrn, name, dob, gender, phone, address_json, abha_id });
    sendSuccess(res, patient, 201);
  } catch (err) {
    next(err);
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patient = await patientService.update(paramString(req.params.id), req.body);
    sendSuccess(res, patient);
  } catch (err) {
    next(err);
  }
}
