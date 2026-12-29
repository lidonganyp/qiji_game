import express from 'express';
import * as authService from '../../services/authService.js';

export function authRoutes() {
  const r = express.Router();

  r.post('/register', (req, res) => {
    try {
      const result = authService.register(req.body || {});
      if (result.status !== 200) return res.status(result.status).json({ error: result.error });
      res.json(result.body);
    } catch {
      res.status(500).json({ error: '注册失败' });
    }
  });

  r.post('/login', (req, res) => {
    try {
      const result = authService.login(req.body || {});
      if (result.status !== 200) return res.status(result.status).json({ error: result.error });
      res.json(result.body);
    } catch {
      res.status(500).json({ error: '登录失败' });
    }
  });

  /** 游客登录：{ name? } → { token, userId, displayName, hasCharacter } */
  r.post('/auth/guest', (req, res) => {
    try {
      const payload = req.body || {};
      let userId = null;
      if (payload.token) {
        try {
          userId = authService.verifyToken(payload.token).userId;
        } catch {
          userId = null; // token 过期按新游客处理
        }
      }
      res.json(authService.guestLogin({ name: payload.name, userId }));
    } catch (err) {
      console.warn('[auth] 游客登录失败：', err.message);
      res.status(500).json({ error: '游客登录失败' });
    }
  });

  return r;
}
