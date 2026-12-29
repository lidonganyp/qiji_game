import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import * as chatRepo from '../../db/repos/chatRepo.js';
import * as usersRepo from '../../db/repos/usersRepo.js';
import { EVT } from '@qiji/shared/protocol';

export function chatRoutes(io) {
  const r = express.Router();

  r.get('/chat', authMiddleware, (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
      res.json({ messages: chatRepo.recentMessages(limit) });
    } catch {
      res.status(500).json({ error: '获取聊天消息失败' });
    }
  });

  r.post('/chat', authMiddleware, (req, res) => {
    try {
      const message = typeof (req.body && req.body.message) === 'string' ? req.body.message.trim() : '';
      if (!message) return res.status(400).json({ error: '消息不能为空' });
      if (message.length > 50) return res.status(400).json({ error: '消息不能超过50字' });
      const last = chatRepo.lastMessageAt(req.userId);
      if (last) {
        const elapsed = (Date.now() - new Date(`${last}Z`).getTime()) / 1000;
        if (elapsed < 3) return res.status(429).json({ error: '发言过于频繁，请稍后再试' });
      }
      const id = chatRepo.addMessage(req.userId, message);
      const user = usersRepo.findById(req.userId);
      const newMsg = {
        id,
        message,
        created_at: new Date().toISOString(),
        username: user?.username || '',
        display_name: user?.display_name || '',
      };
      io.emit(EVT.CHAT_MESSAGE, newMsg);
      res.json({ success: true, message: newMsg });
    } catch {
      res.status(500).json({ error: '发送消息失败' });
    }
  });

  return r;
}
