import { query } from '../config/database';
import { ApiError } from '../utils/ApiError';

export async function getAll(ward?: string, status?: string) {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (ward) {
    conditions.push(`ward = $${i++}`);
    values.push(ward);
  }
  if (status) {
    conditions.push(`status = $${i++}`);
    values.push(status);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT b.*,
       (SELECT row_to_json(sub) FROM (
          SELECT a.id as admission_id, a.patient_id,
                 p.name as patient_name, p.mrn,
                 a.admitted_at, a.doctor_id
          FROM admissions a
          JOIN patients p ON p.id = a.patient_id
          WHERE a.bed_id = b.id AND a.status = 'ACTIVE'
          LIMIT 1
       ) sub) AS current_admission
     FROM beds b ${where}
     ORDER BY b.ward, b.room, b.number`,
    values
  );
  return result.rows;
}

export async function getById(id: string) {
  const result = await query('SELECT * FROM beds WHERE id = $1', [id]);
  if (result.rows.length === 0) throw ApiError.notFound('Bed not found');
  return result.rows[0];
}

export async function updateStatus(id: string, status: string) {
  const valid = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE', 'RESERVED'];
  if (!valid.includes(status)) {
    throw ApiError.badRequest(`Status must be one of: ${valid.join(', ')}`);
  }

  const result = await query(
    'UPDATE beds SET status = $1 WHERE id = $2 RETURNING *',
    [status, id]
  );
  if (result.rows.length === 0) throw ApiError.notFound('Bed not found');
  return result.rows[0];
}

export async function getWardSummary() {
  const result = await query(
    `SELECT ward,
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE status = 'AVAILABLE') AS available,
       COUNT(*) FILTER (WHERE status = 'OCCUPIED') AS occupied,
       COUNT(*) FILTER (WHERE status = 'MAINTENANCE') AS maintenance,
       COUNT(*) FILTER (WHERE status = 'RESERVED') AS reserved
     FROM beds GROUP BY ward ORDER BY ward`
  );
  return result.rows;
}
