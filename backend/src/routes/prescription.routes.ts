import { Router } from 'express';
import * as prescriptionController from '../controllers/prescription.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', authorize('ADMIN', 'DOCTOR'), prescriptionController.create);
router.get('/patient/:patientId', prescriptionController.getByPatient);
router.get('/:id', prescriptionController.getById);

export default router;
