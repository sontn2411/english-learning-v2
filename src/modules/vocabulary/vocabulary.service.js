export function toSlug(name) {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function getTodayStatDate(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export class VocabularyError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'VocabularyError';
    this.statusCode = statusCode;
  }
}

export class VocabularyService {
  constructor({ vocabularyRepository }) {
    this.vocabularyRepository = vocabularyRepository;
  }

  async listTopics() {
    return this.vocabularyRepository.listTopics();
  }

  async createTopic({ name, description = '' }) {
    const cleanName = name.trim();
    const slug = toSlug(cleanName);
    if (!slug) {
      throw new VocabularyError('Tên chủ đề không hợp lệ.', 400);
    }

    const existing = await this.vocabularyRepository.findTopicBySlug(slug);
    if (existing) {
      throw new VocabularyError(`Chủ đề "${cleanName}" đã tồn tại.`, 409);
    }

    return this.vocabularyRepository.createTopic({
      name: cleanName,
      slug,
      description: description.trim(),
    });
  }

  async saveFromDictionary({ dictionaryEntryId, topicId = null, personalNote = '' }) {
    const dictEntry = await this.vocabularyRepository.findDictionaryEntryById(dictionaryEntryId);
    if (!dictEntry) {
      throw new VocabularyError('Không tìm thấy từ điển tương ứng để lưu.', 404);
    }

    const existing = await this.vocabularyRepository.findByDictionaryEntryId(dictionaryEntryId);
    if (existing) {
      throw new VocabularyError(`Từ "${dictEntry.word}" đã có trong kho từ vựng cá nhân.`, 409);
    }

    return this.vocabularyRepository.createUserVocabulary(
      {
        dictionaryEntryId,
        topicId: topicId || null,
        word: dictEntry.normalizedWord,
        personalNote: personalNote.trim(),
      },
      getTodayStatDate()
    );
  }

  async listVocabularies(filters) {
    return this.vocabularyRepository.listVocabularies(filters);
  }

  async updateVocabulary(id, payload) {
    const existing = await this.vocabularyRepository.findById(id);
    if (!existing) {
      throw new VocabularyError('Không tìm thấy từ vựng trong kho cá nhân.', 404);
    }
    return this.vocabularyRepository.updateUserVocabulary(id, payload);
  }

  async deleteVocabulary(id) {
    const deleted = await this.vocabularyRepository.deleteUserVocabulary(id);
    if (!deleted) {
      throw new VocabularyError('Không tìm thấy từ vựng để xóa.', 404);
    }
    return deleted;
  }
}
