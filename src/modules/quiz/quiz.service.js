import { getTodayStatDate } from '../vocabulary/vocabulary.service.js';

export const MIN_VOCAB_FOR_QUIZ = 3;

export class QuizError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'QuizError';
    this.statusCode = statusCode;
  }
}

function normalizeAnswer(text) {
  return String(text || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

const SINGLE_QUESTION_TYPES = [
  'multiple_choice',
  'fill_blank',
  'guess_meaning',
  'vi_to_en',
];

const QUESTION_TYPE_LABELS = {
  multiple_choice: 'Trắc nghiệm chọn nghĩa',
  fill_blank: 'Điền từ vào chỗ trống',
  guess_meaning: 'Đoán nghĩa từ',
  en_to_vi: 'Dịch Anh - Việt',
  vi_to_en: 'Dịch Việt - Anh',
  mixed: 'Tổng hợp các dạng',
};

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function escapeRegExp(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pickDistractors(target, pool, field, needed = 3) {
  const targetVal = normalizeAnswer(target[field]);
  const seen = new Set([targetVal]);
  const result = [];

  for (const item of shuffleArray(pool)) {
    const candidate = String(item[field] || '').trim();
    const normalized = normalizeAnswer(candidate);
    if (!candidate || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(candidate);
    if (result.length >= needed) break;
  }

  return result;
}

function buildBlankSentence(vocab) {
  const word = String(vocab.word || '').trim();
  if (!word || !Array.isArray(vocab.examples) || vocab.examples.length === 0) {
    return null;
  }

  const regex = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i');
  for (const ex of vocab.examples) {
    const sentence = String(ex.sentenceEn || '').trim();
    if (!sentence || !regex.test(sentence)) continue;
    return {
      sentence: sentence.replace(regex, '____'),
      translationVi: String(ex.translationVi || '').trim(),
    };
  }

  return null;
}

function buildMultipleChoiceQuestion(target, pool) {
  const distractors = pickDistractors(target, pool, 'vietnameseMeaning', 3);
  const options = shuffleArray([
    { optionText: target.vietnameseMeaning, isCorrect: true },
    ...distractors.map((text) => ({ optionText: text, isCorrect: false })),
  ]);

  return {
    userVocabularyId: target.id,
    questionType: 'multiple_choice',
    promptText: `Chọn nghĩa tiếng Việt đúng của từ "${target.word}":`,
    blankSentence: null,
    correctAnswer: target.vietnameseMeaning,
    explanationVi: `"${target.word}" (${target.partOfSpeech}) có nghĩa tiếng Việt là "${target.vietnameseMeaning}".`,
    options,
  };
}

export function buildSystemQuizQuestions(selectedVocabs, distractorPool, questionType = 'mixed') {
  const fullPool = [...selectedVocabs, ...distractorPool];

  return selectedVocabs.map((target, index) => {
    const resolvedType =
      questionType === 'mixed'
        ? SINGLE_QUESTION_TYPES[index % SINGLE_QUESTION_TYPES.length]
        : questionType;

    if (resolvedType === 'fill_blank') {
      const blanked = buildBlankSentence(target);
      if (!blanked) {
        return buildMultipleChoiceQuestion(target, fullPool);
      }
      const distractors = pickDistractors(target, fullPool, 'word', 3);
      const options = shuffleArray([
        { optionText: target.word, isCorrect: true },
        ...distractors.map((text) => ({ optionText: text, isCorrect: false })),
      ]);
      const exampleHint = blanked.translationVi ? ` (${blanked.translationVi})` : '';

      return {
        userVocabularyId: target.id,
        questionType: 'fill_blank',
        promptText: 'Điền từ thích hợp vào chỗ trống để hoàn thành câu:',
        blankSentence: blanked.sentence,
        correctAnswer: target.word,
        explanationVi: `"${target.word}" (${target.partOfSpeech}) nghĩa là "${target.vietnameseMeaning}".${exampleHint}`,
        options,
      };
    }

    if (resolvedType === 'guess_meaning') {
      const distractors = pickDistractors(target, fullPool, 'word', 3);
      const options = shuffleArray([
        { optionText: target.word, isCorrect: true },
        ...distractors.map((text) => ({ optionText: text, isCorrect: false })),
      ]);

      return {
        userVocabularyId: target.id,
        questionType: 'guess_meaning',
        promptText: `Đoán từ tiếng Anh có nghĩa là "${target.vietnameseMeaning}":`,
        blankSentence: null,
        correctAnswer: target.word,
        explanationVi: `Nghĩa "${target.vietnameseMeaning}" tương ứng với từ "${target.word}" (${target.partOfSpeech}).`,
        options,
      };
    }

    if (resolvedType === 'vi_to_en') {
      return {
        userVocabularyId: target.id,
        questionType: 'vi_to_en',
        promptText: `Dịch nghĩa tiếng Việt sau sang tiếng Anh: "${target.vietnameseMeaning}"`,
        blankSentence: null,
        correctAnswer: target.word,
        explanationVi: `Nghĩa "${target.vietnameseMeaning}" dịch sang tiếng Anh là "${target.word}".`,
        options: [],
      };
    }

    return buildMultipleChoiceQuestion(target, fullPool);
  });
}

export class QuizService {
  constructor({ quizRepository, aiProvider }) {
    this.quizRepository = quizRepository;
    this.aiProvider = aiProvider;
  }

  async getPracticeHomeData() {
    const [topics, recentAttempts, availableVocabs] = await Promise.all([
      this.quizRepository.listTopics(),
      this.quizRepository.listRecentAttempts(5),
      this.quizRepository.getVocabulariesForQuiz({ limit: 50 }),
    ]);

    return {
      topics,
      recentAttempts,
      vocabCount: availableVocabs.length,
      minRequired: MIN_VOCAB_FOR_QUIZ,
    };
  }

  async generatePracticeQuiz({
    mode = 'system',
    questionType = 'mixed',
    topicId = null,
    status = 'all',
    level = 'all',
    questionCount = 5,
  }) {
    if (mode !== 'system' && mode !== 'ai') {
      throw new QuizError('Chế độ tạo bài luyện tập không hợp lệ.', 400);
    }

    if (mode === 'system') {
      const vocabs = await this.quizRepository.getVocabulariesForQuiz({
        topicId,
        status,
        level,
        limit: Math.max(questionCount, MIN_VOCAB_FOR_QUIZ),
        random: true,
        includeExamples: true,
      });

      if (vocabs.length < MIN_VOCAB_FOR_QUIZ) {
        throw new QuizError(
          `Kho từ vựng hiện có ${vocabs.length} từ phù hợp với bộ lọc. Bạn cần tối thiểu ${MIN_VOCAB_FOR_QUIZ} từ để tạo bài luyện tập.`,
          400
        );
      }

      const actualCount = Math.min(questionCount, vocabs.length);
      const selectedVocabs = vocabs.slice(0, actualCount);
      let distractorPool = [];
      if (vocabs.length < 4 && typeof this.quizRepository.getDistractorPool === 'function') {
        distractorPool = await this.quizRepository.getDistractorPool({
          excludeIds: vocabs.map((v) => v.id),
          limit: 15,
        });
      }

      const questions = buildSystemQuizQuestions(selectedVocabs, distractorPool, questionType);
      const title = `Luyện tập (Hệ thống): ${QUESTION_TYPE_LABELS[questionType] || questionType}`;

      return this.quizRepository.createQuizWithAttempt({
        title,
        questionType,
        generationMode: 'system',
        topicId,
        questions,
      });
    }

    const vocabs = await this.quizRepository.getVocabulariesForQuiz({
      topicId,
      limit: Math.max(questionCount, MIN_VOCAB_FOR_QUIZ),
    });

    if (vocabs.length < MIN_VOCAB_FOR_QUIZ) {
      throw new QuizError(
        `Kho từ vựng hiện có ${vocabs.length} từ phù hợp. Bạn cần lưu tối thiểu ${MIN_VOCAB_FOR_QUIZ} từ trước khi tạo bài luyện tập.`,
        400
      );
    }

    const actualCount = Math.min(questionCount, vocabs.length);
    const aiResult = await this.aiProvider.generateQuizQuestions(
      vocabs.slice(0, actualCount),
      questionType,
      actualCount
    );

    const validVocabIds = new Set(vocabs.map((v) => v.id));
    const fallbackVocabId = vocabs[0].id;
    const sanitizedQuestions = aiResult.questions.map((q) => ({
      ...q,
      userVocabularyId: validVocabIds.has(q.userVocabularyId) ? q.userVocabularyId : fallbackVocabId,
    }));

    const title = `Luyện tập (AI): ${QUESTION_TYPE_LABELS[questionType] || questionType}`;
    return this.quizRepository.createQuizWithAttempt({
      title,
      questionType,
      generationMode: 'ai',
      topicId,
      questions: sanitizedQuestions,
    });
  }

  async getAttempt(attemptId) {
    const details = await this.quizRepository.findAttemptDetails(attemptId);
    if (!details) {
      throw new QuizError('Không tìm thấy phiên luyện tập.', 404);
    }
    return details;
  }

  async submitAnswer({ attemptId, questionId, userAnswer }) {
    const details = await this.getAttempt(attemptId);
    const question = await this.quizRepository.findQuestionInQuiz(details.attempt.quizId, questionId);
    if (!question) {
      throw new QuizError('Câu hỏi không thuộc phiên luyện tập này.', 404);
    }

    const existing = await this.quizRepository.findSubmittedAnswer(attemptId, questionId);
    if (existing) {
      return {
        alreadySubmitted: true,
        isCorrect: Boolean(existing.isCorrect),
        correctAnswer: question.correctAnswer,
        explanationVi: question.explanationVi,
      };
    }

    const isCorrect = normalizeAnswer(userAnswer) === normalizeAnswer(question.correctAnswer);
    await this.quizRepository.saveAnswerAndUpdateProgress({
      attemptId,
      questionId,
      userAnswer: userAnswer.trim(),
      isCorrect,
      statDate: getTodayStatDate(),
    });

    return {
      alreadySubmitted: false,
      isCorrect,
      correctAnswer: question.correctAnswer,
      explanationVi: question.explanationVi,
    };
  }
}
