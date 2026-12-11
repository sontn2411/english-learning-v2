import { sqliteTable, integer, text, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { topics, userVocabularies } from './vocabulary.schema.js';

export const quizzes = sqliteTable('quizzes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  questionType: text('question_type').notNull(),
  generationMode: text('generation_mode').notNull().default('system'),
  topicId: integer('topic_id').references(() => topics.id, { onDelete: 'set null' }),
  totalQuestions: integer('total_questions').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const quizQuestions = sqliteTable(
  'quiz_questions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    quizId: integer('quiz_id')
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    userVocabularyId: integer('user_vocabulary_id')
      .notNull()
      .references(() => userVocabularies.id, { onDelete: 'cascade' }),
    questionType: text('question_type').notNull(),
    promptText: text('prompt_text').notNull(),
    blankSentence: text('blank_sentence'),
    correctAnswer: text('correct_answer').notNull(),
    explanationVi: text('explanation_vi').notNull(),
    orderIndex: integer('order_index').notNull().default(0),
  },
  (table) => [
    index('idx_quiz_questions_quiz_id').on(table.quizId),
    index('idx_quiz_questions_vocab_id').on(table.userVocabularyId),
  ]
);

export const quizOptions = sqliteTable(
  'quiz_options',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    questionId: integer('question_id')
      .notNull()
      .references(() => quizQuestions.id, { onDelete: 'cascade' }),
    optionText: text('option_text').notNull(),
    isCorrect: integer('is_correct').notNull().default(0),
    orderIndex: integer('order_index').notNull().default(0),
  },
  (table) => [index('idx_quiz_options_question_id').on(table.questionId)]
);

export const quizAttempts = sqliteTable(
  'quiz_attempts',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    quizId: integer('quiz_id')
      .notNull()
      .references(() => quizzes.id, { onDelete: 'cascade' }),
    score: integer('score').notNull().default(0),
    totalQuestions: integer('total_questions').notNull(),
    startedAt: integer('started_at').notNull(),
    completedAt: integer('completed_at'),
  },
  (table) => [index('idx_quiz_attempts_quiz_id').on(table.quizId)]
);

export const quizAttemptAnswers = sqliteTable(
  'quiz_attempt_answers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => quizAttempts.id, { onDelete: 'cascade' }),
    questionId: integer('question_id')
      .notNull()
      .references(() => quizQuestions.id, { onDelete: 'cascade' }),
    userAnswer: text('user_answer').notNull(),
    isCorrect: integer('is_correct').notNull(),
    answeredAt: integer('answered_at').notNull(),
  },
  (table) => [
    uniqueIndex('uq_attempt_question').on(table.attemptId, table.questionId),
    index('idx_attempt_answers_attempt_id').on(table.attemptId),
  ]
);
