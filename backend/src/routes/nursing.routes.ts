import { Router } from 'express';
import * as nursingController from '../controllers/nursing.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/notes', authorize('ADMIN', 'NURSE'), nursingController.create);
router.get('/notes', nursingController.search);

export default router;
