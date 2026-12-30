import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = randomUUID();
const { signToken, verifyToken } = await import('../../apps/server/src/services/authService.js');

test('升级服务仍可读取旧版签发的登录凭据，过期凭据被拒绝', () => {
  const original = jwt.sign({userId:9}, process.env.JWT_SECRET, {expiresIn:'30d'});
  assert.equal(verifyToken(original).userId, 9);
  const data = jwt.verify(signToken(38),process.env.JWT_SECRET);
  assert.equal(data.userId,38);
  assert.equal(data.exp-data.iat,30*86400);
  const expired = jwt.sign({userId:15},process.env.JWT_SECRET,{expiresIn:-1});
  assert.throws(()=>verifyToken(expired), {name:'TokenExpiredError'});
});
