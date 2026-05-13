import { Response, NextFunction } from 'express';
import * as scribbleService from '../services/scribble.service';
import { AuthRequest } from '../types';
import { ApiError } from '../utils/ApiError';
import { sendSuccess } from '../utils/response';
import { paramString } from '../utils/params';

export async function addMultipage(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { form_instance_id, drawing_data } = req.body;
    if (!form_instance_id) throw ApiError.badRequest('form_instance_id is required');

    const files = req.files as Express.Multer.File[] | undefined;
    if (!files || files.length === 0) {
      throw ApiError.badRequest('At least one image file is required');
    }

    let drawingDataParsed: Record<string, unknown>[] = [];
    if (drawing_data) {
      try {
        drawingDataParsed = typeof drawing_data === 'string' ? JSON.parse(drawing_data) : drawing_data;
      } catch {
        drawingDataParsed = [];
      }
    }

    const pages = files.map((file, index) => ({
      page_no: index + 1,
      png_url: `/uploads/scribbles/${file.filename}`,
      drawing_data_json: drawingDataParsed[index] || undefined,
    }));

    const result = await scribbleService.addMultipage(form_instance_id, pages);
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
}

export async function getByFormInstance(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const formInstanceId = paramString(req.params.formInstanceId);
    const images = await scribbleService.getByFormInstance(formInstanceId);
    sendSuccess(res, images);
  } catch (err) {
    next(err);
  }
}

export async function getById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const image = await scribbleService.getById(paramString(req.params.id));
    sendSuccess(res, image);
  } catch (err) {
    next(err);
  }
}
