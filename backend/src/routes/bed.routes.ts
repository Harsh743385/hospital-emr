import { Router } from 'express';
import * as bedController from '../controllers/bed.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', bedController.getAll);
router.get('/summary', bedController.getWardSummary);
router.patch('/:id/status', authorize('ADMIN'), bedController.updateStatus);

export default router;
