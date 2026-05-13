import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query } from '../config/database';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { JwtPayload, User } from '../types';

function generateAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiry,
  } as jwt.SignOptions);
}

function generateRefreshToken(): string {
  return crypto.randomBytes(40).toString('hex');
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function getRefreshExpiryDate(): Date {
  const match = env.jwt.refreshExpiry.match(/^(\d+)([dhms])$/);
  if (!match) throw new Error('Invalid JWT_REFRESH_EXPIRY format');
  const [, value, unit] = match;
  const ms = { d: 86400000, h: 3600000, m: 60000, s: 1000 }[unit]!;
  return new Date(Date.now() + parseInt(value) * ms);
}

export async function login(username: string, password: string) {
  const result = await query(
    'SELECT * FROM users WHERE username = $1 AND is_active = true',
    [username]
  );

  const user: User | undefined = result.rows[0];
  if (!user) {
    throw ApiError.unauthorized('Invalid username or password');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw ApiError.unauthorized('Invalid username or password');
  }

  const jwtPayload: JwtPayload = {
    userId: user.id,
    username: user.username,
    role: user.role,
    entityId: user.entity_id,
  };

  const accessToken = generateAccessToken(jwtPayload);
  const refreshToken = generateRefreshToken();
  const tokenHash = hashToken(refreshToken);
  const expiresAt = getRefreshExpiryDate();

  await query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [user.id, tokenHash, expiresAt]
  );

  await query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      entityId: user.entity_id,
      permissions: user.permissions_json,
    },
  };
}

export async function refresh(refreshToken: string) {
  const tokenHash = hashToken(refreshToken);

  const result = await query(
    `SELECT rt.*, u.username, u.role, u.entity_id, u.is_active, u.permissions_json
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     WHERE rt.token_hash = $1 AND rt.revoked = false AND rt.expires_at > NOW()`,
    [tokenHash]
  );

  const row = result.rows[0];
  if (!row) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  if (!row.is_active) {
    await query('UPDATE refresh_tokens SET revoked = true WHERE user_id = $1', [row.user_id]);
    throw ApiError.unauthorized('Account is deactivated');
  }

  // Rotate: revoke old, issue new
  await query('UPDATE refresh_tokens SET revoked = true WHERE token_hash = $1', [tokenHash]);

  const jwtPayload: JwtPayload = {
    userId: row.user_id,
    username: row.username,
    role: row.role,
    entityId: row.entity_id,
  };

  const newAccessToken = generateAccessToken(jwtPayload);
  const newRefreshToken = generateRefreshToken();
  const newTokenHash = hashToken(newRefreshToken);
  const expiresAt = getRefreshExpiryDate();

  await query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [row.user_id, newTokenHash, expiresAt]
  );

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    user: {
      id: row.user_id,
      username: row.username,
      role: row.role,
      entityId: row.entity_id,
      permissions: row.permissions_json,
    },
  };
}

export async function logout(refreshToken: string) {
  const tokenHash = hashToken(refreshToken);
  await query('UPDATE refresh_tokens SET revoked = true WHERE token_hash = $1', [tokenHash]);
}

export async function logoutAll(userId: string) {
  await query('UPDATE refresh_tokens SET revoked = true WHERE user_id = $1', [userId]);
}
