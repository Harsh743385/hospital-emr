import { Router } from 'express';
import * as vitalsController from '../controllers/vitals.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/', authorize('ADMIN', 'NURSE', 'DOCTOR'), vitalsController.create);
router.get('/patient/:patientId', vitalsController.getByPatient);
router.get('/patient/:patientId/latest', vitalsController.getLatest);

export default router;
