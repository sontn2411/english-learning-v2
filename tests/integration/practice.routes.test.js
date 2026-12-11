import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { AiServiceError } from '../../src/modules/ai/ai.provider.js';
import { createTestDb } from '../helpers/testDb.js';

describe('Practice SSR Routes', () => {
  let cleanup;
  let db;
  let app;
  let mockAiProvider;

  const words = [
    { word: 'apple', meaning: 'quả táo' },
    { word: 'book', meaning: 'quyển sách' },
    { word: 'water', meaning: 'nước' },
  ];

  beforeEach(async () => {
    ({ cleanup, db } = await createTestDb());
    mockAiProvider = {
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
      generateQuizQuestions: vi.fn(async (vocabList) => ({
        questions: vocabList.map((v, idx) => ({
          userVocabularyId: v.id,
          questionType: idx === 0 ? 'multiple_choice' : 'fill_blank',
          promptText: `Chọn nghĩa của "${v.word}"`,
          blankSentence: idx === 0 ? null : `I like ____.`,
          correctAnswer: idx === 0 ? v.vietnameseMeaning : v.word,
          explanationVi: `Giải thích cho từ ${v.word}: ${v.vietnameseMeaning}.`,
          options:
            idx === 0
              ? [
                  { optionText: v.vietnameseMeaning, isCorrect: true },
                  { optionText: 'sai 1', isCorrect: false },
                ]
              : [],
        })),
      })),
    };
    app = createApp({ db, aiProvider: mockAiProvider });
  });

  afterEach(async () => {
    await cleanup();
  });

  it('tạo bài luyện tập từ kho từ vựng, nộp câu trả lời và xem giải thích tiếng Việt', async () => {
    for (let i = 0; i < words.length; i += 1) {
      await request(app).post('/dictionary/lookup').type('form').send({ word: words[i].word });
      await request(app).post('/vocabulary/save').type('form').send({ dictionaryEntryId: i + 1 });
    }

    const genRes = await request(app)
      .post('/practice/generate')
      .type('form')
      .send({ mode: 'ai', questionType: 'mixed', questionCount: '3' });
    expect(genRes.status).toBe(302);
    expect(genRes.headers.location).toBe('/practice/attempts/1');

    const pageRes = await request(app).get('/practice/attempts/1');
    expect(pageRes.status).toBe(200);
    expect(pageRes.text).toContain('Chọn nghĩa của');
    expect(pageRes.text).toContain('Nguồn: AI tạo');

    // Lấy đáp án đúng cho câu 1 từ DB thông qua form submit
    const answerRes = await request(app)
      .post('/practice/attempts/1/answer')
      .type('form')
      .send({ questionId: '1', userAnswer: 'quả táo', step: '1' });
    expect(answerRes.status).toBe(302);
    expect(answerRes.headers.location).toBe('/practice/attempts/1?step=1');

    const afterRes = await request(app).get(answerRes.headers.location);
    expect(afterRes.status).toBe(200);
    expect(afterRes.text).toContain('Giải thích:');
    expect(afterRes.text).toContain('Câu tiếp theo');
  });

  it('tạo bài luyện tập ngẫu nhiên từ hệ thống không cần gọi AI và hỗ trợ lọc status/level', async () => {
    for (let i = 0; i < words.length; i += 1) {
      await request(app).post('/dictionary/lookup').type('form').send({ word: words[i].word });
      await request(app).post('/vocabulary/save').type('form').send({ dictionaryEntryId: i + 1 });
    }

    const genRes = await request(app)
      .post('/practice/generate')
      .type('form')
      .send({ mode: 'system', questionType: 'fill_blank', status: 'new', level: 'A1', questionCount: '3' });
    expect(genRes.status).toBe(302);
    expect(genRes.headers.location).toBe('/practice/attempts/1');
    expect(mockAiProvider.generateQuizQuestions).not.toHaveBeenCalled();

    const pageRes = await request(app).get('/practice/attempts/1');
    expect(pageRes.status).toBe(200);
    expect(pageRes.text).toContain('Nguồn: Hệ thống');
    expect(pageRes.text).toContain('____');
  });

  it('hiển thị lỗi qua Toast khi tab AI gặp lỗi hoặc tab Hệ thống lọc không đủ 3 từ', async () => {
    for (let i = 0; i < words.length; i += 1) {
      await request(app).post('/dictionary/lookup').type('form').send({ word: words[i].word });
      await request(app).post('/vocabulary/save').type('form').send({ dictionaryEntryId: i + 1 });
    }

    // Lọc level C2 không có từ nào -> lỗi ở tab system
    const sysErrRes = await request(app)
      .post('/practice/generate')
      .type('form')
      .send({ mode: 'system', questionType: 'mixed', level: 'C2', questionCount: '3' });
    expect(sysErrRes.status).toBe(302);
    expect(sysErrRes.headers.location).toContain('/practice?tab=system&error=');

    // Tab AI gặp lỗi -> không fallback sang system mà báo lỗi ở tab AI
    mockAiProvider.generateQuizQuestions.mockRejectedValueOnce(new AiServiceError('Chưa cấu hình GEMINI_API_KEY.'));
    const aiErrRes = await request(app)
      .post('/practice/generate')
      .type('form')
      .send({ mode: 'ai', questionType: 'mixed', questionCount: '3' });
    expect(aiErrRes.status).toBe(302);
    expect(aiErrRes.headers.location).toContain('/practice?tab=ai&error=');

    const errPage = await request(app).get(aiErrRes.headers.location);
    expect(errPage.status).toBe(200);
    expect(errPage.text).toContain('Chưa cấu hình GEMINI_API_KEY.');
    expect(errPage.text).toContain('data-toast-type="error"');
  });
});
