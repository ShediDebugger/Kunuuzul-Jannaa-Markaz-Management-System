const { errorResponse } = require('../utils/response');

/**
 * Global error handler.
 * The real error is always logged on the server, but in production a 500
 * response never exposes err.message or internal details to the client.
 */
const errorHandler = (err, req, res, next) => {
  console.error('Unhandled Server Error:', err);

  const status = err.status || 500;
  const isProduction = process.env.NODE_ENV === 'production';
  const message = status >= 500 && isProduction
    ? 'Internal Server Error'
    : err.message || 'Internal Server Error';

  return errorResponse(res, message, status);
};

module.exports = errorHandler;
