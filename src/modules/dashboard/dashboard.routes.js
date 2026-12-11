import { Router } from 'express';
import { DashboardRepository } from './dashboard.repository.js';
import { DashboardService } from './dashboard.service.js';
import { DashboardController } from './dashboard.controller.js';

export function createDashboardRouter({ db }) {
  const router = Router();
  const dashboardRepository = new DashboardRepository(db);
  const dashboardService = new DashboardService({ dashboardRepository });
  const controller = new DashboardController({ dashboardService });

  router.get('/', controller.showDashboard);

  return router;
}
