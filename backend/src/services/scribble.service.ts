import { query } from '../config/database';
import { ApiError } from '../utils/ApiError';

interface ScribblePage {
  page_no: number;
  png_url: string;
  drawing_data_json?: Record<string, unknown>;
}

export async function addMultipage(formInstanceId: string, pages: ScribblePage[]) {
  const instanceCheck = await query('SELECT id FROM form_instances WHERE id = $1', [formInstanceId]);
  if (instanceCheck.rows.length === 0) {
    throw ApiError.notFound('Form instance not found');
  }

  const inserted = [];
  for (const page of pages) {
    const result = await query(
      `INSERT INTO scribble_images (form_instance_id, page_no, png_url, drawing_data_json)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [
        formInstanceId,
        page.page_no,
        page.png_url,
        page.drawing_data_json ? JSON.stringify(page.drawing_data_json) : null,
      ]
    );
    inserted.push(result.rows[0]);
  }
  return inserted;
}

export async function getByFormInstance(formInstanceId: string) {
  const result = await query(
    'SELECT * FROM scribble_images WHERE form_instance_id = $1 ORDER BY page_no',
    [formInstanceId]
  );
  return result.rows;
}

export async function getById(id: string) {
  const result = await query('SELECT * FROM scribble_images WHERE id = $1', [id]);
  if (result.rows.length === 0) throw ApiError.notFound('Scribble image not found');
  return result.rows[0];
}
