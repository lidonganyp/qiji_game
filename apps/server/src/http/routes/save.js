import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { validateSaveData } from '../../services/saveService.js';
import * as savesRepo from '../../db/repos/savesRepo.js';

export function saveRoutes() {
  const r = express.Router();

  // 旧客户端仍在用：唯一保留的客户端写入口，服务端按公式重算/校验。
  r.post('/save', authMiddleware, (req, res) => {
    try {
      let { saveData } = req.body || {};
      if (typeof saveData === 'string') {
        try {
          saveData = JSON.parse(saveData);
        } catch {
          return res.status(400).json({ error: '存档格式错误', code: 'ERR_SAVE_FORMAT' });
        }
      }
      let result;
      try {
        result = validateSaveData(saveData);
      } catch (err) {
        if (err && err.code) return res.status(400).json({ error: err.message, code: err.code });
        throw err;
      }
      savesRepo.savePlayerRow({
        userId: req.userId,
        saveData: result.data,
        power: result.power,
        level: result.level,
        forgeLayer: result.forgeLayer,
        totalKills: result.totalKills,
        rebirth: result.rebirth,
        gold: result.gold,
        version: Number(result.data.version) || 1,
        mapId: result.data.mapId || null,
        posX: result.data.posX ?? null,
        posY: result.data.posY ?? null,
      });
      res.json({ success: true });
    } catch {
      res.status(500).json({ error: '保存失败' });
    }
  });

  r.get('/load', authMiddleware, (req, res) => {
    try {
      const data = savesRepo.loadSaveData(req.userId);
      res.json({ saveData: data });
    } catch {
      res.status(500).json({ error: '加载失败' });
    }
  });

  return r;
}
