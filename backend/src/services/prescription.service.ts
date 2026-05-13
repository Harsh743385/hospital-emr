import { query } from '../config/database';
import { ApiError } from '../utils/ApiError';

interface CreatePrescriptionInput {
  patient_id: string;
  encounter_id?: string | null;
  doctor_id: string;
  items_json: Record<string, unknown>[];
}

export async function create(input: CreatePrescriptionInput) {
  const patientCheck = await query('SELECT id FROM patients WHERE id = $1', [input.patient_id]);
  if (patientCheck.rows.length === 0) throw ApiError.notFound('Patient not found');

  const result = await query(
    `INSERT INTO prescriptions (patient_id, encounter_id, doctor_id, items_json)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [
      input.patient_id,
      input.encounter_id || null,
      input.doctor_id,
      JSON.stringify(input.items_json),
    ]
  );
  return result.rows[0];
}

export async function getByPatient(patientId: string) {
  const result = await query(
    `SELECT pr.*, u.username AS doctor_name
     FROM prescriptions pr
     JOIN users u ON u.id = pr.doctor_id
     WHERE pr.patient_id = $1
     ORDER BY pr.created_at DESC`,
    [patientId]
  );
  return result.rows;
}

export async function getById(id: string) {
  const result = await query(
    `SELECT pr.*, u.username AS doctor_name,
       p.name AS patient_name, p.mrn
     FROM prescriptions pr
     JOIN users u ON u.id = pr.doctor_id
     JOIN patients p ON p.id = pr.patient_id
     WHERE pr.id = $1`,
    [id]
  );
  if (result.rows.length === 0) throw ApiError.notFound('Prescription not found');
  return result.rows[0];
}
