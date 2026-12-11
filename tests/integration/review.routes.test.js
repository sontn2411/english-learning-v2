import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createTestDb } from '../helpers/testDb.js';

describe('Review SSR Routes', () => {
  let cleanup;
  let db;
  let app;

  const words = [
    { word: 'apple', meaning: 'quả táo' },
    { word: 'banana', meaning: 'quả chuối' },
  ];

  beforeEach(async () => {
    ({ cleanup, db } = await createTestDb());
    const mockAiProvider = {
      lookupWord: vi.fn(async (w) => {
        const found = words.find((item) => item.word === w) || words[0];
        return {
          word: found.word,
          ipa: '/test/',
          partOfSpeech: 'noun',
          cefrLevel: 'A1',
          vietnameseMeaning: found.meaning,
          simpleDefinitionEn: `simple meaning of ${found.word}`,
          synonyms: [],
          antonyms: [],
          examples: [{ sentenceEn: `This is ${found.word}.`, translationVi: `Đây là ${found.meaning}.` }],
          collocations: [],
        };
      }),
    };
    app = createApp({ db, aiProvider: mockAiProvider });
  });

  afterEach(async () => {
    await cleanup();
  });

  it('GET /review hiển thị từ cần ôn và ưu tiên từ hay sai lên trước', async () => {
    for (let i = 0; i < words.length; i += 1) {
      await request(app).post('/dictionary/lookup').type('form').send({ word: words[i].word });
      await request(app).post('/vocabulary/save').type('form').send({ dictionaryEntryId: i + 1 });
    }

    // Trả lời sai từ 1 (apple) -> wrongCount = 1, nextReviewAt = now (vẫn đến hạn và được ưu tiên)
    const submitWrong = await request(app)
      .post('/review/submit')
      .type('form')
      .send({ userVocabularyId: '1', isCorrect: 'false' });
    expect(submitWrong.status).toBe(302);
    expect(submitWrong.headers.location).toBe('/review?notice=wrong');

    // Trả lời đúng từ 2 (banana) -> giãn lịch sang +1 ngày (không còn đến hạn ngay)
    const submitCorrect = await request(app)
      .post('/review/submit')
      .type('form')
      .send({ userVocabularyId: '2', isCorrect: 'true' });
    expect(submitCorrect.status).toBe(302);
    expect(submitCorrect.headers.location).toBe('/review?notice=correct');

    // Trang /review lúc này chỉ còn apple (sai 1 lần) là thẻ hiện tại
    const reviewPage = await request(app).get('/review');
    expect(reviewPage.status).toBe(200);
    expect(reviewPage.text).toContain('apple');
    expect(reviewPage.text).toContain('sai 1 lần');
  });
});
