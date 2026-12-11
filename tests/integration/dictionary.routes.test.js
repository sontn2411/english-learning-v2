import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createTestDb } from '../helpers/testDb.js';

describe('Dictionary SSR Routes', () => {
  let cleanup;
  let db;
  let mockAiProvider;
  let app;

  const mockEntry = {
    word: 'breakfast',
    ipa: '/ˈbrek.fəst/',
    partOfSpeech: 'noun',
    cefrLevel: 'A1',
    vietnameseMeaning: 'bữa ăn sáng',
    simpleDefinitionEn: 'the first meal of the day',
    synonyms: ['morning meal'],
    antonyms: ['dinner'],
    examples: [{ sentenceEn: 'I eat breakfast at 7 a.m.', translationVi: 'Tôi ăn sáng lúc 7 giờ sáng.' }],
    collocations: [{ phraseEn: 'have breakfast', meaningVi: 'ăn sáng' }],
  };

  beforeEach(async () => {
    ({ cleanup, db } = await createTestDb());
    mockAiProvider = {
      lookupWord: vi.fn().mockResolvedValue(mockEntry),
    };
    app = createApp({ db, aiProvider: mockAiProvider });
  });

  afterEach(async () => {
    await cleanup();
  });

  it('GET /dictionary hiển thị trang tra cứu từ điển tiếng Việt', async () => {
    const res = await request(app).get('/dictionary');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Từ điển tiếng Anh AI');
  });

  it('POST /dictionary/lookup hiển thị đầy đủ 9 thông tin và cache cho lần tra cứu thứ 2', async () => {
    const res1 = await request(app).post('/dictionary/lookup').type('form').send({ word: 'breakfast' });

    expect(res1.status).toBe(200);
    expect(res1.text).toContain('breakfast');
    expect(res1.text).toContain('/ˈbrek.fəst/');
    expect(res1.text).toContain('bữa ăn sáng');
    expect(res1.text).toContain('the first meal of the day');
    expect(res1.text).toContain('have breakfast');
    expect(res1.text).toContain('morning meal');
    expect(res1.text).toContain('dinner');
    expect(mockAiProvider.lookupWord).toHaveBeenCalledTimes(1);

    const res2 = await request(app).post('/dictionary/lookup').type('form').send({ word: 'BREAKFAST' });
    expect(res2.status).toBe(200);
    expect(res2.text).toContain('bữa ăn sáng');
    expect(mockAiProvider.lookupWord).toHaveBeenCalledTimes(1);
  });

  it('POST /dictionary/lookup trả về 400 khi từ không hợp lệ', async () => {
    const res = await request(app).post('/dictionary/lookup').type('form').send({ word: '12345@@@' });
    expect(res.status).toBe(400);
    expect(res.text).toContain('Chỉ hỗ trợ tra cứu từ tiếng Anh');
  });
});
