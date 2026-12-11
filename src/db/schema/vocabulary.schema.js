import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';
import { dictionaryEntries } from './dictionary.schema.js';

export const topics = sqliteTable('topics', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  createdAt: integer('created_at').notNull(),
});

export const userVocabularies = sqliteTable(
  'user_vocabularies',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dictionaryEntryId: integer('dictionary_entry_id')
      .notNull()
      .unique()
      .references(() => dictionaryEntries.id, { onDelete: 'restrict' }),
    topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
    word: text('word').notNull(),
    personalNote: text('personal_note').default(''),
    memorizationStatus: text('memorization_status').notNull().default('new'),
    masteryLevel: integer('mastery_level').notNull().default(0),
    correctCount: integer('correct_count').notNull().default(0),
    wrongCount: integer('wrong_count').notNull().default(0),
    nextReviewAt: integer('next_review_at').notNull(),
    lastReviewedAt: integer('last_reviewed_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    index('idx_user_vocab_review_queue').on(
      table.nextReviewAt,
      table.wrongCount,
      table.masteryLevel
    ),
    index('idx_user_vocab_status').on(table.memorizationStatus),
    index('idx_user_vocab_topic').on(table.topicId),
    index('idx_user_vocab_word').on(table.word),
  ]
);
