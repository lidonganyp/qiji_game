import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config.js';
import * as usersRepo from '../db/repos/usersRepo.js';
import { hasCharacter } from './saveService.js';

let secret = JWT_SECRET;
if (!secret) {
  secret = crypto.randomBytes(32).toString('hex');
  console.warn('[security] 缺少 JWT_SECRET 环境变量，已使用进程内临时密钥；重启后所有 token 失效。');
  console.warn('[security] 启动前请设置：PowerShell  $env:JWT_SECRET="<your-secret>"；示例见 .env.example');
}

// 进程内复用相同 UTF-8 字节的密钥对象。每次请求仍由原库验证完整令牌与有效期。
const tokenKey = crypto.createSecretKey(Buffer.from(secret, 'utf8'));
export function signToken(userId) {
  return jwt.sign({ userId }, tokenKey, { expiresIn: '30d' });
}

export function verifyToken(token) {
  return jwt.verify(token, tokenKey);
}

function sanitizeName(name) {
  const s = typeof name === 'string' ? name.trim() : '';
  if (!s) return '';
  return s.slice(0, 16);
}

/** 注册（旧接口保留，与迁移前行为一致） */
export function register({ username, password, displayName }) {
  if (!username || !password) return { status: 400, error: '用户名和密码不能为空' };
  if (username.length < 3 || username.length > 16) return { status: 400, error: '用户名3-16个字符' };
  if (password.length < 6) return { status: 400, error: '密码至少6个字符' };
  if (usersRepo.findByUsername(username)) return { status: 400, error: '用户名已存在' };
  const userId = usersRepo.createUser({
    username,
    passwordHash: bcrypt.hashSync(password, 10),
    displayName: displayName || username,
    isGuest: 0,
  });
  return {
    status: 200,
    body: { token: signToken(userId), userId, username, displayName: displayName || username },
  };
}

export function login({ username, password }) {
  if (!username || !password) return { status: 400, error: '请输入用户名和密码' };
  const user = usersRepo.findByUsername(username);
  if (!user) return { status: 401, error: '用户名或密码错误' };
  if (!user.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
    return { status: 401, error: '用户名或密码错误' };
  }
  usersRepo.touchLogin(user.id);
  return {
    status: 200,
    body: { token: signToken(user.id), userId: user.id, username: user.username, displayName: user.display_name },
  };
}

/**
 * 游客登录：无需密码，直接签发 token；同一 token 复用可继续用原账号。
 * @param {{name?: string, userId?: number}} opts
 */
export function guestLogin({ name, userId } = {}) {
  let user = userId ? usersRepo.findById(userId) : null;
  if (!user) {
    const suffix = crypto.randomBytes(6).toString('hex');
    const requested = sanitizeName(name);
    const displayName = requested || `侠客${crypto.randomInt(1000, 9999)}`;
    const id = usersRepo.createUser({
      username: `guest_${suffix}`,
      passwordHash: '',
      displayName,
      isGuest: 1,
      guestKey: crypto.randomBytes(8).toString('hex'),
    });
    user = usersRepo.findById(id);
  }
  return {
    token: signToken(user.id),
    userId: user.id,
    displayName: user.display_name || '无名侠客',
    hasCharacter: hasCharacter(user.id),
  };
}
