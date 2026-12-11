import { eq, asc } from 'drizzle-orm';
import {
  dictionaryEntries,
  dictionaryExamples,
  dictionaryCollocations,
  userVocabularies,
} from '../../db/schema/index.js';

export class DictionaryRepository {
  constructor(db) {
    this.db = db;
  }

  async findByNormalizedWord(normalizedWord) {
    const entries = await this.db
      .select()
      .from(dictionaryEntries)
      .where(eq(dictionaryEntries.normalizedWord, normalizedWord))
      .limit(1);

    const entry = entries[0];
    if (!entry) return null;

    const [examples, collocations, savedRows] = await Promise.all([
      this.db
        .select()
        .from(dictionaryExamples)
        .where(eq(dictionaryExamples.dictionaryEntryId, entry.id))
        .orderBy(asc(dictionaryExamples.orderIndex)),
      this.db
        .select()
        .from(dictionaryCollocations)
        .where(eq(dictionaryCollocations.dictionaryEntryId, entry.id))
        .orderBy(asc(dictionaryCollocations.orderIndex)),
      this.db
        .select({ id: userVocabularies.id })
        .from(userVocabularies)
        .where(eq(userVocabularies.dictionaryEntryId, entry.id))
        .limit(1),
    ]);

    return {
      ...entry,
      synonyms: JSON.parse(entry.synonymsJson || '[]'),
      antonyms: JSON.parse(entry.antonymsJson || '[]'),
      examples,
      collocations,
      isSaved: savedRows.length > 0,
    };
  }

  async createEntry(data, aiModel) {
    const now = Date.now();
    const normalizedWord = data.word.trim().toLowerCase();

    return this.db.transaction(async (tx) => {
      const inserted = await tx
        .insert(dictionaryEntries)
        .values({
          word: data.word.trim(),
          normalizedWord,
          ipa: data.ipa,
          partOfSpeech: data.partOfSpeech,
          cefrLevel: data.cefrLevel,
          vietnameseMeaning: data.vietnameseMeaning,
          simpleDefinitionEn: data.simpleDefinitionEn,
          synonymsJson: JSON.stringify(data.synonyms || []),
          antonymsJson: JSON.stringify(data.antonyms || []),
          aiModel,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      const entry = inserted[0];

      if (data.examples?.length) {
        await tx.insert(dictionaryExamples).values(
          data.examples.map((ex, index) => ({
            dictionaryEntryId: entry.id,
            sentenceEn: ex.sentenceEn,
            translationVi: ex.translationVi,
            orderIndex: index,
          }))
        );
      }

      if (data.collocations?.length) {
        await tx.insert(dictionaryCollocations).values(
          data.collocations.map((col, index) => ({
            dictionaryEntryId: entry.id,
            phraseEn: col.phraseEn,
            meaningVi: col.meaningVi,
            orderIndex: index,
          }))
        );
      }

      return {
        ...entry,
        synonyms: data.synonyms || [],
        antonyms: data.antonyms || [],
        examples: data.examples || [],
        collocations: data.collocations || [],
        isSaved: false,
      };
    });
  }
}
