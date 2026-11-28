const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';
  // Postgres errors
  if (err.code === '23505') { status = 409; message = 'Duplicate value: ' + (err.detail || 'record already exists'); }
  else if (err.code === '23503') { status = 409; message = 'Operation blocked: record is referenced elsewhere (or referenced record missing)'; }
  else if (err.code === '22P02') { status = 400; message = 'Invalid input value'; }
  if (status >= 500) console.error(err);
  res.status(status).json({ message, details: err.details });
};

module.exports = { notFound, errorHandler };
