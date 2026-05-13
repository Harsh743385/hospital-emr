import { query } from '../config/database';

interface CreateAuditInput {
  event_type: string;
  actor_id?: string | null;
  patient_id?: string | null;
  entity_id?: string | null;
  diff_json?: Record<string, unknown>;
  ip_address?: string | null;
}

interface SearchParams {
  event_type?: string;
  actor_id?: string;
  patient_id?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

export async function create(input: CreateAuditInput) {
  const result = await query(
    `INSERT INTO audit_events (event_type, actor_id, patient_id, entity_id, diff_json, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [
      input.event_type,
      input.actor_id || null,
      input.patient_id || null,
      input.entity_id || null,
      input.diff_json ? JSON.stringify(input.diff_json) : null,
      input.ip_address || null,
    ]
  );
  return result.rows[0];
}

export async function search(params: SearchParams) {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (params.event_type) {
    conditions.push(`ae.event_type = $${i++}`);
    values.push(params.event_type);
  }
  if (params.actor_id) {
    conditions.push(`ae.actor_id = $${i++}`);
    values.push(params.actor_id);
  }
  if (params.patient_id) {
    conditions.push(`ae.patient_id = $${i++}`);
    values.push(params.patient_id);
  }
  if (params.from) {
    conditions.push(`ae.created_at >= $${i++}`);
    values.push(params.from);
  }
  if (params.to) {
    conditions.push(`ae.created_at <= $${i++}`);
    values.push(params.to);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (params.page - 1) * params.limit;

  const countResult = await query(`SELECT COUNT(*) FROM audit_events ae ${where}`, values);
  const total = parseInt(countResult.rows[0].count, 10);

  const dataResult = await query(
    `SELECT ae.*, u.username AS actor_name
     FROM audit_events ae
     LEFT JOIN users u ON u.id = ae.actor_id
     ${where}
     ORDER BY ae.created_at DESC
     LIMIT $${i} OFFSET $${i + 1}`,
    [...values, params.limit, offset]
  );

  return { events: dataResult.rows, total, page: params.page, limit: params.limit };
}
