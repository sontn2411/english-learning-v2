import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { env } from '../src/config/env.js';
import { db, libsqlClient } from '../src/db/client.js';
import { dictionaryEntryAiSchema } from '../src/modules/ai/ai.schemas.js';
import { DictionaryRepository } from '../src/modules/dictionary/dictionary.repository.js';
import { VocabularyRepository } from '../src/modules/vocabulary/vocabulary.repository.js';
import { getTodayStatDate } from '../src/modules/vocabulary/vocabulary.service.js';

const BATCH_SIZE = 10;
const DELAY_BETWEEN_BATCHES_MS = 2000;
const RETRY_DELAYS_MS = [2000, 4000, 8000];

const batchEntrySchema = dictionaryEntryAiSchema.extend({
  topicSlug: z
    .enum(['hang-ngay', 'gia-dinh', 'an-uong', 'cong-viec', 'du-lich', 'mua-sam'])
    .nullable()
    .optional(),
});

const batchResponseSchema = z.object({
  entries: z.array(batchEntrySchema),
});

const GEMINI_BATCH_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    entries: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          ipa: { type: Type.STRING },
          partOfSpeech: { type: Type.STRING },
          cefrLevel: { type: Type.STRING, enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
          vietnameseMeaning: { type: Type.STRING },
          simpleDefinitionEn: { type: Type.STRING },
          synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
          antonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
          examples: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sentenceEn: { type: Type.STRING },
                translationVi: { type: Type.STRING },
              },
              required: ['sentenceEn', 'translationVi'],
            },
          },
          collocations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phraseEn: { type: Type.STRING },
                meaningVi: { type: Type.STRING },
              },
              required: ['phraseEn', 'meaningVi'],
            },
          },
          topicSlug: {
            type: Type.STRING,
            enum: ['hang-ngay', 'gia-dinh', 'an-uong', 'cong-viec', 'du-lich', 'mua-sam'],
            nullable: true,
          },
        },
        required: [
          'word',
          'ipa',
          'partOfSpeech',
          'cefrLevel',
          'vietnameseMeaning',
          'simpleDefinitionEn',
          'synonyms',
          'antonyms',
          'examples',
          'collocations',
        ],
      },
    },
  },
  required: ['entries'],
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseVocabFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const seen = new Set();
  const words = [];
  const skippedNotes = [];

  for (const rawLine of raw.split(/\r?\n/)) {
    const cleaned = rawLine.trim().replace(/\s+/g, ' ');
    if (!cleaned) continue;
    if (cleaned.includes('->')) {
      skippedNotes.push(cleaned);
      continue;
    }
    const normalized = cleaned.toLowerCase();
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    words.push(cleaned);
  }

  return { words, skippedNotes };
}

async function generateBatchFromGemini(ai, wordList) {
  const prompt = `Bạn là giáo viên tiếng Anh dạy người Việt trình độ A1-A2.
Hãy tạo dữ liệu từ điển chuẩn cho danh sách từ/cụm từ tiếng Anh sau (giữ nguyên hoặc sửa lỗi chính tả nhẹ nếu có, ví dụ allowend -> allowed):
${wordList.map((w, i) => `${i + 1}. "${w}"`).join('\n')}

Yêu cầu cho từng mục:
- word: từ/cụm từ tiếng Anh chuẩn.
- ipa: phiên âm IPA chuẩn.
- partOfSpeech: loại từ (noun, verb, adjective, adverb, phrase...).
- cefrLevel: A1, A2, B1, B2, C1 hoặc C2.
- vietnameseMeaning: nghĩa tiếng Việt ngắn gọn, tự nhiên.
- simpleDefinitionEn: định nghĩa tiếng Anh đơn giản mức A1-A2.
- synonyms: tối đa 3 từ đồng nghĩa (hoặc mảng rỗng).
- antonyms: tối đa 3 từ trái nghĩa (hoặc mảng rỗng).
- examples: 1 đến 2 câu ví dụ đơn giản kèm bản dịch tiếng Việt.
- collocations: tối đa 3 cụm từ thường đi cùng kèm nghĩa tiếng Việt.
- topicSlug: chọn 1 slug phù hợp nhất trong ['hang-ngay', 'gia-dinh', 'an-uong', 'cong-viec', 'du-lich', 'mua-sam'], hoặc null nếu không rõ.`;

  let lastErr;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: GEMINI_BATCH_SCHEMA,
          temperature: 0.2,
        },
      });

      const rawText = typeof response?.text === 'function' ? response.text() : response?.text;
      const parsed = batchResponseSchema.safeParse(JSON.parse(rawText));
      if (!parsed.success) {
        throw new Error(`Zod validation failed for batch: ${JSON.stringify(parsed.error.issues.slice(0, 3))}`);
      }
      return parsed.data.entries;
    } catch (err) {
      lastErr = err;
      const msg = String(err?.message || '');
      if (attempt < RETRY_DELAYS_MS.length && (msg.includes('503') || msg.includes('429') || msg.includes('UNAVAILABLE'))) {
        await sleep(RETRY_DELAYS_MS[attempt]);
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function main() {
  const inputFile = path.resolve(process.argv[2] || 'vocab.txt');
  const { words, skippedNotes } = parseVocabFile(inputFile);
  console.log(`Found ${words.length} unique words/phrases (skipped ${skippedNotes.length} grammar notes: ${skippedNotes.join(', ')})`);

  const dictRepo = new DictionaryRepository(db);
  const vocabRepo = new VocabularyRepository(db);
  const topics = await vocabRepo.listTopics();
  const topicBySlug = new Map(topics.map((t) => [t.slug, t.id]));

  const needAiWords = [];
  let alreadySavedCount = 0;
  let savedFromCacheCount = 0;

  for (const w of words) {
    const normalized = w.toLowerCase();
    const cached = await dictRepo.findByNormalizedWord(normalized);
    if (cached) {
      if (cached.isSaved) {
        alreadySavedCount += 1;
      } else {
        await vocabRepo.createUserVocabulary(
          { dictionaryEntryId: cached.id, topicId: null, word: cached.normalizedWord, personalNote: '' },
          getTodayStatDate()
        );
        savedFromCacheCount += 1;
      }
    } else {
      needAiWords.push(w);
    }
  }

  console.log(`Already saved: ${alreadySavedCount}, saved from DB cache: ${savedFromCacheCount}, need AI generation: ${needAiWords.length}`);

  if (needAiWords.length === 0) {
    console.log('Nothing to generate with AI.');
    return;
  }

  if (!env.GEMINI_API_KEY) {
    throw new Error('Missing GEMINI_API_KEY in .env');
  }

  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  let createdCount = 0;
  let failedWords = [];

  for (let i = 0; i < needAiWords.length; i += BATCH_SIZE) {
    const batch = needAiWords.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(needAiWords.length / BATCH_SIZE);
    console.log(`Processing batch ${batchNum}/${totalBatches} (${batch.length} words)...`);

    try {
      const entries = await generateBatchFromGemini(ai, batch);
      for (const entryData of entries) {
        const normalized = entryData.word.trim().toLowerCase();
        let entry = await dictRepo.findByNormalizedWord(normalized);
        if (!entry) {
          entry = await dictRepo.createEntry(entryData, env.GEMINI_MODEL);
        }
        if (!entry.isSaved) {
          const topicId = entryData.topicSlug ? topicBySlug.get(entryData.topicSlug) || null : null;
          await vocabRepo.createUserVocabulary(
            {
              dictionaryEntryId: entry.id,
              topicId,
              word: entry.normalizedWord,
              personalNote: '',
            },
            getTodayStatDate()
          );
          createdCount += 1;
        }
      }
    } catch (err) {
      console.error(`Batch ${batchNum} failed:`, err.message);
      failedWords.push(...batch);
    }

    if (i + BATCH_SIZE < needAiWords.length) {
      await sleep(DELAY_BETWEEN_BATCHES_MS);
    }
  }

  console.log(`Import finished! Created & saved: ${createdCount}. Failed: ${failedWords.length}`);
  if (failedWords.length > 0) {
    console.log('Failed words:', failedWords.join(', '));
  }
}

try {
  await main();
} finally {
  libsqlClient.close();
}
