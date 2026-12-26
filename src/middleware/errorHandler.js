const BODY_ERRORS = {
  'entity.parse.failed': 'Invalid JSON',
  'entity.too.large': 'Body too large',
};

// Express recognises an error handler by its four arguments.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: status >= 500 ? 'Server error' : BODY_ERRORS[error.type] ?? error.message,
    fields: error.fields,
  });
}
