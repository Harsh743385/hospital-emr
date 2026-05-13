import { Router } from 'express';
import * as scribbleController from '../controllers/scribble.controller';
import { authenticate, authorize } from '../middleware/auth';
import { scribbleUpload } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.post(
  '/addScribbleImageMultipage',
  authorize('ADMIN', 'DOCTOR', 'NURSE'),
  scribbleUpload.array('images', 10),
  scribbleController.addMultipage
);

router.get('/form-instance/:formInstanceId', scribbleController.getByFormInstance);
router.get('/:id', scribbleController.getById);

export default router;
