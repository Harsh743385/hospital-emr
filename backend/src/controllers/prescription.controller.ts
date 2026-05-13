import { Response, NextFunction } from 'express';
import * as prescriptionService from '../services/prescription.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';
import { paramString } from '../utils/params';

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { patient_id, encounter_id, items_json } = req.body;
    if (!patient_id || !items_json) {
      throw ApiError.badRequest('patient_id and items_json are required');
    }
    if (!req.user) throw ApiError.unauthorized();

    const prescription = await prescriptionService.create({
      patient_id,
      encounter_id,
      doctor_id: req.user.userId,
      items_json,
    });
    sendSuccess(res, prescription, 201);
  } catch (err) {
    next(err);
  }
}

export async function getByPatient(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patientId = paramString(req.params.patientId);
    const prescriptions = await prescriptionService.getByPatient(patientId);
    sendSuccess(res, prescriptions);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const prescription = await prescriptionService.getById(paramString(req.params.id));
    sendSuccess(res, prescription);
  } catch (err) {
    next(err);
  }
}
