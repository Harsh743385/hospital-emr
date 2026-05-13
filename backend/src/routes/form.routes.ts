import { Router } from 'express';
import * as formController from '../controllers/form.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Templates
router.get('/templates', formController.listTemplates);
router.get('/template/:id', formController.getTemplate);
router.post('/template/:id', authorize('ADMIN'), formController.upsertTemplate);

// Instances
router.post('/instance', authorize('ADMIN', 'DOCTOR', 'NURSE'), formController.createInstance);
router.get('/instance/:id', formController.getInstance);
router.patch('/instance/:id', authorize('ADMIN', 'DOCTOR', 'NURSE'), formController.patchInstance);
router.get('/patient/:patientId/instances', formController.listByPatient);

export default router;
