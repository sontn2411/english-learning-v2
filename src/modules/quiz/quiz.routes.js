import { Router } from 'express';
import { env } from '../../config/env.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import { aiRateLimiter } from '../../middleware/rateLimit.middleware.js';
import { QuizRepository } from './quiz.repository.js';
import { QuizService } from './quiz.service.js';
import { QuizController, generateQuizSchema, submitAnswerSchema } from './quiz.controller.js';

export function createPracticeRouter({ db, aiProvider }) {
  const router = Router();
  const quizRepository = new QuizRepository(db);
  const quizService = new QuizService({ quizRepository, aiProvider });
  const controller = new QuizController({ quizService });

  router.get('/', controller.showPracticeHome);

  if (env.NODE_ENV !== 'test') {
    router.post('/generate', aiRateLimiter, validateBody(generateQuizSchema), controller.generate);
  } else {
    router.post('/generate', validateBody(generateQuizSchema), controller.generate);
  }

  router.get('/attempts/:attemptId', controller.showAttempt);
  router.post('/attempts/:attemptId/answer', validateBody(submitAnswerSchema), controller.submitAnswer);

  return router;
}
