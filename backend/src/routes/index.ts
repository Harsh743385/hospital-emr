import { Router } from 'express';
import authRoutes from './auth.routes';
import patientRoutes from './patient.routes';
import admissionRoutes from './admission.routes';
import bedRoutes from './bed.routes';
import formRoutes from './form.routes';
import formLockRoutes from './formLock.routes';
import scribbleRoutes from './scribble.routes';
import nursingRoutes from './nursing.routes';
import vitalsRoutes from './vitals.routes';
import prescriptionRoutes from './prescription.routes';
import drugRoutes from './drug.routes';
import syncRoutes from './sync.routes';
import auditRoutes from './audit.routes';
import dashboardRoutes from './dashboard.routes';
import userRoutes from './user.routes';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
  });
});

router.use('/auth', authLimiter, authRoutes);

router.use('/patients', patientRoutes);

router.use('/admissions', admissionRoutes);
router.use('/beds', bedRoutes);

router.use('/forms', formRoutes);
router.use('/form-lock', formLockRoutes);

router.use('/scribble-images', scribbleRoutes);

router.use('/nursing', nursingRoutes);
router.use('/vitals', vitalsRoutes);
router.use('/prescriptions', prescriptionRoutes);
router.use('/drugs', drugRoutes);

router.use('/sync', syncRoutes);
router.use('/audit', auditRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/users', userRoutes);

// router.use('/export', exportRoutes);

export default router;
