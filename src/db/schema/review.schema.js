import { sqliteTable, integer, index } from 'drizzle-orm/sqlite-core';
import { userVocabularies } from './vocabulary.schema.js';

export const reviewLogs = sqliteTable(
  'review_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userVocabularyId: integer('user_vocabulary_id')
      .notNull()
      .references(() => userVocabularies.id, { onDelete: 'cascade' }),
    isCorrect: integer('is_correct').notNull(),
    previousMasteryLevel: integer('previous_mastery_level').notNull(),
    newMasteryLevel: integer('new_mastery_level').notNull(),
    scheduledNextReviewAt: integer('scheduled_next_review_at').notNull(),
    reviewedAt: integer('reviewed_at').notNull(),
  },
  (table) => [
    index('idx_review_logs_vocab_id').on(table.userVocabularyId),
    index('idx_review_logs_reviewed_at').on(table.reviewedAt),
  ]
);
