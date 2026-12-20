const { rateLimit } = require('express-rate-limit');
const { errorResponse } = require('../utils/response');

const limitReached = (req, res) => {
  return errorResponse(res, 'Too many requests. Please try again later.', 429);
};

// Strict limiter for login attempts: 20 attempts per 15 minutes per IP.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitReached,
});

// General API limiter: 300 requests per minute per IP.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitReached,
});

module.exports = {
  loginLimiter,
  apiLimiter,
};
