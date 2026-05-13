import { query, transaction } from '../config/database';

interface SyncItem {
  entity_type: string;
  entity_id: string;
  operation: 'CREATE' | 'UPDATE' | 'DELETE';
  payload_json: Record<string, unknown>;
}

interface SyncResult {
  entity_type: string;
  entity_id: string;
  status: 'ok' | 'error';
  error?: string;
}

export async function processBatch(items: SyncItem[]): Promise<SyncResult[]> {
  const results: SyncResult[] = [];

  for (const item of items) {
    try {
      await query(
        `INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, processed)
         VALUES ($1, $2, $3, $4, true)`,
        [item.entity_type, item.entity_id, item.operation, JSON.stringify(item.payload_json)]
      );

      await applySync(item);

      results.push({ entity_type: item.entity_type, entity_id: item.entity_id, status: 'ok' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      results.push({ entity_type: item.entity_type, entity_id: item.entity_id, status: 'error', error: message });
    }
  }

  return results;
}

async function applySync(item: SyncItem) {
  const { entity_type, entity_id, operation, payload_json } = item;

  switch (entity_type) {
    case 'patient':
      await syncPatient(entity_id, operation, payload_json);
      break;
    case 'nursing_note':
      await syncNursingNote(entity_id, operation, payload_json);
      break;
    case 'vitals':
      await syncVitals(entity_id, operation, payload_json);
      break;
    case 'form_instance':
      await syncFormInstance(entity_id, operation, payload_json);
      break;
    default:
      await query(
        `INSERT INTO sync_queue (entity_type, entity_id, operation, payload_json, processed)
         VALUES ($1, $2, $3, $4, false)`,
        [entity_type, entity_id, operation, JSON.stringify(payload_json)]
      );
      break;
  }
}

async function syncPatient(id: string, op: string, data: Record<string, unknown>) {
  if (op === 'CREATE') {
    await query(
      `INSERT INTO patients (id, mrn, name, dob, gender, phone, address_json, abha_id, synced_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name, dob = EXCLUDED.dob, gender = EXCLUDED.gender,
         phone = EXCLUDED.phone, address_json = EXCLUDED.address_json,
         abha_id = EXCLUDED.abha_id, synced_at = NOW()`,
      [id, data.mrn, data.name, data.dob || null, data.gender || null,
       data.phone || null, JSON.stringify(data.address_json || {}), data.abha_id || null]
    );
  } else if (op === 'UPDATE') {
    await query(
      `UPDATE patients SET name = COALESCE($2, name), phone = COALESCE($3, phone),
         address_json = COALESCE($4, address_json), synced_at = NOW()
       WHERE id = $1`,
      [id, data.name || null, data.phone || null,
       data.address_json ? JSON.stringify(data.address_json) : null]
    );
  }
}

async function syncNursingNote(id: string, op: string, data: Record<string, unknown>) {
  if (op === 'CREATE') {
    await query(
      `INSERT INTO nursing_notes (id, patient_id, nurse_id, note_text, scribble_ref_id, synced_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (id) DO UPDATE SET note_text = EXCLUDED.note_text, synced_at = NOW()`,
      [id, data.patient_id, data.nurse_id, data.note_text || null, data.scribble_ref_id || null]
    );
  }
}

async function syncVitals(id: string, op: string, data: Record<string, unknown>) {
  if (op === 'CREATE') {
    await query(
      `INSERT INTO vitals (id, patient_id, recorded_by, recorded_at, bp_sys, bp_dia, pulse, temp, spo2, weight, height)
       VALUES ($1, $2, $3, COALESCE($4, NOW()), $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO NOTHING`,
      [id, data.patient_id, data.recorded_by || null, data.recorded_at || null,
       data.bp_sys ?? null, data.bp_dia ?? null, data.pulse ?? null,
       data.temp ?? null, data.spo2 ?? null, data.weight ?? null, data.height ?? null]
    );
  }
}

async function syncFormInstance(id: string, op: string, data: Record<string, unknown>) {
  if (op === 'CREATE' || op === 'UPDATE') {
    await query(
      `INSERT INTO form_instances (id, form_id, patient_id, admission_id, values_json, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         values_json = EXCLUDED.values_json, status = EXCLUDED.status`,
      [id, data.form_id, data.patient_id, data.admission_id || null,
       JSON.stringify(data.values_json || {}), data.status || 'DRAFT', data.created_by || null]
    );
  }
}

export async function getPending(limit = 100) {
  const result = await query(
    'SELECT * FROM sync_queue WHERE processed = false ORDER BY created_at LIMIT $1',
    [limit]
  );
  return result.rows;
}
