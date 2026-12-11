import { describe, it, expect, vi } from 'vitest';
import { VocabularyService, toSlug } from '../../src/modules/vocabulary/vocabulary.service.js';

describe('VocabularyService', () => {
  it('chuyển tên chủ đề tiếng Việt thành slug chuẩn', () => {
    expect(toSlug('Đời sống hàng ngày')).toBe('doi-song-hang-ngay');
  });

  it('ngăn lưu trùng từ vựng đã tồn tại trong kho cá nhân', async () => {
    const repo = {
      findDictionaryEntryById: vi.fn().mockResolvedValue({ id: 1, word: 'apple', normalizedWord: 'apple' }),
      findByDictionaryEntryId: vi.fn().mockResolvedValue({ id: 10, dictionaryEntryId: 1 }),
      createUserVocabulary: vi.fn(),
    };
    const service = new VocabularyService({ vocabularyRepository: repo });

    await expect(service.saveFromDictionary({ dictionaryEntryId: 1 })).rejects.toThrow(
      'đã có trong kho từ vựng cá nhân'
    );
    expect(repo.createUserVocabulary).not.toHaveBeenCalled();
  });

  it('lưu từ mới khi hợp lệ và chưa tồn tại', async () => {
    const repo = {
      findDictionaryEntryById: vi.fn().mockResolvedValue({ id: 1, word: 'apple', normalizedWord: 'apple' }),
      findByDictionaryEntryId: vi.fn().mockResolvedValue(null),
      createUserVocabulary: vi.fn().mockResolvedValue({ id: 11, word: 'apple', memorizationStatus: 'new' }),
    };
    const service = new VocabularyService({ vocabularyRepository: repo });

    const saved = await service.saveFromDictionary({ dictionaryEntryId: 1, personalNote: 'quả táo' });
    expect(saved.word).toBe('apple');
    expect(repo.createUserVocabulary).toHaveBeenCalledTimes(1);
  });

  it('ngăn tạo chủ đề trùng lặp', async () => {
    const repo = {
      findTopicBySlug: vi.fn().mockResolvedValue({ id: 1, slug: 'gia-dinh' }),
      createTopic: vi.fn(),
    };
    const service = new VocabularyService({ vocabularyRepository: repo });

    await expect(service.createTopic({ name: 'Gia đình' })).rejects.toThrow('đã tồn tại');
    expect(repo.createTopic).not.toHaveBeenCalled();
  });
});
