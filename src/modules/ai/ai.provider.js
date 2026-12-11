export class AiServiceError extends Error {
  constructor(message, { code = 'AI_SERVICE_ERROR', statusCode = 502, cause } = {}) {
    super(message, { cause });
    this.name = 'AiServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Contract cho lớp tích hợp AI.
 * Business Service chỉ phụ thuộc vào interface này, không phụ thuộc trực tiếp vào SDK cụ thể.
 */
export class AiProvider {
  /**
   * @param {string} _word
   * @returns {Promise<import('./ai.schemas.js').DictionaryEntryAi>}
   */
  async lookupWord(_word) {
    throw new Error('Method lookupWord() must be implemented');
  }

  /**
   * @param {Array<{ id: number, word: string, vietnameseMeaning: string, partOfSpeech: string }>} _vocabList
   * @param {string} _questionType
   * @param {number} _count
   * @returns {Promise<import('./ai.schemas.js').QuizQuestionsAi>}
   */
  async generateQuizQuestions(_vocabList, _questionType, _count) {
    throw new Error('Method generateQuizQuestions() must be implemented');
  }

  /**
   * @param {{ promptText: string, correctAnswer: string, word: string }} _question
   * @param {string} _userAnswer
   * @returns {Promise<import('./ai.schemas.js').AnswerExplanationAi>}
   */
  async explainAnswer(_question, _userAnswer) {
    throw new Error('Method explainAnswer() must be implemented');
  }
}
