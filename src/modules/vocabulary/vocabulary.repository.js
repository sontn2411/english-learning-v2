import { and, asc, desc, eq, inArray, like, sql } from 'drizzle-orm';
import {
  dictionaryEntries,
  dictionaryExamples,
  dictionaryCollocations,
  topics,
  userVocabularies,
  dailyLearningStats,
} from '../../db/schema/index.js';

export class VocabularyRepository {
  constructor(db) {
    this.db = db;
  }

  async listTopics() {
    const [topicRows, countRows] = await Promise.all([
      this.db.select().from(topics).orderBy(asc(topics.name)),
      this.db
        .select({
          topicId: userVocabularies.topicId,
          count: sql`count(*)`,
        })
        .from(userVocabularies)
        .groupBy(userVocabularies.topicId),
    ]);

    const countMap = new Map(
      countRows.map((row) => [row.topicId, Number(row.count || 0)])
    );

    return topicRows.map((t) => ({
      ...t,
      wordCount: countMap.get(t.id) || 0,
    }));
  }

  async findTopicBySlug(slug) {
    const rows = await this.db.select().from(topics).where(eq(topics.slug, slug)).limit(1);
    return rows[0] || null;
  }

  async createTopic({ name, slug, description = '' }) {
    const inserted = await this.db
      .insert(topics)
      .values({
        name,
        slug,
        description,
        createdAt: Date.now(),
      })
      .returning();
    return inserted[0];
  }

  async findDictionaryEntryById(id) {
    const rows = await this.db
      .select()
      .from(dictionaryEntries)
      .where(eq(dictionaryEntries.id, id))
      .limit(1);
    return rows[0] || null;
  }

  async findByDictionaryEntryId(dictionaryEntryId) {
    const rows = await this.db
      .select()
      .from(userVocabularies)
      .where(eq(userVocabularies.dictionaryEntryId, dictionaryEntryId))
      .limit(1);
    return rows[0] || null;
  }

  async findById(id) {
    const rows = await this.db
      .select()
      .from(userVocabularies)
      .where(eq(userVocabularies.id, id))
      .limit(1);
    return rows[0] || null;
  }

  async createUserVocabulary({ dictionaryEntryId, topicId = null, word, personalNote = '' }, statDate) {
    const now = Date.now();
    return this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(userVocabularies)
        .values({
          dictionaryEntryId,
          topicId,
          word,
          personalNote,
          memorizationStatus: 'new',
          masteryLevel: 0,
          correctCount: 0,
          wrongCount: 0,
          nextReviewAt: now,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      await tx
        .insert(dailyLearningStats)
        .values({
          statDate,
          wordsSavedCount: 1,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: dailyLearningStats.statDate,
          set: {
            wordsSavedCount: sql`${dailyLearningStats.wordsSavedCount} + 1`,
            updatedAt: now,
          },
        });

      return inserted[0];
    });
  }

  async listVocabularies({ q = '', topicId = null, status = '', cefrLevel = '', page = 1, limit = 20 }) {
    const conditions = [];

    if (q) {
      conditions.push(like(userVocabularies.word, `%${q.toLowerCase()}%`));
    }
    if (topicId) {
      conditions.push(eq(userVocabularies.topicId, topicId));
    }
    if (status) {
      conditions.push(eq(userVocabularies.memorizationStatus, status));
    }
    if (cefrLevel) {
      conditions.push(eq(dictionaryEntries.cefrLevel, cefrLevel));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * limit;

    const [items, countRows] = await Promise.all([
      this.db
        .select({
          id: userVocabularies.id,
          dictionaryEntryId: userVocabularies.dictionaryEntryId,
          topicId: userVocabularies.topicId,
          topicName: topics.name,
          word: userVocabularies.word,
          personalNote: userVocabularies.personalNote,
          memorizationStatus: userVocabularies.memorizationStatus,
          masteryLevel: userVocabularies.masteryLevel,
          correctCount: userVocabularies.correctCount,
          wrongCount: userVocabularies.wrongCount,
          nextReviewAt: userVocabularies.nextReviewAt,
          createdAt: userVocabularies.createdAt,
          ipa: dictionaryEntries.ipa,
          partOfSpeech: dictionaryEntries.partOfSpeech,
          cefrLevel: dictionaryEntries.cefrLevel,
          vietnameseMeaning: dictionaryEntries.vietnameseMeaning,
          simpleDefinitionEn: dictionaryEntries.simpleDefinitionEn,
          synonymsJson: dictionaryEntries.synonymsJson,
          antonymsJson: dictionaryEntries.antonymsJson,
        })
        .from(userVocabularies)
        .innerJoin(dictionaryEntries, eq(userVocabularies.dictionaryEntryId, dictionaryEntries.id))
        .leftJoin(topics, eq(userVocabularies.topicId, topics.id))
        .where(whereClause)
        .orderBy(desc(userVocabularies.createdAt))
        .limit(limit)
        .offset(offset),
      this.db
        .select({ count: sql`count(*)` })
        .from(userVocabularies)
        .innerJoin(dictionaryEntries, eq(userVocabularies.dictionaryEntryId, dictionaryEntries.id))
        .where(whereClause),
    ]);

    const entryIds = items.map((item) => item.dictionaryEntryId);
    const examplesMap = new Map();
    const collocationsMap = new Map();

    if (entryIds.length > 0) {
      const [exampleRows, collocationRows] = await Promise.all([
        this.db
          .select()
          .from(dictionaryExamples)
          .where(inArray(dictionaryExamples.dictionaryEntryId, entryIds))
          .orderBy(asc(dictionaryExamples.orderIndex)),
        this.db
          .select()
          .from(dictionaryCollocations)
          .where(inArray(dictionaryCollocations.dictionaryEntryId, entryIds))
          .orderBy(asc(dictionaryCollocations.orderIndex)),
      ]);

      for (const ex of exampleRows) {
        if (!examplesMap.has(ex.dictionaryEntryId)) examplesMap.set(ex.dictionaryEntryId, []);
        examplesMap.get(ex.dictionaryEntryId).push(ex);
      }
      for (const col of collocationRows) {
        if (!collocationsMap.has(col.dictionaryEntryId)) collocationsMap.set(col.dictionaryEntryId, []);
        collocationsMap.get(col.dictionaryEntryId).push(col);
      }
    }

    const enrichedItems = items.map((item) => ({
      ...item,
      synonyms: JSON.parse(item.synonymsJson || '[]'),
      antonyms: JSON.parse(item.antonymsJson || '[]'),
      examples: examplesMap.get(item.dictionaryEntryId) || [],
      collocations: collocationsMap.get(item.dictionaryEntryId) || [],
    }));

    const total = Number(countRows[0]?.count || 0);
    return {
      items: enrichedItems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async updateUserVocabulary(id, { topicId, personalNote, memorizationStatus }) {
    const updates = { updatedAt: Date.now() };
    if (topicId !== undefined) updates.topicId = topicId;
    if (personalNote !== undefined) updates.personalNote = personalNote;
    if (memorizationStatus !== undefined) updates.memorizationStatus = memorizationStatus;

    const updated = await this.db
      .update(userVocabularies)
      .set(updates)
      .where(eq(userVocabularies.id, id))
      .returning();

    return updated[0] || null;
  }

  async deleteUserVocabulary(id) {
    const deleted = await this.db
      .delete(userVocabularies)
      .where(eq(userVocabularies.id, id))
      .returning();
    return deleted[0] || null;
  }
}
