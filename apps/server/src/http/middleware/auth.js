import { verifyToken } from '../../services/authService.js';

/** Bearer token 鉴权（旧接口沿用；v2 socket 走握手鉴权） */
export function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: '未登录' });
  try {
    const decoded = verifyToken(token);
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ error: '登录已过期' });
  }
}
