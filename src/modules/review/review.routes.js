import { Router } from 'express';
import { validateBody } from '../../middleware/validate.middleware.js';
import { ReviewRepository } from './review.repository.js';
import { ReviewService } from './review.service.js';
import { ReviewController, submitReviewSchema } from './review.controller.js';

export function createReviewRouter({ db }) {
  const router = Router();
  const reviewRepository = new ReviewRepository(db);
  const reviewService = new ReviewService({ reviewRepository });
  const controller = new ReviewController({ reviewService });

  router.get('/', controller.showReviewPage);
  router.post('/submit', validateBody(submitReviewSchema), controller.submit);

  return router;
}
