import { asc, desc, eq, lte, sql } from 'drizzle-orm';
import {
  dictionaryEntries,
  userVocabularies,
  reviewLogs,
  dailyLearningStats,
} from '../../db/schema/index.js';

export class ReviewRepository {
  constructor(db) {
    this.db = db;
  }

  async getDueQueue({ now = Date.now(), limit = 10 } = {}) {
    return this.db
      .select({
        id: userVocabularies.id,
        word: userVocabularies.word,
        personalNote: userVocabularies.personalNote,
        memorizationStatus: userVocabularies.memorizationStatus,
        masteryLevel: userVocabularies.masteryLevel,
        correctCount: userVocabularies.correctCount,
        wrongCount: userVocabularies.wrongCount,
        nextReviewAt: userVocabularies.nextReviewAt,
        ipa: dictionaryEntries.ipa,
        partOfSpeech: dictionaryEntries.partOfSpeech,
        cefrLevel: dictionaryEntries.cefrLevel,
        vietnameseMeaning: dictionaryEntries.vietnameseMeaning,
        simpleDefinitionEn: dictionaryEntries.simpleDefinitionEn,
      })
      .from(userVocabularies)
      .innerJoin(dictionaryEntries, eq(userVocabularies.dictionaryEntryId, dictionaryEntries.id))
      .where(lte(userVocabularies.nextReviewAt, now))
      .orderBy(
        desc(userVocabularies.wrongCount),
        asc(userVocabularies.masteryLevel),
        asc(userVocabularies.nextReviewAt)
      )
      .limit(limit);
  }

  async countDueWords(now = Date.now()) {
    const rows = await this.db
      .select({ count: sql`count(*)` })
      .from(userVocabularies)
      .where(lte(userVocabularies.nextReviewAt, now));
    return Number(rows[0]?.count || 0);
  }

  async findUserVocabularyById(id) {
    const rows = await this.db
      .select()
      .from(userVocabularies)
      .where(eq(userVocabularies.id, id))
      .limit(1);
    return rows[0] || null;
  }

  async recordReviewResult({
    userVocabularyId,
    isCorrect,
    previousMasteryLevel,
    newMasteryLevel,
    newStatus,
    nextReviewAt,
    reviewedAt,
    statDate,
  }) {
    return this.db.transaction(async (tx) => {
      const updated = await tx
        .update(userVocabularies)
        .set({
          masteryLevel: newMasteryLevel,
          memorizationStatus: newStatus,
          correctCount: isCorrect
            ? sql`${userVocabularies.correctCount} + 1`
            : userVocabularies.correctCount,
          wrongCount: isCorrect
            ? userVocabularies.wrongCount
            : sql`${userVocabularies.wrongCount} + 1`,
          lastReviewedAt: reviewedAt,
          nextReviewAt,
          updatedAt: reviewedAt,
        })
        .where(eq(userVocabularies.id, userVocabularyId))
        .returning();

      await tx.insert(reviewLogs).values({
        userVocabularyId,
        isCorrect: isCorrect ? 1 : 0,
        previousMasteryLevel,
        newMasteryLevel,
        scheduledNextReviewAt: nextReviewAt,
        reviewedAt,
      });

      await tx
        .insert(dailyLearningStats)
        .values({
          statDate,
          wordsReviewedCount: 1,
          correctAnswersCount: isCorrect ? 1 : 0,
          wrongAnswersCount: isCorrect ? 0 : 1,
          updatedAt: reviewedAt,
        })
        .onConflictDoUpdate({
          target: dailyLearningStats.statDate,
          set: {
            wordsReviewedCount: sql`${dailyLearningStats.wordsReviewedCount} + 1`,
            correctAnswersCount: isCorrect
              ? sql`${dailyLearningStats.correctAnswersCount} + 1`
              : dailyLearningStats.correctAnswersCount,
            wrongAnswersCount: isCorrect
              ? dailyLearningStats.wrongAnswersCount
              : sql`${dailyLearningStats.wrongAnswersCount} + 1`,
            updatedAt: reviewedAt,
          },
        });

      return updated[0];
    });
  }
}
