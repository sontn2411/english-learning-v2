const WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function buildLast7DaysSeries(dailyProgress) {
  const byDate = new Map(dailyProgress.map((row) => [row.statDate, row]));
  const result = [];
  const today = new Date();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const statDate = d.toISOString().slice(0, 10);
    const existing = byDate.get(statDate);
    result.push({
      statDate,
      label: WEEKDAY_LABELS[d.getDay()],
      wordsSavedCount: existing?.wordsSavedCount || 0,
      wordsReviewedCount: existing?.wordsReviewedCount || 0,
      correctAnswersCount: existing?.correctAnswersCount || 0,
      wrongAnswersCount: existing?.wrongAnswersCount || 0,
    });
  }
  return result;
}

export class DashboardService {
  constructor({ dashboardRepository }) {
    this.dashboardRepository = dashboardRepository;
  }

  async getDashboardData() {
    const [counts, dailyProgress, recentReviews] = await Promise.all([
      this.dashboardRepository.getSummaryCounts(),
      this.dashboardRepository.getDailyProgress(7),
      this.dashboardRepository.getRecentReviews(6),
    ]);

    const masteryPercent =
      counts.totalSavedWords > 0
        ? Math.round((counts.totalMasteredWords / counts.totalSavedWords) * 100)
        : 0;

    return {
      ...counts,
      masteryPercent,
      dailyProgress,
      chartDays: buildLast7DaysSeries(dailyProgress),
      recentReviews,
    };
  }
}
