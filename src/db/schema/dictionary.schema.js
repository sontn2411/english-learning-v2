import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';

export const dictionaryEntries = sqliteTable(
  'dictionary_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    word: text('word').notNull(),
    normalizedWord: text('normalized_word').notNull().unique(),
    ipa: text('ipa').notNull(),
    partOfSpeech: text('part_of_speech').notNull(),
    cefrLevel: text('cefr_level').notNull(),
    vietnameseMeaning: text('vietnamese_meaning').notNull(),
    simpleDefinitionEn: text('simple_definition_en').notNull(),
    synonymsJson: text('synonyms_json').notNull().default('[]'),
    antonymsJson: text('antonyms_json').notNull().default('[]'),
    aiModel: text('ai_model').notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [index('idx_dictionary_cefr').on(table.cefrLevel)]
);

export const dictionaryExamples = sqliteTable(
  'dictionary_examples',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dictionaryEntryId: integer('dictionary_entry_id')
      .notNull()
      .references(() => dictionaryEntries.id, { onDelete: 'cascade' }),
    sentenceEn: text('sentence_en').notNull(),
    translationVi: text('translation_vi').notNull(),
    orderIndex: integer('order_index').notNull().default(0),
  },
  (table) => [index('idx_examples_entry_id').on(table.dictionaryEntryId)]
);

export const dictionaryCollocations = sqliteTable(
  'dictionary_collocations',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    dictionaryEntryId: integer('dictionary_entry_id')
      .notNull()
      .references(() => dictionaryEntries.id, { onDelete: 'cascade' }),
    phraseEn: text('phrase_en').notNull(),
    meaningVi: text('meaning_vi').notNull(),
    orderIndex: integer('order_index').notNull().default(0),
  },
  (table) => [index('idx_collocations_entry_id').on(table.dictionaryEntryId)]
);
