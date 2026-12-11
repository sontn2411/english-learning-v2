import rateLimit from 'express-rate-limit';

export const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).render('pages/error', {
      title: '429 - Quá nhiều yêu cầu',
      statusCode: 429,
      message: 'Bạn đã gửi quá nhiều yêu cầu trong thời gian ngắn. Vui lòng thử lại sau ít phút.',
    });
  },
});

export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).render('pages/error', {
      title: '429 - Giới hạn tra cứu AI',
      statusCode: 429,
      message: 'Bạn đã vượt quá giới hạn lượt sử dụng AI trong 15 phút. Vui lòng đợi một lát rồi thử lại.',
    });
  },
});
