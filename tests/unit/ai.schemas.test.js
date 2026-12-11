import { describe, it, expect } from 'vitest';
import { dictionaryEntryAiSchema } from '../../src/modules/ai/ai.schemas.js';

describe('dictionaryEntryAiSchema', () => {
  const validPayload = {
    word: 'breakfast',
    ipa: '/ˈbrek.fəst/',
    partOfSpeech: 'noun',
    cefrLevel: 'A1',
    vietnameseMeaning: 'bữa ăn sáng',
    simpleDefinitionEn: 'the first meal of the day that you eat in the morning',
    synonyms: ['morning meal'],
    antonyms: [],
    examples: [
      {
        sentenceEn: 'I eat breakfast at 7 a.m. every day.',
        translationVi: 'Tôi ăn sáng lúc 7 giờ mỗi ngày.',
      },
    ],
    collocations: [
      {
        phraseEn: 'have breakfast',
        meaningVi: 'ăn sáng',
      },
    ],
  };

  it('chấp nhận dữ liệu từ điển hợp lệ từ AI', () => {
    const result = dictionaryEntryAiSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
    expect(result.data.word).toBe('breakfast');
    expect(result.data.cefrLevel).toBe('A1');
  });

  it('từ chối khi thiếu trường bắt buộc như vietnameseMeaning hoặc examples', () => {
    const invalid = { ...validPayload, vietnameseMeaning: '', examples: [] };
    const result = dictionaryEntryAiSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });

  it('từ chối khi cefrLevel không nằm trong A1-C2', () => {
    const invalid = { ...validPayload, cefrLevel: 'BEGINNER' };
    const result = dictionaryEntryAiSchema.safeParse(invalid);
    expect(result.success).toBe(false);
  });
});
