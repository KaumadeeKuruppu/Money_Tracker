export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.statusCode || 500;

  if (status >= 500) {
    console.error('[API ERROR]', err.message);
  }

  // Never leak stack traces or SQL internals in production
  const isDbConnectionError =
    err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR' || err.code === 'ER_BAD_DB_ERROR';

  if (isDbConnectionError) {
    return res.status(503).json({
      success: false,
      code: 'DATABASE_UNAVAILABLE',
      message: 'Database connection failed. Please verify MySQL is running and backend/.env is configured.',
    });
  }

  return res.status(status).json({
    success: false,
    message: status < 500 ? err.message : 'Something went wrong on the server.',
    ...(err.details ? { errors: err.details } : {}),
  });
}
