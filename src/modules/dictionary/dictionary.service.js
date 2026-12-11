import { env } from '../../config/env.js';

export function normalizeWord(rawWord) {
  return String(rawWord || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export class DictionaryService {
  constructor({ dictionaryRepository, aiProvider, aiModel = env.GEMINI_MODEL }) {
    this.dictionaryRepository = dictionaryRepository;
    this.aiProvider = aiProvider;
    this.aiModel = aiModel;
  }

  async lookupWord(rawWord) {
    const normalizedWord = normalizeWord(rawWord);

    const cached = await this.dictionaryRepository.findByNormalizedWord(normalizedWord);
    if (cached) {
      return { entry: cached, source: 'cache' };
    }

    const aiData = await this.aiProvider.lookupWord(normalizedWord);
    const savedEntry = await this.dictionaryRepository.createEntry(
      { ...aiData, word: aiData.word || normalizedWord },
      this.aiModel
    );

    return { entry: savedEntry, source: 'ai' };
  }
}
