import { Router } from 'express';
import * as auditController from '../controllers/audit.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/events', auditController.create);
router.get('/events', authorize('ADMIN'), auditController.search);

export default router;
