import { query } from '../config/database';
import { ApiError } from '../utils/ApiError';

interface CreateNoteInput {
  patient_id: string;
  nurse_id: string;
  note_text?: string;
  scribble_ref_id?: string | null;
}

interface SearchParams {
  patient_id: string;
  page: number;
  limit: number;
}

export async function create(input: CreateNoteInput) {
  const patientCheck = await query('SELECT id FROM patients WHERE id = $1', [input.patient_id]);
  if (patientCheck.rows.length === 0) throw ApiError.notFound('Patient not found');

  const result = await query(
    `INSERT INTO nursing_notes (patient_id, nurse_id, note_text, scribble_ref_id)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [input.patient_id, input.nurse_id, input.note_text || null, input.scribble_ref_id || null]
  );
  return result.rows[0];
}

export async function search(params: SearchParams) {
  const offset = (params.page - 1) * params.limit;

  const countResult = await query(
    'SELECT COUNT(*) FROM nursing_notes WHERE patient_id = $1',
    [params.patient_id]
  );
  const total = parseInt(countResult.rows[0].count, 10);

  const dataResult = await query(
    `SELECT nn.*, u.username AS nurse_name
     FROM nursing_notes nn
     JOIN users u ON u.id = nn.nurse_id
     WHERE nn.patient_id = $1
     ORDER BY nn.created_at DESC
     LIMIT $2 OFFSET $3`,
    [params.patient_id, params.limit, offset]
  );

  return { notes: dataResult.rows, total, page: params.page, limit: params.limit };
}
