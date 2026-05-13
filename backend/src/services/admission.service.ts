import { query, transaction } from '../config/database';
import { ApiError } from '../utils/ApiError';

interface CreateAdmissionInput {
  patient_id: string;
  bed_id?: string | null;
  doctor_id?: string | null;
  type: 'IPD' | 'OPD';
}

interface SearchParams {
  status?: string;
  type?: string;
  doctor_id?: string;
  page: number;
  limit: number;
}

export async function search(params: SearchParams) {
  const { status, type, doctor_id, page, limit } = params;
  const conditions: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (status) {
    conditions.push(`a.status = $${i++}`);
    values.push(status);
  }
  if (type) {
    conditions.push(`a.type = $${i++}`);
    values.push(type);
  }
  if (doctor_id) {
    conditions.push(`a.doctor_id = $${i++}`);
    values.push(doctor_id);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const countResult = await query(`SELECT COUNT(*) FROM admissions a ${where}`, values);
  const total = parseInt(countResult.rows[0].count, 10);

  const dataResult = await query(
    `SELECT a.*,
       p.name AS patient_name, p.mrn,
       b.ward, b.room, b.number AS bed_number,
       u.username AS doctor_name
     FROM admissions a
     JOIN patients p ON p.id = a.patient_id
     LEFT JOIN beds b ON b.id = a.bed_id
     LEFT JOIN users u ON u.id = a.doctor_id
     ${where}
     ORDER BY a.admitted_at DESC
     LIMIT $${i} OFFSET $${i + 1}`,
    [...values, limit, offset]
  );

  return { admissions: dataResult.rows, total, page, limit };
}

export async function getById(id: string) {
  const result = await query(
    `SELECT a.*,
       p.name AS patient_name, p.mrn, p.gender, p.dob, p.phone,
       b.ward, b.room, b.number AS bed_number,
       u.username AS doctor_name
     FROM admissions a
     JOIN patients p ON p.id = a.patient_id
     LEFT JOIN beds b ON b.id = a.bed_id
     LEFT JOIN users u ON u.id = a.doctor_id
     WHERE a.id = $1`,
    [id]
  );
  if (result.rows.length === 0) throw ApiError.notFound('Admission not found');
  return result.rows[0];
}

export async function create(input: CreateAdmissionInput) {
  return transaction(async (client) => {
    // Verify patient exists
    const patientCheck = await client.query('SELECT id FROM patients WHERE id = $1', [input.patient_id]);
    if (patientCheck.rows.length === 0) throw ApiError.notFound('Patient not found');

    // For IPD, verify and occupy bed
    if (input.type === 'IPD' && input.bed_id) {
      const bedCheck = await client.query(
        "SELECT id, status FROM beds WHERE id = $1 FOR UPDATE",
        [input.bed_id]
      );
      if (bedCheck.rows.length === 0) throw ApiError.notFound('Bed not found');
      if (bedCheck.rows[0].status !== 'AVAILABLE') {
        throw ApiError.conflict('Bed is not available');
      }
      await client.query("UPDATE beds SET status = 'OCCUPIED' WHERE id = $1", [input.bed_id]);
    }

    const result = await client.query(
      `INSERT INTO admissions (patient_id, bed_id, doctor_id, type, status)
       VALUES ($1, $2, $3, $4, 'ACTIVE')
       RETURNING *`,
      [input.patient_id, input.bed_id || null, input.doctor_id || null, input.type]
    );

    return result.rows[0];
  });
}

export async function discharge(id: string) {
  return transaction(async (client) => {
    const admResult = await client.query(
      "SELECT * FROM admissions WHERE id = $1 FOR UPDATE",
      [id]
    );
    if (admResult.rows.length === 0) throw ApiError.notFound('Admission not found');

    const admission = admResult.rows[0];
    if (admission.status !== 'ACTIVE') {
      throw ApiError.conflict('Admission is not active');
    }

    // Free the bed
    if (admission.bed_id) {
      await client.query("UPDATE beds SET status = 'AVAILABLE' WHERE id = $1", [admission.bed_id]);
    }

    const result = await client.query(
      `UPDATE admissions SET status = 'DISCHARGED', discharged_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id]
    );

    return result.rows[0];
  });
}
