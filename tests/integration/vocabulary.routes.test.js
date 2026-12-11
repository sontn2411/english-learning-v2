import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createTestDb } from '../helpers/testDb.js';

describe('Vocabulary SSR Routes', () => {
  let cleanup;
  let db;
  let app;

  const mockEntry = {
    word: 'apple',
    ipa: '/ˈæp.əl/',
    partOfSpeech: 'noun',
    cefrLevel: 'A1',
    vietnameseMeaning: 'quả táo',
    simpleDefinitionEn: 'a round red or green fruit',
    synonyms: [],
    antonyms: [],
    examples: [{ sentenceEn: 'I like eating an apple.', translationVi: 'Tôi thích ăn táo.' }],
    collocations: [],
  };

  beforeEach(async () => {
    ({ cleanup, db } = await createTestDb());
    const mockAiProvider = { lookupWord: vi.fn().mockResolvedValue(mockEntry) };
    app = createApp({ db, aiProvider: mockAiProvider });
  });

  afterEach(async () => {
    await cleanup();
  });

  it('luồng đầy đủ: tra từ -> lưu vào kho -> lọc -> cập nhật -> tạo chủ đề -> xóa', async () => {
    // 1. Tra cứu từ để tạo dictionaryEntry
    await request(app).post('/dictionary/lookup').type('form').send({ word: 'apple' });

    // 2. Lưu từ vào kho cá nhân
    const saveRes = await request(app).post('/vocabulary/save').type('form').send({ dictionaryEntryId: 1 });
    expect(saveRes.status).toBe(302);
    expect(saveRes.headers.location).toBe('/vocabulary?notice=saved');

    // 3. Lưu trùng phải báo lỗi
    const dupRes = await request(app).post('/vocabulary/save').type('form').send({ dictionaryEntryId: 1 });
    expect(dupRes.status).toBe(302);
    expect(dupRes.headers.location).toContain('/vocabulary?error=');

    // 4. Tạo chủ đề mới
    const topicRes = await request(app).post('/topics').type('form').send({ name: 'Trái cây' });
    expect(topicRes.status).toBe(302);
    expect(topicRes.headers.location).toBe('/vocabulary?notice=topic_created');

    // 5. Cập nhật trạng thái và ghi chú
    const updateRes = await request(app)
      .post('/vocabulary/1/update')
      .type('form')
      .send({ topicId: '1', memorizationStatus: 'learning', personalNote: 'táo đỏ' });
    expect(updateRes.status).toBe(302);
    expect(updateRes.headers.location).toBe('/vocabulary?notice=updated');

    // 6. Lọc trên GET /vocabulary
    const listRes = await request(app).get('/vocabulary?q=app&status=learning');
    expect(listRes.status).toBe(200);
    expect(listRes.text).toContain('apple');
    expect(listRes.text).toContain('táo đỏ');

    // 7. Xóa từ
    const delRes = await request(app).post('/vocabulary/1/delete');
    expect(delRes.status).toBe(302);
    expect(delRes.headers.location).toBe('/vocabulary?notice=deleted');
  });
});
