import rateLimit from 'express-rate-limit';
import { RATE_LIMIT_DISABLED } from '../../config.js';

/**
 * 分路由限流（architecture-v2.md §6.4）：auth 10/min、save 60/min、其余 120/min。
 * RATE_LIMIT_DISABLED=1 时关闭（仅测试环境使用）。
 */
function limiter(max) {
  if (RATE_LIMIT_DISABLED) return (req, res, next) => next();
  return rateLimit({
    windowMs: 60 * 1000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: '请求过于频繁，请稍后再试' },
  });
}

export const authLimiter = limiter(10);
export const saveLimiter = limiter(60);
export const apiLimiter = limiter(120);
