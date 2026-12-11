import { getTodayStatDate } from '../vocabulary/vocabulary.service.js';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const REVIEW_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

export class ReviewError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'ReviewError';
    this.statusCode = statusCode;
  }
}

/**
 * Thuật toán lên lịch ôn tập xác định (Deterministic Spaced Repetition).
 * Không sử dụng AI để quyết định lịch ôn.
 */
export function calculateNextReviewSchedule({ currentMasteryLevel, isCorrect, now = Date.now() }) {
  const previousMasteryLevel = Math.max(0, Math.min(5, Number(currentMasteryLevel) || 0));

  if (isCorrect) {
    const newMasteryLevel = Math.min(5, previousMasteryLevel + 1);
    const intervalDays = REVIEW_INTERVAL_DAYS[newMasteryLevel];
    const nextReviewAt = now + intervalDays * DAY_MS;
    const newStatus = newMasteryLevel >= 4 ? 'mastered' : 'learning';
    return {
      previousMasteryLevel,
      newMasteryLevel,
      newStatus,
      nextReviewAt,
      intervalDays,
    };
  }

  const newMasteryLevel = Math.max(0, previousMasteryLevel - 1);
  return {
    previousMasteryLevel,
    newMasteryLevel,
    newStatus: 'learning',
    nextReviewAt: now,
    intervalDays: 0,
  };
}

export class ReviewService {
  constructor({ reviewRepository }) {
    this.reviewRepository = reviewRepository;
  }

  async getReviewQueue(limit = 10) {
    const now = Date.now();
    const [queue, dueCount] = await Promise.all([
      this.reviewRepository.getDueQueue({ now, limit }),
      this.reviewRepository.countDueWords(now),
    ]);
    return { queue, dueCount };
  }

  async submitReview({ userVocabularyId, isCorrect, now = Date.now() }) {
    const vocab = await this.reviewRepository.findUserVocabularyById(userVocabularyId);
    if (!vocab) {
      throw new ReviewError('Không tìm thấy từ vựng cần ôn tập.', 404);
    }

    const schedule = calculateNextReviewSchedule({
      currentMasteryLevel: vocab.masteryLevel,
      isCorrect,
      now,
    });

    const updated = await this.reviewRepository.recordReviewResult({
      userVocabularyId,
      isCorrect,
      previousMasteryLevel: schedule.previousMasteryLevel,
      newMasteryLevel: schedule.newMasteryLevel,
      newStatus: schedule.newStatus,
      nextReviewAt: schedule.nextReviewAt,
      reviewedAt: now,
      statDate: getTodayStatDate(new Date(now)),
    });

    return { updated, schedule };
  }
}
