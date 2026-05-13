import { query } from '../config/database';
import { ApiError } from '../utils/ApiError';

interface CreatePatientInput {
  mrn: string;
  name: string;
  dob?: string | null;
  gender?: string | null;
  phone?: string | null;
  address_json?: Record<string, unknown>;
  abha_id?: string | null;
}

interface UpdatePatientInput {
  name?: string;
  dob?: string | null;
  gender?: string | null;
  phone?: string | null;
  address_json?: Record<string, unknown>;
  abha_id?: string | null;
}

interface SearchParams {
  q?: string;
  mrn?: string;
  phone?: string;
  page: number;
  limit: number;
}

export async function search(params: SearchParams) {
  const { q, mrn, phone, page, limit } = params;
  const conditions: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (q) {
    conditions.push(`(name ILIKE $${paramIndex} OR mrn ILIKE $${paramIndex})`);
    values.push(`%${q}%`);
    paramIndex++;
  }
  if (mrn) {
    conditions.push(`mrn = $${paramIndex}`);
    values.push(mrn);
    paramIndex++;
  }
  if (phone) {
    conditions.push(`phone = $${paramIndex}`);
    values.push(phone);
    paramIndex++;
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const countResult = await query(`SELECT COUNT(*) FROM patients ${where}`, values);
  const total = parseInt(countResult.rows[0].count, 10);

  const dataResult = await query(
    `SELECT * FROM patients ${where} ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
    [...values, limit, offset]
  );

  return { patients: dataResult.rows, total, page, limit };
}

export async function getById(id: string) {
  const result = await query(
    `SELECT p.*,
       (SELECT json_agg(a.*) FROM admissions a WHERE a.patient_id = p.id) AS admissions
     FROM patients p WHERE p.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    throw ApiError.notFound('Patient not found');
  }
  return result.rows[0];
}

export async function create(input: CreatePatientInput) {
  const existing = await query('SELECT id FROM patients WHERE mrn = $1', [input.mrn]);
  if (existing.rows.length > 0) {
    throw ApiError.conflict(`Patient with MRN ${input.mrn} already exists`);
  }

  const result = await query(
    `INSERT INTO patients (mrn, name, dob, gender, phone, address_json, abha_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      input.mrn,
      input.name,
      input.dob || null,
      input.gender || null,
      input.phone || null,
      JSON.stringify(input.address_json || {}),
      input.abha_id || null,
    ]
  );
  return result.rows[0];
}

export async function update(id: string, input: UpdatePatientInput) {
  const existing = await query('SELECT id FROM patients WHERE id = $1', [id]);
  if (existing.rows.length === 0) {
    throw ApiError.notFound('Patient not found');
  }

  const fields: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (input.name !== undefined) {
    fields.push(`name = $${paramIndex++}`);
    values.push(input.name);
  }
  if (input.dob !== undefined) {
    fields.push(`dob = $${paramIndex++}`);
    values.push(input.dob);
  }
  if (input.gender !== undefined) {
    fields.push(`gender = $${paramIndex++}`);
    values.push(input.gender);
  }
  if (input.phone !== undefined) {
    fields.push(`phone = $${paramIndex++}`);
    values.push(input.phone);
  }
  if (input.address_json !== undefined) {
    fields.push(`address_json = $${paramIndex++}`);
    values.push(JSON.stringify(input.address_json));
  }
  if (input.abha_id !== undefined) {
    fields.push(`abha_id = $${paramIndex++}`);
    values.push(input.abha_id);
  }

  if (fields.length === 0) {
    throw ApiError.badRequest('No fields to update');
  }

  values.push(id);
  const result = await query(
    `UPDATE patients SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
    values
  );
  return result.rows[0];
}
