import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createTestDb } from '../helpers/testDb.js';

describe('Dashboard SSR Route', () => {
  let cleanup;
  let db;
  let app;

  beforeEach(async () => {
    ({ cleanup, db } = await createTestDb());
    const mockAiProvider = {
      lookupWord: vi.fn().mockResolvedValue({
        word: 'morning',
        ipa: '/ˈmɔːr.nɪŋ/',
        partOfSpeech: 'noun',
        cefrLevel: 'A1',
        vietnameseMeaning: 'buổi sáng',
        simpleDefinitionEn: 'the early part of the day',
        synonyms: [],
        antonyms: [],
        examples: [{ sentenceEn: 'Good morning!', translationVi: 'Chào buổi sáng!' }],
        collocations: [],
      }),
    };
    app = createApp({ db, aiProvider: mockAiProvider });
  });

  afterEach(async () => {
    await cleanup();
  });

  it('GET / hiển thị trạng thái trống cho người mới và cập nhật chính xác số liệu sau khi học', async () => {
    const emptyRes = await request(app).get('/');
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.text).toContain('Tra cứu từ đầu tiên');

    await request(app).post('/dictionary/lookup').type('form').send({ word: 'morning' });
    await request(app).post('/vocabulary/save').type('form').send({ dictionaryEntryId: 1 });
    await request(app)
      .post('/review/submit')
      .type('form')
      .send({ userVocabularyId: '1', isCorrect: 'false' });

    const filledRes = await request(app).get('/');
    expect(filledRes.status).toBe(200);
    expect(filledRes.text).toContain('morning');
    expect(filledRes.text).toContain('Tổng số từ đã lưu');
    expect(filledRes.text).toContain('Cần ôn tập hôm nay');
  });
});
