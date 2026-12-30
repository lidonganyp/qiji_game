import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import { CLIENT_DIST } from '../config.js';
import { authRoutes } from './routes/auth.js';
import { saveRoutes } from './routes/save.js';
import { profileRoutes } from './routes/profile.js';
import { chatRoutes } from './routes/chat.js';
import { authLimiter, saveLimiter, apiLimiter } from './middleware/rateLimit.js';
import { authMiddleware } from './middleware/auth.js';
import { idleRequest } from '../services/idleService.js';
import { BOOST_OFFERS } from '../game/idle.js';

/** Express 实例装配（不含 listen） */
export function createApp({ io }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));

  // 分路由限流：auth 10/min、save 60/min、其余 120/min（旧版全局 60/min 会误伤自动存档）
  app.use('/api/auth', authLimiter);
  app.use('/api/register', authLimiter);
  app.use('/api/login', authLimiter);
  app.use('/api/save', saveLimiter);
  app.use('/api', apiLimiter);

  app.post('/api/idle', authMiddleware, (req, res) => {
    const result = idleRequest(req.userId, req.body);
    res.status(result.error ? 400 : 200).json(result);
  });

  app.get('/api/health', (req, res) => res.json({ ok: true, protocol: 2,
    gameSpeed: 1, maxGameSpeed: BOOST_OFFERS.reduce((n,offer)=>n+offer.multiplier,0) }));
  app.use('/api', authRoutes());
  app.use('/api', saveRoutes());
  app.use('/api', profileRoutes());
  app.use('/api', chatRoutes(io));

  // 静态托管：客户端构建产物
  if (fs.existsSync(CLIENT_DIST)) app.use(express.static(CLIENT_DIST));

  app.use((err, req, res, next) => {
    console.error('[http] 未捕获错误：', err);
    if (res.headersSent) return next(err);
    res.status(500).json({ error: '服务器内部错误' });
  });

  return app;
}
