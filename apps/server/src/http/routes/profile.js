import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import * as savesRepo from '../../db/repos/savesRepo.js';
import * as usersRepo from '../../db/repos/usersRepo.js';

export function profileRoutes() {
  const r = express.Router();

  r.get('/leaderboard', authMiddleware, (req, res) => {
    try {
      const { type = 'power', limit = 50 } = req.query;
      const sortColumn = { power: 'power', level: 'level', layer: 'forge_layer', kills: 'total_kills' }[type] || 'power';
      const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 50));
      res.json({ leaderboard: savesRepo.leaderboard(sortColumn, limitNum) });
    } catch {
      res.status(500).json({ error: '获取排行榜失败' });
    }
  });

  r.get('/rank', authMiddleware, (req, res) => {
    try {
      res.json(savesRepo.rankOf(req.userId) || { rank: null });
    } catch {
      res.status(500).json({ error: '获取排名失败' });
    }
  });

  r.get('/profile', authMiddleware, (req, res) => {
    try {
      const user = usersRepo.findById(req.userId);
      const save = savesRepo.summaryOf(req.userId);
      res.json({
        user: user ? {
          id: user.id, username: user.username, display_name: user.display_name,
          created_at: user.created_at, last_login: user.last_login, is_guest: user.is_guest,
        } : null,
        save: save ? {
          power: save.power, level: save.level, forge_layer: save.forge_layer,
          total_kills: save.total_kills, rebirth: save.rebirth,
        } : null,
      });
    } catch {
      res.status(500).json({ error: '获取用户信息失败' });
    }
  });

  r.patch('/profile', authMiddleware, (req, res) => {
    try {
      const name = typeof (req.body && req.body.displayName) === 'string' ? req.body.displayName.trim() : '';
      if (name.length < 1 || name.length > 16) {
        return res.status(400).json({ error: '昵称需为 1-16 个字符' });
      }
      usersRepo.updateDisplayName(req.userId, name);
      res.json({ ok: true, displayName: name });
    } catch {
      res.status(500).json({ error: '更新昵称失败' });
    }
  });

  r.get('/player/:id', (req, res) => {
    try {
      const user = usersRepo.findById(req.params.id);
      if (!user) return res.status(404).json({ error: '玩家不存在' });
      const save = savesRepo.summaryOf(req.params.id);
      let equipSummary = null;
      if (save?.save_data) {
        try {
          const data = JSON.parse(save.save_data);
          equipSummary = {
            classId: data.classId,
            element: data.element,
            equipment: (data.equipment || []).filter(e => e && e.equipped)
              .map(e => ({ name: e.name, quality: e.quality, icon: e.icon, slot: e.slot })),
          };
        } catch { /* 忽略损坏存档 */ }
      }
      res.json({
        user: { id: user.id, username: user.username, display_name: user.display_name },
        stats: {
          power: save?.power || 0,
          level: save?.level || 1,
          forgeLayer: save?.forge_layer || 1,
          totalKills: save?.total_kills || 0,
          rebirth: save?.rebirth || 0,
        },
        equip: equipSummary,
      });
    } catch {
      res.status(500).json({ error: '获取玩家信息失败' });
    }
  });

  return r;
}
