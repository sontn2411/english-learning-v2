import { describe, it, expect } from 'vitest';
import {
  calculateNextReviewSchedule,
  DAY_MS,
  REVIEW_INTERVAL_DAYS,
} from '../../src/modules/review/review.service.js';

describe('calculateNextReviewSchedule (Deterministic Spaced Repetition)', () => {
  const fixedNow = 1_700_000_000_000;

  it('tăng masteryLevel và giãn lịch ôn khi trả lời đúng', () => {
    const res1 = calculateNextReviewSchedule({
      currentMasteryLevel: 0,
      isCorrect: true,
      now: fixedNow,
    });
    expect(res1.newMasteryLevel).toBe(1);
    expect(res1.intervalDays).toBe(REVIEW_INTERVAL_DAYS[1]);
    expect(res1.nextReviewAt).toBe(fixedNow + 1 * DAY_MS);
    expect(res1.newStatus).toBe('learning');

    const res4 = calculateNextReviewSchedule({
      currentMasteryLevel: 3,
      isCorrect: true,
      now: fixedNow,
    });
    expect(res4.newMasteryLevel).toBe(4);
    expect(res4.intervalDays).toBe(14);
    expect(res4.newStatus).toBe('mastered');
  });

  it('không vượt quá masteryLevel 5', () => {
    const res = calculateNextReviewSchedule({
      currentMasteryLevel: 5,
      isCorrect: true,
      now: fixedNow,
    });
    expect(res.newMasteryLevel).toBe(5);
    expect(res.intervalDays).toBe(30);
    expect(res.newStatus).toBe('mastered');
  });

  it('giảm masteryLevel và lên lịch ôn ngay lập tức khi trả lời sai', () => {
    const res = calculateNextReviewSchedule({
      currentMasteryLevel: 3,
      isCorrect: false,
      now: fixedNow,
    });
    expect(res.newMasteryLevel).toBe(2);
    expect(res.intervalDays).toBe(0);
    expect(res.nextReviewAt).toBe(fixedNow);
    expect(res.newStatus).toBe('learning');
  });

  it('giữ tối thiểu masteryLevel 0 khi trả lời sai ở mức 0', () => {
    const res = calculateNextReviewSchedule({
      currentMasteryLevel: 0,
      isCorrect: false,
      now: fixedNow,
    });
    expect(res.newMasteryLevel).toBe(0);
    expect(res.nextReviewAt).toBe(fixedNow);
  });
});
