import { describe, it, expect, vi } from 'vitest';
import { QuizService, buildSystemQuizQuestions } from '../../src/modules/quiz/quiz.service.js';
import { quizQuestionsAiSchema } from '../../src/modules/ai/ai.schemas.js';

describe('QuizService & quizQuestionsAiSchema', () => {
  it('từ chối tạo quiz khi kho từ vựng có ít hơn 3 từ', async () => {
    const repo = {
      getVocabulariesForQuiz: vi.fn().mockResolvedValue([{ id: 1, word: 'apple' }]),
    };
    const aiProvider = { generateQuizQuestions: vi.fn() };
    const service = new QuizService({ quizRepository: repo, aiProvider });

    await expect(service.generatePracticeQuiz({ questionType: 'mixed', questionCount: 5 })).rejects.toThrow(
      'tối thiểu 3 từ'
    );
    expect(aiProvider.generateQuizQuestions).not.toHaveBeenCalled();
  });

  it('validate schema câu hỏi AI thành công với dữ liệu hợp lệ', () => {
    const parsed = quizQuestionsAiSchema.safeParse({
      questions: [
        {
          userVocabularyId: 1,
          questionType: 'multiple_choice',
          promptText: 'Nghĩa của từ "apple" là gì?',
          correctAnswer: 'quả táo',
          explanationVi: '"Apple" nghĩa là quả táo.',
          options: [
            { optionText: 'quả táo', isCorrect: true },
            { optionText: 'quả chuối', isCorrect: false },
          ],
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it('chấm điểm không phân biệt chữ hoa/thường và khoảng trắng thừa', async () => {
    const repo = {
      findAttemptDetails: vi.fn().mockResolvedValue({ attempt: { id: 1, quizId: 10 }, questions: [] }),
      findQuestionInQuiz: vi.fn().mockResolvedValue({
        id: 5,
        correctAnswer: 'breakfast',
        explanationVi: 'Bữa ăn sáng là breakfast.',
      }),
      findSubmittedAnswer: vi.fn().mockResolvedValue(null),
      saveAnswerAndUpdateProgress: vi.fn().mockResolvedValue({ id: 1, score: 1 }),
    };

    const service = new QuizService({ quizRepository: repo, aiProvider: {} });
    const res = await service.submitAnswer({ attemptId: 1, questionId: 5, userAnswer: '  BREAKFAST ' });

    expect(res.isCorrect).toBe(true);
    expect(res.explanationVi).toBe('Bữa ăn sáng là breakfast.');
    expect(repo.saveAnswerAndUpdateProgress).toHaveBeenCalledTimes(1);
  });

  it('chế độ system tự sinh đủ 5 dạng câu hỏi và fallback fill_blank sang multiple_choice khi thiếu ví dụ', () => {
    const sampleVocabs = [
      {
        id: 1,
        word: 'apple',
        vietnameseMeaning: 'quả táo',
        partOfSpeech: 'noun',
        examples: [{ sentenceEn: 'I eat an apple every day.', translationVi: 'Tôi ăn táo mỗi ngày.' }],
      },
      {
        id: 2,
        word: 'book',
        vietnameseMeaning: 'quyển sách',
        partOfSpeech: 'noun',
        examples: [],
      },
      {
        id: 3,
        word: 'water',
        vietnameseMeaning: 'nước',
        partOfSpeech: 'noun',
        examples: [],
      },
      {
        id: 4,
        word: 'run',
        vietnameseMeaning: 'chạy',
        partOfSpeech: 'verb',
        examples: [],
      },
    ];

    const fillQuestions = buildSystemQuizQuestions(sampleVocabs.slice(0, 2), sampleVocabs.slice(2), 'fill_blank');
    expect(fillQuestions[0].questionType).toBe('fill_blank');
    expect(fillQuestions[0].blankSentence).toBe('I eat an ____ every day.');
    expect(fillQuestions[0].correctAnswer).toBe('apple');
    expect(fillQuestions[0].options).toHaveLength(4);

    // Từ thứ 2 không có ví dụ -> tự động fallback sang multiple_choice
    expect(fillQuestions[1].questionType).toBe('multiple_choice');
    expect(fillQuestions[1].correctAnswer).toBe('quyển sách');
    expect(fillQuestions[1].options).toHaveLength(4);

    const mixedQuestions = buildSystemQuizQuestions(sampleVocabs, [], 'mixed');
    expect(mixedQuestions).toHaveLength(4);
    expect(mixedQuestions[0].questionType).toBe('multiple_choice');
    expect(mixedQuestions[1].questionType).toBe('multiple_choice'); // index 1 là fill_blank nhưng thiếu ví dụ -> fallback
    expect(mixedQuestions[2].questionType).toBe('guess_meaning');
    expect(mixedQuestions[3].questionType).toBe('vi_to_en');

    // Nếu truyền en_to_vi ở chế độ hệ thống sẽ fallback sang multiple_choice (không sinh câu nhập nghĩa tiếng Việt)
    const fallbackEnToVi = buildSystemQuizQuestions([sampleVocabs[0]], sampleVocabs.slice(1), 'en_to_vi');
    expect(fallbackEnToVi[0].questionType).toBe('multiple_choice');
  });

  it('chế độ system lọc theo status/level và không gọi AI provider', async () => {
    const mockVocabs = [
      { id: 1, word: 'apple', vietnameseMeaning: 'quả táo', partOfSpeech: 'noun', examples: [] },
      { id: 2, word: 'book', vietnameseMeaning: 'quyển sách', partOfSpeech: 'noun', examples: [] },
      { id: 3, word: 'water', vietnameseMeaning: 'nước', partOfSpeech: 'noun', examples: [] },
    ];
    const repo = {
      getVocabulariesForQuiz: vi.fn().mockResolvedValue(mockVocabs),
      getDistractorPool: vi.fn().mockResolvedValue([{ id: 4, word: 'pen', vietnameseMeaning: 'cái bút' }]),
      createQuizWithAttempt: vi.fn().mockResolvedValue({ quiz: { id: 1 }, attempt: { id: 1 } }),
    };
    const aiProvider = { generateQuizQuestions: vi.fn() };
    const service = new QuizService({ quizRepository: repo, aiProvider });

    await service.generatePracticeQuiz({
      mode: 'system',
      questionType: 'multiple_choice',
      status: 'new',
      level: 'A1',
      questionCount: 3,
    });

    expect(aiProvider.generateQuizQuestions).not.toHaveBeenCalled();
    expect(repo.getVocabulariesForQuiz).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'new', level: 'A1', random: true, includeExamples: true })
    );
    expect(repo.createQuizWithAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ generationMode: 'system' })
    );
  });
});
