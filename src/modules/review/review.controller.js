import { z } from 'zod';
import { ReviewError } from './review.service.js';

export const submitReviewSchema = z.object({
  userVocabularyId: z.coerce.number().int().positive('Mã từ vựng không hợp lệ.'),
  isCorrect: z.enum(['true', 'false']).transform((val) => val === 'true'),
});

export class ReviewController {
  constructor({ reviewService }) {
    this.reviewService = reviewService;
  }

  showReviewPage = async (req, res, next) => {
    try {
      const { queue, dueCount } = await this.reviewService.getReviewQueue(10);
      const currentCard = queue[0] || null;
      const notice = typeof req.query.notice === 'string' ? req.query.notice : null;
      const errorMessage = typeof req.query.error === 'string' ? req.query.error : null;

      return res.render('pages/review', {
        title: 'Ôn tập từ vựng',
        currentCard,
        queue,
        dueCount,
        noticeMessage:
          notice === 'correct'
            ? 'Tuyệt vời! Bạn đã ghi nhớ từ vừa rồi, lịch ôn tiếp theo đã được giãn ra.'
            : notice === 'wrong'
              ? 'Không sao! Từ vừa rồi sẽ được ưu tiên xuất hiện lại sớm để bạn nhớ lâu hơn.'
              : null,
        errorMessage,
      });
    } catch (error) {
      return next(error);
    }
  };

  submit = async (req, res, next) => {
    try {
      const { userVocabularyId, isCorrect } = req.validatedBody;
      await this.reviewService.submitReview({ userVocabularyId, isCorrect });
      return res.redirect(`/review?notice=${isCorrect ? 'correct' : 'wrong'}`);
    } catch (error) {
      if (error instanceof ReviewError) {
        return res.redirect(`/review?error=${encodeURIComponent(error.message)}`);
      }
      return next(error);
    }
  };
}
