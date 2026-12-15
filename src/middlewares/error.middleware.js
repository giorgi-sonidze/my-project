function errorHandler(err, req, res, next) {
  console.error(err);

  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 ? 'სერვერის შეცდომა' : err.message;

  res.status(statusCode).json({ message });
}

module.exports = errorHandler;