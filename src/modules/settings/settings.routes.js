import { Router } from 'express';
import { desc, gte, ne, sql } from 'drizzle-orm';
import { aiUsageLogs } from '../../db/schema/index.js';

const FEATURE_LABELS = {
  dictionary_lookup: 'Tra cứu từ điển AI',
  quiz_generate: 'Tạo bài luyện tập AI',
  answer_explain: 'Giải thích đáp án AI',
  legacy_baseline: 'Mốc trước đó (Google AI Studio)',
};

function formatDateTime(ts) {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export function createSettingsRouter({ db }) {
  const router = Router();

  router.get('/', async (req, res, next) => {
    try {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const todayMs = startOfToday.getTime();

      const [totalRows, todayRows, featureRows, recentLogsRaw] = await Promise.all([
        db
          .select({
            calls: sql`coalesce(sum(${aiUsageLogs.requestCount}), 0)`,
            promptTokens: sql`coalesce(sum(${aiUsageLogs.promptTokens}), 0)`,
            completionTokens: sql`coalesce(sum(${aiUsageLogs.completionTokens}), 0)`,
            totalTokens: sql`coalesce(sum(${aiUsageLogs.totalTokens}), 0)`,
          })
          .from(aiUsageLogs),
        db
          .select({
            calls: sql`coalesce(sum(${aiUsageLogs.requestCount}), 0)`,
            totalTokens: sql`coalesce(sum(${aiUsageLogs.totalTokens}), 0)`,
          })
          .from(aiUsageLogs)
          .where(gte(aiUsageLogs.createdAt, todayMs)),
        db
          .select({
            feature: aiUsageLogs.feature,
            calls: sql`coalesce(sum(${aiUsageLogs.requestCount}), 0)`,
            promptTokens: sql`coalesce(sum(${aiUsageLogs.promptTokens}), 0)`,
            completionTokens: sql`coalesce(sum(${aiUsageLogs.completionTokens}), 0)`,
            totalTokens: sql`coalesce(sum(${aiUsageLogs.totalTokens}), 0)`,
          })
          .from(aiUsageLogs)
          .groupBy(aiUsageLogs.feature),
        db
          .select()
          .from(aiUsageLogs)
          .where(ne(aiUsageLogs.feature, 'legacy_baseline'))
          .orderBy(desc(aiUsageLogs.createdAt))
          .limit(12),
      ]);

      const totals = {
        calls: Number(totalRows[0]?.calls || 0),
        promptTokens: Number(totalRows[0]?.promptTokens || 0),
        completionTokens: Number(totalRows[0]?.completionTokens || 0),
        totalTokens: Number(totalRows[0]?.totalTokens || 0),
      };

      const today = {
        calls: Number(todayRows[0]?.calls || 0),
        totalTokens: Number(todayRows[0]?.totalTokens || 0),
      };

      const byFeature = featureRows.map((row) => ({
        feature: row.feature,
        label: FEATURE_LABELS[row.feature] || row.feature,
        calls: Number(row.calls || 0),
        promptTokens: Number(row.promptTokens || 0),
        completionTokens: Number(row.completionTokens || 0),
        totalTokens: Number(row.totalTokens || 0),
      }));

      const recentLogs = recentLogsRaw.map((log) => ({
        ...log,
        featureLabel: FEATURE_LABELS[log.feature] || log.feature,
        timeLabel: formatDateTime(log.createdAt),
      }));

      return res.render('pages/settings', {
        title: 'Cài đặt AI Token',
        aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
        aiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
        totals,
        today,
        byFeature,
        recentLogs,
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
