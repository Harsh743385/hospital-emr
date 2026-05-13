import { Response, NextFunction } from 'express';
import * as formService from '../services/form.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';
import { paramString } from '../utils/params';

// ── Templates ──

export async function getTemplate(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const formId = paramString(req.params.id);
    const version = req.query.version ? parseInt(String(req.query.version), 10) : undefined;
    const template = await formService.getTemplate(formId, version);
    sendSuccess(res, template);
  } catch (err) {
    next(err);
  }
}

export async function listTemplates(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const templates = await formService.listTemplates();
    sendSuccess(res, templates);
  } catch (err) {
    next(err);
  }
}

export async function upsertTemplate(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const formId = paramString(req.params.id);
    const { schema_json } = req.body;
    if (!schema_json) throw ApiError.badRequest('schema_json is required');
    const template = await formService.upsertTemplate(formId, schema_json);
    sendSuccess(res, template, 201);
  } catch (err) {
    next(err);
  }
}

// ── Instances ──

export async function createInstance(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { form_id, patient_id, admission_id, values_json } = req.body;
    if (!form_id || !patient_id) throw ApiError.badRequest('form_id and patient_id are required');
    const instance = await formService.createInstance({
      form_id,
      patient_id,
      admission_id,
      values_json,
      created_by: req.user?.userId,
    });
    sendSuccess(res, instance, 201);
  } catch (err) {
    next(err);
  }
}

export async function getInstance(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const instance = await formService.getInstance(paramString(req.params.id));
    sendSuccess(res, instance);
  } catch (err) {
    next(err);
  }
}

export async function patchInstance(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const id = paramString(req.params.id);
    const { values_json, status } = req.body;
    if (!values_json) throw ApiError.badRequest('values_json is required');
    const instance = await formService.patchInstance(id, values_json, status);
    sendSuccess(res, instance);
  } catch (err) {
    next(err);
  }
}

export async function listByPatient(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const patientId = paramString(req.params.patientId);
    const admissionId = req.query.admission_id ? String(req.query.admission_id) : undefined;
    const instances = await formService.listInstancesByPatient(patientId, admissionId);
    sendSuccess(res, instances);
  } catch (err) {
    next(err);
  }
}

// ── Locks ──

export async function acquireLock(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { form_id, duration_minutes } = req.body;
    if (!form_id) throw ApiError.badRequest('form_id is required');
    if (!req.user) throw ApiError.unauthorized();
    const lock = await formService.acquireLock(form_id, req.user.userId, duration_minutes);
    sendSuccess(res, lock);
  } catch (err) {
    next(err);
  }
}

export async function releaseLock(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { form_id } = req.body;
    if (!form_id) throw ApiError.badRequest('form_id is required');
    if (!req.user) throw ApiError.unauthorized();
    const result = await formService.releaseLock(form_id, req.user.userId);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
