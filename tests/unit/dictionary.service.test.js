import { describe, it, expect, vi } from 'vitest';
import { DictionaryService, normalizeWord } from '../../src/modules/dictionary/dictionary.service.js';
import { AiServiceError } from '../../src/modules/ai/ai.provider.js';

describe('DictionaryService', () => {
  const sampleAiData = {
    word: 'breakfast',
    ipa: '/ˈbrek.fəst/',
    partOfSpeech: 'noun',
    cefrLevel: 'A1',
    vietnameseMeaning: 'bữa sáng',
    simpleDefinitionEn: 'the first meal of the day',
    synonyms: ['morning meal'],
    antonyms: [],
    examples: [{ sentenceEn: 'I have breakfast.', translationVi: 'Tôi ăn sáng.' }],
    collocations: [{ phraseEn: 'have breakfast', meaningVi: 'ăn sáng' }],
  };

  it('chuẩn hóa từ khóa về chữ thường và bỏ khoảng trắng thừa', () => {
    expect(normalizeWord('  Ice   Cream  ')).toBe('ice cream');
  });

  it('trả về từ cache DB nếu đã tồn tại và không gọi AiProvider', async () => {
    const repo = {
      findByNormalizedWord: vi.fn().mockResolvedValue({ id: 1, ...sampleAiData, isSaved: false }),
      createEntry: vi.fn(),
    };
    const aiProvider = { lookupWord: vi.fn() };

    const service = new DictionaryService({ dictionaryRepository: repo, aiProvider });
    const result = await service.lookupWord('  Breakfast ');

    expect(result.source).toBe('cache');
    expect(result.entry.word).toBe('breakfast');
    expect(aiProvider.lookupWord).not.toHaveBeenCalled();
    expect(repo.createEntry).not.toHaveBeenCalled();
  });

  it('gọi AiProvider và lưu vào DB khi chưa có trong cache', async () => {
    const repo = {
      findByNormalizedWord: vi.fn().mockResolvedValue(null),
      createEntry: vi.fn().mockResolvedValue({ id: 2, ...sampleAiData, isSaved: false }),
    };
    const aiProvider = { lookupWord: vi.fn().mockResolvedValue(sampleAiData) };

    const service = new DictionaryService({
      dictionaryRepository: repo,
      aiProvider,
      aiModel: 'gemini-2.5-flash',
    });
    const result = await service.lookupWord('breakfast');

    expect(result.source).toBe('ai');
    expect(aiProvider.lookupWord).toHaveBeenCalledWith('breakfast');
    expect(repo.createEntry).toHaveBeenCalledTimes(1);
  });

  it('ném lỗi AiServiceError khi AiProvider thất bại', async () => {
    const repo = {
      findByNormalizedWord: vi.fn().mockResolvedValue(null),
      createEntry: vi.fn(),
    };
    const aiProvider = {
      lookupWord: vi.fn().mockRejectedValue(new AiServiceError('AI lỗi', { statusCode: 502 })),
    };

    const service = new DictionaryService({ dictionaryRepository: repo, aiProvider });
    await expect(service.lookupWord('breakfast')).rejects.toThrow('AI lỗi');
    expect(repo.createEntry).not.toHaveBeenCalled();
  });
});
