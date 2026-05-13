import { Router } from 'express';
import * as syncController from '../controllers/sync.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/batch', syncController.batch);
router.get('/pending', syncController.getPending);

export default router;
