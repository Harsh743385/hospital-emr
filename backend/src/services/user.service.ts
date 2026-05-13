import bcrypt from 'bcryptjs';
import { query } from '../config/database';
import { ApiError } from '../utils/ApiError';

interface CreateUserInput {
  username: string;
  password: string;
  role: string;
  entity_id?: string;
  permissions_json?: Record<string, string[]>;
}

interface UpdateUserInput {
  role?: string;
  entity_id?: string;
  permissions_json?: Record<string, string[]>;
  is_active?: boolean;
  password?: string;
}

export async function list() {
  const result = await query(
    `SELECT id, username, role, entity_id, permissions_json, last_login, is_active, created_at, updated_at
     FROM users ORDER BY created_at DESC`
  );
  return result.rows;
}

export async function getById(id: string) {
  const result = await query(
    `SELECT id, username, role, entity_id, permissions_json, last_login, is_active, created_at, updated_at
     FROM users WHERE id = $1`,
    [id]
  );
  if (result.rows.length === 0) throw ApiError.notFound('User not found');
  return result.rows[0];
}

export async function create(input: CreateUserInput) {
  const existing = await query('SELECT id FROM users WHERE username = $1', [input.username]);
  if (existing.rows.length > 0) throw ApiError.conflict('Username already exists');

  const hash = await bcrypt.hash(input.password, 10);
  const result = await query(
    `INSERT INTO users (username, password_hash, role, entity_id, permissions_json)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, username, role, entity_id, permissions_json, is_active, created_at`,
    [
      input.username,
      hash,
      input.role,
      input.entity_id || null,
      JSON.stringify(input.permissions_json || {}),
    ]
  );
  return result.rows[0];
}

export async function update(id: string, input: UpdateUserInput) {
  const existing = await query('SELECT id FROM users WHERE id = $1', [id]);
  if (existing.rows.length === 0) throw ApiError.notFound('User not found');

  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (input.role !== undefined) {
    fields.push(`role = $${i++}`);
    values.push(input.role);
  }
  if (input.entity_id !== undefined) {
    fields.push(`entity_id = $${i++}`);
    values.push(input.entity_id);
  }
  if (input.permissions_json !== undefined) {
    fields.push(`permissions_json = $${i++}`);
    values.push(JSON.stringify(input.permissions_json));
  }
  if (input.is_active !== undefined) {
    fields.push(`is_active = $${i++}`);
    values.push(input.is_active);
  }
  if (input.password) {
    const hash = await bcrypt.hash(input.password, 10);
    fields.push(`password_hash = $${i++}`);
    values.push(hash);
  }

  if (fields.length === 0) throw ApiError.badRequest('No fields to update');

  values.push(id);
  const result = await query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${i}
     RETURNING id, username, role, entity_id, permissions_json, is_active, created_at, updated_at`,
    values
  );
  return result.rows[0];
}
