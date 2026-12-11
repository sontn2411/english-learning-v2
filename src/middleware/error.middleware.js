import { env } from '../config/env.js';

export function notFoundHandler(_req, res) {
  res.status(404).render('pages/error', {
    title: '404 - Không tìm thấy trang',
    statusCode: 404,
    message: 'Trang bạn đang tìm kiếm không tồn tại.',
  });
}

export function errorHandler(err, _req, res, _next) {
  if (env.NODE_ENV !== 'test') {
    console.error(err);
  }
  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode >= 500 && env.NODE_ENV === 'production'
      ? 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.'
      : err.message || 'Đã xảy ra lỗi không mong muốn.';

  res.status(statusCode).render('pages/error', {
    title: `${statusCode} - Thông báo lỗi`,
    statusCode,
    message,
  });
}
