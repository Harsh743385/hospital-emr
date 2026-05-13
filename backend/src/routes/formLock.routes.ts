import { Router } from 'express';
import * as formController from '../controllers/form.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/acquire', formController.acquireLock);
router.delete('/release', formController.releaseLock);

export default router;
