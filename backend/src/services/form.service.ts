import { query } from '../config/database';
import { ApiError } from '../utils/ApiError';
import { v4 as uuidv4 } from 'uuid';

// ── Templates ──

export async function getTemplate(formId: string, version?: number) {
  let sql = 'SELECT * FROM form_templates WHERE form_id = $1';
  const values: unknown[] = [formId];

  if (version) {
    sql += ' AND version = $2';
    values.push(version);
  } else {
    sql += ' ORDER BY version DESC LIMIT 1';
  }

  const result = await query(sql, values);
  if (result.rows.length === 0) throw ApiError.notFound('Form template not found');
  return result.rows[0];
}

export async function listTemplates() {
  const result = await query(
    `SELECT DISTINCT ON (form_id) * FROM form_templates ORDER BY form_id, version DESC`
  );
  return result.rows;
}

export async function upsertTemplate(formId: string, schemaJson: Record<string, unknown>) {
  const existing = await query(
    'SELECT version FROM form_templates WHERE form_id = $1 ORDER BY version DESC LIMIT 1',
    [formId]
  );
  const nextVersion = existing.rows.length > 0 ? existing.rows[0].version + 1 : 1;

  const result = await query(
    `INSERT INTO form_templates (form_id, version, schema_json)
     VALUES ($1, $2, $3) RETURNING *`,
    [formId, nextVersion, JSON.stringify(schemaJson)]
  );
  return result.rows[0];
}

// ── Instances ──

interface CreateInstanceInput {
  form_id: string;
  patient_id: string;
  admission_id?: string | null;
  values_json?: Record<string, unknown>;
  created_by?: string;
}

export async function createInstance(input: CreateInstanceInput) {
  const result = await query(
    `INSERT INTO form_instances (form_id, patient_id, admission_id, values_json, status, created_by)
     VALUES ($1, $2, $3, $4, 'DRAFT', $5) RETURNING *`,
    [
      input.form_id,
      input.patient_id,
      input.admission_id || null,
      JSON.stringify(input.values_json || {}),
      input.created_by || null,
    ]
  );
  return result.rows[0];
}

export async function getInstance(id: string) {
  const result = await query(
    `SELECT fi.*,
       ft.schema_json AS template_schema,
       p.name AS patient_name, p.mrn
     FROM form_instances fi
     LEFT JOIN form_templates ft ON ft.form_id = fi.form_id
       AND ft.version = (SELECT MAX(version) FROM form_templates WHERE form_id = fi.form_id)
     JOIN patients p ON p.id = fi.patient_id
     WHERE fi.id = $1`,
    [id]
  );
  if (result.rows.length === 0) throw ApiError.notFound('Form instance not found');
  return result.rows[0];
}

export async function patchInstance(id: string, valuesJson: Record<string, unknown>, status?: string) {
  const existing = await query('SELECT * FROM form_instances WHERE id = $1', [id]);
  if (existing.rows.length === 0) throw ApiError.notFound('Form instance not found');
  if (existing.rows[0].status === 'LOCKED') {
    throw ApiError.conflict('Form instance is locked');
  }

  const merged = { ...existing.rows[0].values_json, ...valuesJson };

  const fields = ['values_json = $1'];
  const values: unknown[] = [JSON.stringify(merged)];
  let i = 2;

  if (status) {
    const valid = ['DRAFT', 'IN_PROGRESS', 'COMPLETED', 'LOCKED'];
    if (!valid.includes(status)) throw ApiError.badRequest(`Invalid status: ${status}`);
    fields.push(`status = $${i++}`);
    values.push(status);
  }

  values.push(id);
  const result = await query(
    `UPDATE form_instances SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );
  return result.rows[0];
}

export async function listInstancesByPatient(patientId: string, admissionId?: string) {
  let sql = `SELECT fi.*, u.username AS created_by_name
     FROM form_instances fi
     LEFT JOIN users u ON u.id = fi.created_by
     WHERE fi.patient_id = $1`;
  const values: unknown[] = [patientId];

  if (admissionId) {
    sql += ' AND fi.admission_id = $2';
    values.push(admissionId);
  }

  sql += ' ORDER BY fi.created_at DESC';
  const result = await query(sql, values);
  return result.rows;
}

// ── Locks ──

export async function acquireLock(formId: string, userId: string, durationMinutes = 5) {
  // Clean expired locks
  await query('DELETE FROM form_locks WHERE expires_at < NOW()');

  const existing = await query('SELECT * FROM form_locks WHERE form_id = $1', [formId]);
  if (existing.rows.length > 0) {
    if (existing.rows[0].holder_user_id === userId) {
      // Extend existing lock
      const result = await query(
        `UPDATE form_locks SET expires_at = NOW() + $1 * INTERVAL '1 minute', lock_id = $2
         WHERE form_id = $3 RETURNING *`,
        [durationMinutes, uuidv4(), formId]
      );
      return result.rows[0];
    }
    throw ApiError.conflict('Form is locked by another user');
  }

  const result = await query(
    `INSERT INTO form_locks (form_id, holder_user_id, expires_at)
     VALUES ($1, $2, NOW() + $3 * INTERVAL '1 minute') RETURNING *`,
    [formId, userId, durationMinutes]
  );
  return result.rows[0];
}

export async function releaseLock(formId: string, userId: string) {
  const result = await query(
    'DELETE FROM form_locks WHERE form_id = $1 AND holder_user_id = $2 RETURNING *',
    [formId, userId]
  );
  if (result.rows.length === 0) {
    throw ApiError.notFound('Lock not found or not owned by you');
  }
  return { released: true };
}
