import { desc, eq, lte, sql } from 'drizzle-orm';
import {
  userVocabularies,
  reviewLogs,
  dailyLearningStats,
} from '../../db/schema/index.js';

export class DashboardRepository {
  constructor(db) {
    this.db = db;
  }

  async getSummaryCounts(now = Date.now()) {
    const [totalRows, masteredRows, learningRows, dueRows] = await Promise.all([
      this.db.select({ count: sql`count(*)` }).from(userVocabularies),
      this.db
        .select({ count: sql`count(*)` })
        .from(userVocabularies)
        .where(eq(userVocabularies.memorizationStatus, 'mastered')),
      this.db
        .select({ count: sql`count(*)` })
        .from(userVocabularies)
        .where(eq(userVocabularies.memorizationStatus, 'learning')),
      this.db
        .select({ count: sql`count(*)` })
        .from(userVocabularies)
        .where(lte(userVocabularies.nextReviewAt, now)),
    ]);

    return {
      totalSavedWords: Number(totalRows[0]?.count || 0),
      totalMasteredWords: Number(masteredRows[0]?.count || 0),
      totalLearningWords: Number(learningRows[0]?.count || 0),
      dueReviewCount: Number(dueRows[0]?.count || 0),
    };
  }

  async getDailyProgress(limit = 7) {
    return this.db
      .select()
      .from(dailyLearningStats)
      .orderBy(desc(dailyLearningStats.statDate))
      .limit(limit);
  }

  async getRecentReviews(limit = 6) {
    return this.db
      .select({
        id: reviewLogs.id,
        word: userVocabularies.word,
        isCorrect: reviewLogs.isCorrect,
        newMasteryLevel: reviewLogs.newMasteryLevel,
        reviewedAt: reviewLogs.reviewedAt,
      })
      .from(reviewLogs)
      .innerJoin(userVocabularies, eq(reviewLogs.userVocabularyId, userVocabularies.id))
      .orderBy(desc(reviewLogs.reviewedAt))
      .limit(limit);
  }
}
