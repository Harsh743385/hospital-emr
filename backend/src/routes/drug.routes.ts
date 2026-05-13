import { Router } from 'express';
import * as drugController from '../controllers/drug.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/search', drugController.search);

export default router;
