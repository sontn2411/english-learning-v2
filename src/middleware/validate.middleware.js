/**
 * Middleware validate dữ liệu req.body hoặc req.query bằng Zod cho SSR routes.
 * Nếu lỗi, gắn `req.validationErrors` hoặc render lỗi 400 thân thiện.
 */
export function validateBody(schema, errorView = null) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const messages = parsed.error.issues.map((issue) => issue.message);
      if (errorView) {
        return res.status(400).render(errorView, {
          title: 'Dữ liệu không hợp lệ',
          errorMessage: messages[0] || 'Dữ liệu gửi lên không hợp lệ.',
          validationErrors: messages,
          formData: req.body,
        });
      }
      return res.status(400).render('pages/error', {
        title: '400 - Dữ liệu không hợp lệ',
        statusCode: 400,
        message: messages[0] || 'Dữ liệu gửi lên không hợp lệ.',
      });
    }
    req.validatedBody = parsed.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      req.validatedQuery = schema.parse({});
      return next();
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}
