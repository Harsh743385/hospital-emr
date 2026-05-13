import { Router } from 'express';
import * as patientController from '../controllers/patient.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/search', patientController.search);
router.get('/:id', patientController.getById);
router.post('/', authorize('ADMIN', 'DOCTOR', 'RECEPTIONIST'), patientController.create);
router.put('/:id', authorize('ADMIN', 'DOCTOR'), patientController.update);

export default router;
