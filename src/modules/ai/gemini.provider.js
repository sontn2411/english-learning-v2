import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../../config/env.js';
import { AiProvider, AiServiceError } from './ai.provider.js';
import {
  dictionaryEntryAiSchema,
  quizQuestionsAiSchema,
  answerExplanationAiSchema,
} from './ai.schemas.js';

const RETRY_DELAYS_MS = [1000, 2000];

const DICTIONARY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    word: { type: Type.STRING },
    ipa: { type: Type.STRING },
    partOfSpeech: { type: Type.STRING },
    cefrLevel: { type: Type.STRING, enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
    vietnameseMeaning: { type: Type.STRING },
    simpleDefinitionEn: { type: Type.STRING },
    synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
    antonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
    examples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          sentenceEn: { type: Type.STRING },
          translationVi: { type: Type.STRING },
        },
        required: ['sentenceEn', 'translationVi'],
      },
    },
    collocations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phraseEn: { type: Type.STRING },
          meaningVi: { type: Type.STRING },
        },
        required: ['phraseEn', 'meaningVi'],
      },
    },
  },
  required: [
    'word',
    'ipa',
    'partOfSpeech',
    'cefrLevel',
    'vietnameseMeaning',
    'simpleDefinitionEn',
    'synonyms',
    'antonyms',
    'examples',
    'collocations',
  ],
};

const QUIZ_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          userVocabularyId: { type: Type.INTEGER },
          questionType: {
            type: Type.STRING,
            enum: ['multiple_choice', 'fill_blank', 'guess_meaning', 'en_to_vi', 'vi_to_en'],
          },
          promptText: { type: Type.STRING },
          blankSentence: { type: Type.STRING, nullable: true },
          correctAnswer: { type: Type.STRING },
          explanationVi: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                optionText: { type: Type.STRING },
                isCorrect: { type: Type.BOOLEAN },
              },
              required: ['optionText', 'isCorrect'],
            },
          },
        },
        required: ['userVocabularyId', 'questionType', 'promptText', 'correctAnswer', 'explanationVi'],
      },
    },
  },
  required: ['questions'],
};

const EXPLANATION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isCorrect: { type: Type.BOOLEAN },
    explanationVi: { type: Type.STRING },
  },
  required: ['isCorrect', 'explanationVi'],
};

function isTransientError(error) {
  if (!error) return false;
  if (error.name === 'AbortError' || error.code === 'AI_TIMEOUT') return true;
  const status = error.status || error.statusCode;
  if (status === 429 || (status >= 500 && status < 600)) return true;
  const msg = String(error.message || '').toLowerCase();
  return msg.includes('timeout') || msg.includes('econnreset') || msg.includes('rate limit');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class GeminiProvider extends AiProvider {
  constructor({
    apiKey = env.GEMINI_API_KEY,
    model = env.GEMINI_MODEL,
    timeoutMs = env.AI_TIMEOUT_MS,
    client = null,
    onUsage = null,
  } = {}) {
    super();
    this.apiKey = apiKey;
    this.model = model;
    this.timeoutMs = timeoutMs;
    this.client = client;
    this.onUsage = typeof onUsage === 'function' ? onUsage : null;
  }

  getClient() {
    if (this.client) return this.client;
    if (!this.apiKey) {
      throw new AiServiceError('Chưa cấu hình GEMINI_API_KEY ở máy chủ.', {
        code: 'AI_CONFIG_MISSING',
        statusCode: 503,
      });
    }
    this.client = new GoogleGenAI({ apiKey: this.apiKey });
    return this.client;
  }

  async callStructuredJson(prompt, responseSchema, zodSchema, feature = 'unknown') {
    const ai = this.getClient();
    let lastError;

    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
      let timerId;
      try {
        const timeoutPromise = new Promise((_, reject) => {
          timerId = setTimeout(() => {
            const err = new AiServiceError('Dịch vụ AI phản hồi quá chậm. Vui lòng thử lại.', {
              code: 'AI_TIMEOUT',
              statusCode: 504,
            });
            reject(err);
          }, this.timeoutMs);
        });

        const apiPromise = ai.models.generateContent({
          model: this.model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema,
            temperature: 0.3,
          },
        });

        const response = await Promise.race([apiPromise, timeoutPromise]);
        const rawText = typeof response?.text === 'function' ? response.text() : response?.text;

        if (!rawText) {
          throw new AiServiceError('AI không trả về dữ liệu hợp lệ.', {
            code: 'AI_EMPTY_RESPONSE',
            statusCode: 502,
          });
        }

        const parsedJson = JSON.parse(rawText);
        const validated = zodSchema.safeParse(parsedJson);

        if (!validated.success) {
          throw new AiServiceError('Dữ liệu AI trả về không đạt chuẩn kiểm tra.', {
            code: 'AI_VALIDATION_FAILED',
            statusCode: 502,
            cause: validated.error,
          });
        }

        const usage = response?.usageMetadata;
        if (usage && this.onUsage) {
          const promptTokens = Number(usage.promptTokenCount || 0);
          const completionTokens = Number(usage.candidatesTokenCount || 0);
          const totalTokens = Number(usage.totalTokenCount || promptTokens + completionTokens);
          Promise.resolve(
            this.onUsage({
              feature,
              model: this.model,
              promptTokens,
              completionTokens,
              totalTokens,
            })
          ).catch(() => {});
        }

        return validated.data;
      } catch (error) {
        lastError = error;
        if (attempt < RETRY_DELAYS_MS.length && isTransientError(error)) {
          await sleep(RETRY_DELAYS_MS[attempt]);
          continue;
        }
        break;
      } finally {
        clearTimeout(timerId);
      }
    }

    if (lastError instanceof AiServiceError) {
      throw lastError;
    }

    throw new AiServiceError('Không thể kết nối tới dịch vụ AI. Vui lòng thử lại sau.', {
      code: 'AI_REQUEST_FAILED',
      statusCode: 502,
      cause: lastError,
    });
  }

  async lookupWord(word) {
    const prompt = `Bạn là giáo viên tiếng Anh dạy người Việt trình độ A1-A2.
Hãy tra cứu từ tiếng Anh: "${word}".
Yêu cầu:
- Nghĩa tiếng Việt ngắn gọn, dễ hiểu.
- Định nghĩa tiếng Anh đơn giản ở mức A1-A2.
- Phiên âm IPA chuẩn.
- Loại từ (noun, verb, adjective, adverb...).
- Trình độ CEFR (A1, A2, B1, B2, C1 hoặc C2).
- 1 đến 3 câu ví dụ đơn giản kèm bản dịch tiếng Việt tự nhiên.
- Tối đa 5 từ đồng nghĩa và 5 từ trái nghĩa (có thể rỗng nếu không phù hợp).
- Tối đa 4 cụm từ thường đi cùng (collocations) kèm nghĩa tiếng Việt.`;

    return this.callStructuredJson(prompt, DICTIONARY_RESPONSE_SCHEMA, dictionaryEntryAiSchema, 'dictionary_lookup');
  }

  async generateQuizQuestions(vocabList, questionType, count) {
    const vocabSummary = vocabList
      .map(
        (v) =>
          `- id=${v.id}, word="${v.word}", meaning="${v.vietnameseMeaning}", pos="${v.partOfSpeech}"`
      )
      .join('\n');

    const prompt = `Bạn là giáo viên tiếng Anh dạy người Việt trình độ A1-A2.
Hãy tạo ${count} câu hỏi luyện tập từ vựng thuộc loại "${questionType}" dựa trên danh sách từ sau:
${vocabSummary}

Quy tắc:
- Nếu questionType là "mixed", phân bổ đều các loại: multiple_choice, fill_blank, guess_meaning, en_to_vi, vi_to_en.
- Mỗi câu hỏi PHẢI gắn đúng userVocabularyId từ danh sách trên.
- Với multiple_choice hoặc guess_meaning: cung cấp đúng 4 options, trong đó có đúng 1 option isCorrect=true khớp với correctAnswer.
- Với fill_blank: promptText hướng dẫn bằng tiếng Việt, blankSentence chứa câu có chỗ trống "____", correctAnswer là từ cần điền.
- Với en_to_vi và vi_to_en: promptText rõ ràng bằng tiếng Việt, correctAnswer ngắn gọn.
- explanationVi giải thích ngắn gọn, dễ hiểu bằng tiếng Việt vì sao đáp án đúng.`;

    return this.callStructuredJson(prompt, QUIZ_RESPONSE_SCHEMA, quizQuestionsAiSchema, 'quiz_generate');
  }

  async explainAnswer(question, userAnswer) {
    const prompt = `Bạn là giáo viên tiếng Anh cho người Việt trình độ A1-A2.
Câu hỏi: "${question.promptText}"
Từ mục tiêu: "${question.word}"
Đáp án chuẩn: "${question.correctAnswer}"
Câu trả lời của người học: "${userAnswer}"

Hãy chấm xem câu trả lời của người học có chấp nhận được (đúng nghĩa/đúng chính tả cơ bản) hay không và viết giải thích ngắn gọn bằng tiếng Việt.`;

    return this.callStructuredJson(prompt, EXPLANATION_RESPONSE_SCHEMA, answerExplanationAiSchema, 'answer_explain');
  }
}
