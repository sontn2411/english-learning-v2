import { z } from 'zod';
import { AiServiceError } from '../ai/ai.provider.js';
import { QuizError } from './quiz.service.js';

export const generateQuizSchema = z.object({
  mode: z.enum(['system', 'ai']).default('system'),
  questionType: z
    .enum(['multiple_choice', 'fill_blank', 'guess_meaning', 'en_to_vi', 'vi_to_en', 'mixed'])
    .default('mixed'),
  topicId: z
    .union([z.literal(''), z.coerce.number().int().positive()])
    .optional()
    .transform((val) => (val === '' || val === undefined ? null : val)),
  status: z.enum(['all', 'new', 'learning', 'mastered']).default('all'),
  level: z.enum(['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']).default('all'),
  questionCount: z.coerce.number().int().min(3).max(10).default(5),
});

export const submitAnswerSchema = z.object({
  questionId: z.coerce.number().int().positive('Mã câu hỏi không hợp lệ.'),
  userAnswer: z.string().trim().min(1, 'Vui lòng chọn hoặc nhập câu trả lời.'),
});

export class QuizController {
  constructor({ quizService }) {
    this.quizService = quizService;
  }

  showPracticeHome = async (req, res, next) => {
    try {
      const data = await this.quizService.getPracticeHomeData();
      const errorMessage = typeof req.query.error === 'string' ? req.query.error : null;
      const activeTab = req.query.tab === 'ai' ? 'ai' : 'system';

      return res.render('pages/practice', {
        title: 'Luyện tập từ vựng',
        ...data,
        activeTab,
        attemptData: null,
        errorMessage,
      });
    } catch (error) {
      return next(error);
    }
  };

  generate = async (req, res, next) => {
    try {
      const { attempt } = await this.quizService.generatePracticeQuiz(req.validatedBody);
      return res.redirect(`/practice/attempts/${attempt.id}`);
    } catch (error) {
      if (error instanceof QuizError || error instanceof AiServiceError) {
        const tab = req.validatedBody?.mode === 'ai' ? 'ai' : 'system';
        return res.redirect(`/practice?tab=${tab}&error=${encodeURIComponent(error.message)}`);
      }
      return next(error);
    }
  };

  showAttempt = async (req, res, next) => {
    try {
      const attemptId = Number(req.params.attemptId);
      if (!Number.isInteger(attemptId) || attemptId <= 0) {
        return res.redirect('/practice?error=' + encodeURIComponent('Mã phiên luyện tập không hợp lệ.'));
      }

      const [attemptData, homeData] = await Promise.all([
        this.quizService.getAttempt(attemptId),
        this.quizService.getPracticeHomeData(),
      ]);

      const errorMessage = typeof req.query.error === 'string' ? req.query.error : null;
      const totalSteps = attemptData.questions.length;
      const requestedStep = Number(req.query.step);
      let currentStep = 1;

      if (Number.isInteger(requestedStep) && requestedStep >= 1 && requestedStep <= totalSteps) {
        currentStep = requestedStep;
      } else {
        const firstUnansweredIdx = attemptData.questions.findIndex((q) => !q.submittedAnswer);
        currentStep = firstUnansweredIdx >= 0 ? firstUnansweredIdx + 1 : 1;
      }

      const currentQuestion = attemptData.questions[currentStep - 1] || null;

      return res.render('pages/practice', {
        title: attemptData.quiz?.title || 'Làm bài luyện tập',
        ...homeData,
        attemptData,
        currentStep,
        totalSteps,
        currentQuestion,
        errorMessage,
      });
    } catch (error) {
      if (error instanceof QuizError) {
        return res.status(error.statusCode).redirect(`/practice?error=${encodeURIComponent(error.message)}`);
      }
      return next(error);
    }
  };

  submitAnswer = async (req, res, next) => {
    const attemptId = Number(req.params.attemptId);
    if (!Number.isInteger(attemptId) || attemptId <= 0) {
      return res.redirect('/practice?error=' + encodeURIComponent('Mã phiên luyện tập không hợp lệ.'));
    }

    try {
      await this.quizService.submitAnswer({
        attemptId,
        questionId: req.validatedBody.questionId,
        userAnswer: req.validatedBody.userAnswer,
      });
      const step = Number(req.body?.step);
      const stepQuery = Number.isInteger(step) && step >= 1 ? `?step=${step}` : '';
      return res.redirect(`/practice/attempts/${attemptId}${stepQuery}`);
    } catch (error) {
      if (error instanceof QuizError) {
        return res.redirect(`/practice/attempts/${attemptId}?error=${encodeURIComponent(error.message)}`);
      }
      return next(error);
    }
  };
}
