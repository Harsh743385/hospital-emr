import { query } from '../config/database';

export async function getStats() {
  const [patients, activeAdmissions, todayDischarges, bedsAvailable, totalBeds] = await Promise.all([
    query('SELECT COUNT(*) FROM patients'),
    query("SELECT COUNT(*) FROM admissions WHERE status = 'ACTIVE'"),
    query("SELECT COUNT(*) FROM admissions WHERE status = 'DISCHARGED' AND discharged_at::date = CURRENT_DATE"),
    query("SELECT COUNT(*) FROM beds WHERE status = 'AVAILABLE'"),
    query('SELECT COUNT(*) FROM beds'),
  ]);

  return {
    totalPatients: parseInt(patients.rows[0].count, 10),
    activeAdmissions: parseInt(activeAdmissions.rows[0].count, 10),
    todayDischarges: parseInt(todayDischarges.rows[0].count, 10),
    bedsAvailable: parseInt(bedsAvailable.rows[0].count, 10),
    totalBeds: parseInt(totalBeds.rows[0].count, 10),
  };
}

export async function getRecentAuditEvents(limit = 10) {
  const result = await query(
    `SELECT ae.*, u.username AS actor_name
     FROM audit_events ae
     LEFT JOIN users u ON u.id = ae.actor_id
     ORDER BY ae.created_at DESC LIMIT $1`,
    [limit]
  );
  return result.rows;
}

export async function getAdmissionsByWard() {
  const result = await query(
    `SELECT b.ward,
       COUNT(*) FILTER (WHERE a.status = 'ACTIVE') AS active,
       COUNT(b.id) AS total_beds
     FROM beds b
     LEFT JOIN admissions a ON a.bed_id = b.id AND a.status = 'ACTIVE'
     GROUP BY b.ward ORDER BY b.ward`
  );
  return result.rows;
}

export async function getRecentAdmissions(limit = 10) {
  const result = await query(
    `SELECT a.id, a.type, a.status, a.admitted_at,
       p.name AS patient_name, p.mrn,
       b.ward, b.number AS bed_number,
       u.username AS doctor_name
     FROM admissions a
     JOIN patients p ON p.id = a.patient_id
     LEFT JOIN beds b ON b.id = a.bed_id
     LEFT JOIN users u ON u.id = a.doctor_id
     ORDER BY a.admitted_at DESC LIMIT $1`,
    [limit]
  );
  return result.rows;
}
