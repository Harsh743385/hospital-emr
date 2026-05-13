import { query } from '../config/database';

export async function search(q: string, category?: string, limit = 20) {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (q) {
    conditions.push(`(name ILIKE $${i} OR generic_name ILIKE $${i})`);
    values.push(`%${q}%`);
    i++;
  }
  if (category) {
    conditions.push(`category = $${i}`);
    values.push(category);
    i++;
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT * FROM drugs ${where} ORDER BY name LIMIT $${i}`,
    [...values, limit]
  );
  return result.rows;
}
