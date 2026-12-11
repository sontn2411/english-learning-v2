import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';

export const dailyLearningStats = sqliteTable('daily_learning_stats', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  statDate: text('stat_date').notNull().unique(),
  wordsSavedCount: integer('words_saved_count').notNull().default(0),
  wordsReviewedCount: integer('words_reviewed_count').notNull().default(0),
  quizzesCompletedCount: integer('quizzes_completed_count').notNull().default(0),
  correctAnswersCount: integer('correct_answers_count').notNull().default(0),
  wrongAnswersCount: integer('wrong_answers_count').notNull().default(0),
  updatedAt: integer('updated_at').notNull(),
});

export const aiUsageLogs = sqliteTable(
  'ai_usage_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    feature: text('feature').notNull(),
    model: text('model').notNull(),
    requestCount: integer('request_count').notNull().default(1),
    promptTokens: integer('prompt_tokens').notNull().default(0),
    completionTokens: integer('completion_tokens').notNull().default(0),
    totalTokens: integer('total_tokens').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (table) => [index('idx_ai_usage_created_at').on(table.createdAt)]
);
