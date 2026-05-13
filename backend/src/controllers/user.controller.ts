import { Response, NextFunction } from 'express';
import * as userService from '../services/user.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';
import { paramString } from '../utils/params';

export async function list(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const users = await userService.list();
    sendSuccess(res, users);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await userService.getById(paramString(req.params.id));
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

export async function create(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { username, password, role, entity_id, permissions_json } = req.body;
    if (!username || !password || !role) {
      throw ApiError.badRequest('username, password, and role are required');
    }
    const valid = ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'];
    if (!valid.includes(role)) throw ApiError.badRequest(`role must be one of: ${valid.join(', ')}`);

    const user = await userService.create({ username, password, role, entity_id, permissions_json });
    sendSuccess(res, user, 201);
  } catch (err) {
    next(err);
  }
}

export async function update(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await userService.update(paramString(req.params.id), req.body);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}
