import { query } from '../config/database';
import { ApiError } from '../utils/ApiError';

interface CreateVitalsInput {
  patient_id: string;
  recorded_by?: string;
  bp_sys?: number;
  bp_dia?: number;
  pulse?: number;
  temp?: number;
  spo2?: number;
  weight?: number;
  height?: number;
}

export async function create(input: CreateVitalsInput) {
  const patientCheck = await query('SELECT id FROM patients WHERE id = $1', [input.patient_id]);
  if (patientCheck.rows.length === 0) throw ApiError.notFound('Patient not found');

  const result = await query(
    `INSERT INTO vitals (patient_id, recorded_by, bp_sys, bp_dia, pulse, temp, spo2, weight, height)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [
      input.patient_id,
      input.recorded_by || null,
      input.bp_sys ?? null,
      input.bp_dia ?? null,
      input.pulse ?? null,
      input.temp ?? null,
      input.spo2 ?? null,
      input.weight ?? null,
      input.height ?? null,
    ]
  );
  return result.rows[0];
}

export async function getByPatient(patientId: string, limit = 50) {
  const result = await query(
    `SELECT v.*, u.username AS recorded_by_name
     FROM vitals v
     LEFT JOIN users u ON u.id = v.recorded_by
     WHERE v.patient_id = $1
     ORDER BY v.recorded_at DESC
     LIMIT $2`,
    [patientId, limit]
  );
  return result.rows;
}

export async function getLatest(patientId: string) {
  const result = await query(
    `SELECT v.*, u.username AS recorded_by_name
     FROM vitals v
     LEFT JOIN users u ON u.id = v.recorded_by
     WHERE v.patient_id = $1
     ORDER BY v.recorded_at DESC LIMIT 1`,
    [patientId]
  );
  return result.rows[0] || null;
}
