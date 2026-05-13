import { Router } from 'express';
import * as admissionController from '../controllers/admission.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', admissionController.search);
router.get('/:id', admissionController.getById);
router.post('/', authorize('ADMIN', 'DOCTOR', 'RECEPTIONIST'), admissionController.create);
router.post('/:id/discharge', authorize('ADMIN', 'DOCTOR'), admissionController.discharge);

export default router;
