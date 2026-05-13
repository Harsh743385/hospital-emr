'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Table, Typography, Button, Space, Modal, Input, Tag, message, Row, Col, Empty,
} from 'antd';
import { PlusOutlined, ReloadOutlined, EyeOutlined, EditOutlined, CopyOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

interface FormTemplate {
  id: string;
  form_id: string;
  version: number;
  schema_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export default function FormsPage() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<FormTemplate[]>([]);
  const [loading, setLoading] = useState(false);

  const [viewOpen, setViewOpen] = useState(false);
  const [viewTemplate, setViewTemplate] = useState<FormTemplate | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editFormId, setEditFormId] = useState('');
  const [editSchema, setEditSchema] = useState('');
  const [saving, setSaving] = useState(false);
  const [isNew, setIsNew] = useState(false);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/forms/templates');
      setTemplates(res.data.data);
    } catch {
      message.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const openView = (t: FormTemplate) => {
    setViewTemplate(t);
    setViewOpen(true);
  };

  const openCreate = () => {
    setIsNew(true);
    setEditFormId('');
    setEditSchema(JSON.stringify({
      formId: '',
      title: '',
      version: 1,
      sections: [
        {
          id: 'section_1',
          title: 'Section 1',
          fields: [
            { id: 'field_1', label: 'Field 1', type: 'text', required: true },
          ],
        },
      ],
      metadata: { printLayout: 'A4', supportsScribble: false },
    }, null, 2));
    setEditOpen(true);
  };

  const openEdit = (t: FormTemplate) => {
    setIsNew(false);
    setEditFormId(t.form_id);
    setEditSchema(JSON.stringify(t.schema_json, null, 2));
    setEditOpen(true);
  };

  const handleSave = async () => {
    if (!editFormId.trim()) {
      message.error('Form ID is required');
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(editSchema);
    } catch {
      message.error('Invalid JSON schema');
      return;
    }
    setSaving(true);
    try {
      await api.post(`/forms/template/${editFormId}`, { schema_json: parsed });
      message.success(isNew ? 'Template created' : 'New version saved');
      setEditOpen(false);
      fetchTemplates();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      message.error(error.response?.data?.error || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const copyId = (formId: string) => {
    navigator.clipboard.writeText(formId);
    message.success('Form ID copied');
  };

  const countFields = (schema: Record<string, unknown>): number => {
    const sections = (schema.sections as { fields?: unknown[] }[]) || [];
    return sections.reduce((sum, s) => sum + (s.fields?.length || 0), 0);
  };

  const columns = [
    {
      title: 'Form ID',
      dataIndex: 'form_id',
      key: 'form_id',
      render: (id: string) => (
        <Space>
          <Text code style={{ fontSize: 13 }}>{id}</Text>
          <Button type="text" size="small" icon={<CopyOutlined />} onClick={() => copyId(id)} />
        </Space>
      ),
    },
    {
      title: 'Title',
      key: 'title',
      render: (_: unknown, r: FormTemplate) => {
        const title = (r.schema_json as { title?: string }).title;
        return title || '—';
      },
    },
    {
      title: 'Version',
      dataIndex: 'version',
      key: 'version',
      width: 90,
      render: (v: number) => <Tag color="blue">v{v}</Tag>,
    },
    {
      title: 'Sections',
      key: 'sections',
      width: 90,
      render: (_: unknown, r: FormTemplate) => {
        const sections = (r.schema_json as { sections?: unknown[] }).sections || [];
        return sections.length;
      },
    },
    {
      title: 'Fields',
      key: 'fields',
      width: 80,
      render: (_: unknown, r: FormTemplate) => countFields(r.schema_json),
    },
    {
      title: 'Updated',
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: 140,
      render: (d: string) => dayjs(d).format('DD MMM YYYY HH:mm'),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 160,
      render: (_: unknown, r: FormTemplate) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => openView(r)}>View</Button>
          {user?.role === 'ADMIN' && (
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(r)}>Edit</Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Col><Title level={2} style={{ margin: 0 }}>Form Templates</Title></Col>
        <Col>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchTemplates} />
            {user?.role === 'ADMIN' && (
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>New Template</Button>
            )}
          </Space>
        </Col>
      </Row>

      <Card>
        <Table
          dataSource={templates} columns={columns} rowKey="id" loading={loading}
          pagination={false} size="small"
          locale={{ emptyText: <Empty description="No form templates" /> }}
        />
      </Card>

      {/* View Modal */}
      <Modal
        title={viewTemplate ? `${(viewTemplate.schema_json as { title?: string }).title || viewTemplate.form_id} (v${viewTemplate.version})` : ''}
        open={viewOpen} onCancel={() => setViewOpen(false)} footer={null} width={800}
      >
        {viewTemplate && (
          <div>
            <Paragraph>
              <Text strong>Form ID:</Text> <Text code>{viewTemplate.form_id}</Text>
            </Paragraph>
            <Paragraph>
              <Text strong>Sections:</Text>{' '}
              {((viewTemplate.schema_json as { sections?: { id: string; title: string; fields?: unknown[] }[] }).sections || []).map((s) => (
                <Tag key={s.id}>{s.title} ({s.fields?.length || 0} fields)</Tag>
              ))}
            </Paragraph>
            <Card size="small" title="Full Schema JSON" style={{ marginTop: 16 }}>
              <pre style={{
                fontSize: 11, maxHeight: 400, overflow: 'auto',
                background: '#fafafa', padding: 12, borderRadius: 4,
              }}>
                {JSON.stringify(viewTemplate.schema_json, null, 2)}
              </pre>
            </Card>
          </div>
        )}
      </Modal>

      {/* Create/Edit Modal */}
      <Modal
        title={isNew ? 'Create Form Template' : `Edit: ${editFormId} (creates new version)`}
        open={editOpen} onCancel={() => setEditOpen(false)}
        onOk={handleSave} confirmLoading={saving} width={800}
        okText={isNew ? 'Create' : 'Save New Version'}
      >
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Text strong>Form ID</Text>
            <Input
              value={editFormId}
              onChange={(e) => setEditFormId(e.target.value)}
              placeholder="e.g. discharge_summary_v1"
              disabled={!isNew}
              style={{ marginTop: 4 }}
            />
          </div>
          <div>
            <Text strong>Schema JSON</Text>
            <TextArea
              value={editSchema}
              onChange={(e) => setEditSchema(e.target.value)}
              rows={20}
              style={{ fontFamily: 'monospace', fontSize: 12, marginTop: 4 }}
            />
          </div>
        </Space>
      </Modal>
    </div>
  );
}
