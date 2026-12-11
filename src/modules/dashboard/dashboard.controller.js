export class DashboardController {
  constructor({ dashboardService }) {
    this.dashboardService = dashboardService;
  }

  showDashboard = async (_req, res, next) => {
    try {
      const data = await this.dashboardService.getDashboardData();
      return res.render('pages/dashboard', {
        title: 'Tổng quan học tập',
        ...data,
      });
    } catch (error) {
      return next(error);
    }
  };
}
