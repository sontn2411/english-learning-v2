import { and, asc, desc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import {
  dictionaryEntries,
  dictionaryExamples,
  topics,
  userVocabularies,
  quizzes,
  quizQuestions,
  quizOptions,
  quizAttempts,
  quizAttemptAnswers,
  dailyLearningStats,
} from '../../db/schema/index.js';

export class QuizRepository {
  constructor(db) {
    this.db = db;
  }

  async listTopics() {
    return this.db.select().from(topics).orderBy(asc(topics.name));
  }

  async getVocabulariesForQuiz({
    topicId = null,
    status = 'all',
    level = 'all',
    limit = 10,
    random = false,
    includeExamples = false,
  }) {
    const conditions = [];
    if (topicId) conditions.push(eq(userVocabularies.topicId, topicId));
    if (status && status !== 'all') conditions.push(eq(userVocabularies.memorizationStatus, status));
    if (level && level !== 'all') conditions.push(eq(dictionaryEntries.cefrLevel, level));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const baseQuery = this.db
      .select({
        id: userVocabularies.id,
        dictionaryEntryId: userVocabularies.dictionaryEntryId,
        word: userVocabularies.word,
        vietnameseMeaning: dictionaryEntries.vietnameseMeaning,
        simpleDefinitionEn: dictionaryEntries.simpleDefinitionEn,
        partOfSpeech: dictionaryEntries.partOfSpeech,
        cefrLevel: dictionaryEntries.cefrLevel,
        memorizationStatus: userVocabularies.memorizationStatus,
      })
      .from(userVocabularies)
      .innerJoin(dictionaryEntries, eq(userVocabularies.dictionaryEntryId, dictionaryEntries.id))
      .where(whereClause);

    const rows = random
      ? await baseQuery.orderBy(sql`RANDOM()`).limit(limit)
      : await baseQuery
          .orderBy(desc(userVocabularies.wrongCount), asc(userVocabularies.masteryLevel))
          .limit(limit);

    if (!includeExamples || rows.length === 0) {
      return rows.map((r) => ({ ...r, examples: [] }));
    }

    const entryIds = [...new Set(rows.map((r) => r.dictionaryEntryId))];
    const exampleRows = await this.db
      .select({
        dictionaryEntryId: dictionaryExamples.dictionaryEntryId,
        sentenceEn: dictionaryExamples.sentenceEn,
        translationVi: dictionaryExamples.translationVi,
      })
      .from(dictionaryExamples)
      .where(inArray(dictionaryExamples.dictionaryEntryId, entryIds))
      .orderBy(asc(dictionaryExamples.orderIndex));

    const examplesByEntryId = new Map();
    for (const ex of exampleRows) {
      if (!examplesByEntryId.has(ex.dictionaryEntryId)) {
        examplesByEntryId.set(ex.dictionaryEntryId, []);
      }
      examplesByEntryId.get(ex.dictionaryEntryId).push({
        sentenceEn: ex.sentenceEn,
        translationVi: ex.translationVi,
      });
    }

    return rows.map((r) => ({
      ...r,
      examples: examplesByEntryId.get(r.dictionaryEntryId) || [],
    }));
  }

  async getDistractorPool({ excludeIds = [], limit = 20 } = {}) {
    const whereClause = excludeIds.length > 0 ? notInArray(userVocabularies.id, excludeIds) : undefined;
    return this.db
      .select({
        id: userVocabularies.id,
        word: userVocabularies.word,
        vietnameseMeaning: dictionaryEntries.vietnameseMeaning,
        partOfSpeech: dictionaryEntries.partOfSpeech,
      })
      .from(userVocabularies)
      .innerJoin(dictionaryEntries, eq(userVocabularies.dictionaryEntryId, dictionaryEntries.id))
      .where(whereClause)
      .orderBy(sql`RANDOM()`)
      .limit(limit);
  }

  async createQuizWithAttempt({
    title,
    questionType,
    generationMode = 'system',
    topicId = null,
    questions,
  }) {
    const now = Date.now();
    return this.db.transaction(async (tx) => {
      const insertedQuiz = await tx
        .insert(quizzes)
        .values({
          title,
          questionType,
          generationMode,
          topicId,
          totalQuestions: questions.length,
          createdAt: now,
        })
        .returning();
      const quiz = insertedQuiz[0];

      for (let i = 0; i < questions.length; i += 1) {
        const q = questions[i];
        const insertedQ = await tx
          .insert(quizQuestions)
          .values({
            quizId: quiz.id,
            userVocabularyId: q.userVocabularyId,
            questionType: q.questionType,
            promptText: q.promptText,
            blankSentence: q.blankSentence || null,
            correctAnswer: q.correctAnswer,
            explanationVi: q.explanationVi,
            orderIndex: i,
          })
          .returning();
        const questionRow = insertedQ[0];

        if (q.options?.length) {
          await tx.insert(quizOptions).values(
            q.options.map((opt, optIdx) => ({
              questionId: questionRow.id,
              optionText: opt.optionText,
              isCorrect: opt.isCorrect ? 1 : 0,
              orderIndex: optIdx,
            }))
          );
        }
      }

      const insertedAttempt = await tx
        .insert(quizAttempts)
        .values({
          quizId: quiz.id,
          score: 0,
          totalQuestions: questions.length,
          startedAt: now,
        })
        .returning();

      return { quiz, attempt: insertedAttempt[0] };
    });
  }

  async findAttemptDetails(attemptId) {
    const attemptRows = await this.db
      .select()
      .from(quizAttempts)
      .where(eq(quizAttempts.id, attemptId))
      .limit(1);
    const attempt = attemptRows[0];
    if (!attempt) return null;

    const [quizRows, questions, answers] = await Promise.all([
      this.db.select().from(quizzes).where(eq(quizzes.id, attempt.quizId)).limit(1),
      this.db
        .select()
        .from(quizQuestions)
        .where(eq(quizQuestions.quizId, attempt.quizId))
        .orderBy(asc(quizQuestions.orderIndex)),
      this.db
        .select()
        .from(quizAttemptAnswers)
        .where(eq(quizAttemptAnswers.attemptId, attemptId)),
    ]);

    const questionIds = questions.map((q) => q.id);
    const optionsByQuestionId = new Map();
    if (questionIds.length > 0) {
      const allOptions = await this.db
        .select()
        .from(quizOptions)
        .orderBy(asc(quizOptions.orderIndex));
      for (const opt of allOptions) {
        if (!questionIds.includes(opt.questionId)) continue;
        if (!optionsByQuestionId.has(opt.questionId)) {
          optionsByQuestionId.set(opt.questionId, []);
        }
        optionsByQuestionId.get(opt.questionId).push(opt);
      }
    }

    const answerByQuestionId = new Map(answers.map((a) => [a.questionId, a]));

    const enrichedQuestions = questions.map((q) => ({
      ...q,
      options: optionsByQuestionId.get(q.id) || [],
      submittedAnswer: answerByQuestionId.get(q.id) || null,
    }));

    return {
      attempt,
      quiz: quizRows[0] || null,
      questions: enrichedQuestions,
    };
  }

  async findQuestionInQuiz(quizId, questionId) {
    const rows = await this.db
      .select()
      .from(quizQuestions)
      .where(and(eq(quizQuestions.id, questionId), eq(quizQuestions.quizId, quizId)))
      .limit(1);
    return rows[0] || null;
  }

  async findSubmittedAnswer(attemptId, questionId) {
    const rows = await this.db
      .select()
      .from(quizAttemptAnswers)
      .where(
        and(
          eq(quizAttemptAnswers.attemptId, attemptId),
          eq(quizAttemptAnswers.questionId, questionId)
        )
      )
      .limit(1);
    return rows[0] || null;
  }

  async saveAnswerAndUpdateProgress({ attemptId, questionId, userAnswer, isCorrect, statDate }) {
    const now = Date.now();
    return this.db.transaction(async (tx) => {
      await tx.insert(quizAttemptAnswers).values({
        attemptId,
        questionId,
        userAnswer,
        isCorrect: isCorrect ? 1 : 0,
        answeredAt: now,
      });

      const [attemptRows, answersCountRows] = await Promise.all([
        tx.select().from(quizAttempts).where(eq(quizAttempts.id, attemptId)).limit(1),
        tx
          .select({ count: sql`count(*)` })
          .from(quizAttemptAnswers)
          .where(eq(quizAttemptAnswers.attemptId, attemptId)),
      ]);

      const attempt = attemptRows[0];
      const answeredCount = Number(answersCountRows[0]?.count || 0);
      const isNowCompleted = answeredCount >= attempt.totalQuestions;

      const updatedAttempt = await tx
        .update(quizAttempts)
        .set({
          score: isCorrect ? attempt.score + 1 : attempt.score,
          completedAt: isNowCompleted && !attempt.completedAt ? now : attempt.completedAt,
        })
        .where(eq(quizAttempts.id, attemptId))
        .returning();

      await tx
        .insert(dailyLearningStats)
        .values({
          statDate,
          correctAnswersCount: isCorrect ? 1 : 0,
          wrongAnswersCount: isCorrect ? 0 : 1,
          quizzesCompletedCount: isNowCompleted && !attempt.completedAt ? 1 : 0,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: dailyLearningStats.statDate,
          set: {
            correctAnswersCount: isCorrect
              ? sql`${dailyLearningStats.correctAnswersCount} + 1`
              : dailyLearningStats.correctAnswersCount,
            wrongAnswersCount: isCorrect
              ? dailyLearningStats.wrongAnswersCount
              : sql`${dailyLearningStats.wrongAnswersCount} + 1`,
            quizzesCompletedCount:
              isNowCompleted && !attempt.completedAt
                ? sql`${dailyLearningStats.quizzesCompletedCount} + 1`
                : dailyLearningStats.quizzesCompletedCount,
            updatedAt: now,
          },
        });

      return updatedAttempt[0];
    });
  }

  async listRecentAttempts(limit = 5) {
    return this.db
      .select({
        id: quizAttempts.id,
        score: quizAttempts.score,
        totalQuestions: quizAttempts.totalQuestions,
        startedAt: quizAttempts.startedAt,
        completedAt: quizAttempts.completedAt,
        title: quizzes.title,
        questionType: quizzes.questionType,
        generationMode: quizzes.generationMode,
      })
      .from(quizAttempts)
      .innerJoin(quizzes, eq(quizAttempts.quizId, quizzes.id))
      .orderBy(desc(quizAttempts.startedAt))
      .limit(limit);
  }
}
