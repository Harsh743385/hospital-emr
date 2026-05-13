import { Response, NextFunction } from 'express';
import * as dashboardService from '../services/dashboard.service';
import { AuthRequest } from '../types';
import { sendSuccess } from '../utils/response';

export async function getStats(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const [stats, recentAudit, wardData, recentAdmissions] = await Promise.all([
      dashboardService.getStats(),
      dashboardService.getRecentAuditEvents(),
      dashboardService.getAdmissionsByWard(),
      dashboardService.getRecentAdmissions(),
    ]);
    sendSuccess(res, { stats, recentAudit, wardData, recentAdmissions });
  } catch (err) {
    next(err);
  }
}
