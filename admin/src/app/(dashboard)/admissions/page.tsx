'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Table, Tag, Typography, Row, Col, Select, Button, Space, Statistic,
  Modal, Form, Input, message, Spin,
} from 'antd';
import {
  PlusOutlined, ReloadOutlined, MedicineBoxOutlined, CheckCircleOutlined,
  SwapOutlined, ExportOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import api from '@/lib/api';

dayjs.extend(relativeTime);

const { Title, Text } = Typography;

interface Admission {
  id: string;
  patient_id: string;
  patient_name: string;
  mrn: string;
  type: string;
  status: string;
  ward: string | null;
  room: string | null;
  bed_number: string | null;
  doctor_name: string | null;
  admitted_at: string;
  discharged_at: string | null;
}

interface Meta { page: number; limit: number; total: number; }

interface Bed { id: string; ward: string; room: string; number: string; status: string; }

export default function AdmissionsPage() {
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0 });
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string | undefined>('ACTIVE');
  const [typeFilter, setTypeFilter] = useState<string | undefined>();

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [beds, setBeds] = useState<Bed[]>([]);

  const [counts, setCounts] = useState({ active: 0, discharged: 0, total: 0 });

  const fetchAdmissions = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      const res = await api.get('/admissions', { params });
      setAdmissions(res.data.data);
      setMeta(res.data.meta);
    } catch {
      message.error('Failed to load admissions');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter]);

  const fetchCounts = useCallback(async () => {
    try {
      const [active, all] = await Promise.all([
        api.get('/admissions', { params: { status: 'ACTIVE', limit: 1 } }),
        api.get('/admissions', { params: { limit: 1 } }),
      ]);
      setCounts({
        active: active.data.meta.total,
        discharged: all.data.meta.total - active.data.meta.total,
        total: all.data.meta.total,
      });
    } catch {}
  }, []);

  useEffect(() => { fetchAdmissions(); fetchCounts(); }, [fetchAdmissions, fetchCounts]);

  const openCreate = async () => {
    createForm.resetFields();
    try {
      const res = await api.get('/beds', { params: { status: 'AVAILABLE' } });
      setBeds(res.data.data);
    } catch {}
    setCreateOpen(true);
  };

  const handleCreate = async () => {
    try {
      const values = await createForm.validateFields();
      setSaving(true);
      await api.post('/admissions', values);
      message.success('Admission created');
      setCreateOpen(false);
      fetchAdmissions();
      fetchCounts();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      if (error.response?.data?.error) message.error(error.response.data.error);
    } finally {
      setSaving(false);
    }
  };

  const handleDischarge = async (id: string) => {
    Modal.confirm({
      title: 'Confirm Discharge',
      content: 'Are you sure you want to discharge this patient? The bed will be freed.',
      okText: 'Discharge',
      okType: 'danger',
      onOk: async () => {
        try {
          await api.post(`/admissions/${id}/discharge`);
          message.success('Patient discharged');
          fetchAdmissions();
          fetchCounts();
        } catch {
          message.error('Discharge failed');
        }
      },
    });
  };

  const statusColors: Record<string, string> = {
    ACTIVE: 'processing', DISCHARGED: 'success', TRANSFERRED: 'warning', LAMA: 'error',
  };

  const columns = [
    {
      title: 'Patient',
      key: 'patient',
      render: (_: unknown, r: Admission) => (
        <Space direction="vertical" size={0}>
          <Text strong>{r.patient_name}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>{r.mrn}</Text>
        </Space>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 80,
      render: (t: string) => <Tag color={t === 'IPD' ? 'blue' : 'green'}>{t}</Tag>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (s: string) => <Tag color={statusColors[s] || 'default'}>{s}</Tag>,
    },
    {
      title: 'Ward / Bed',
      key: 'ward',
      width: 160,
      render: (_: unknown, r: Admission) => r.ward ? `${r.ward} / ${r.bed_number}` : '—',
    },
    {
      title: 'Doctor',
      dataIndex: 'doctor_name',
      key: 'doctor',
      width: 130,
      render: (d: string | null) => d || '—',
    },
    {
      title: 'Admitted',
      dataIndex: 'admitted_at',
      key: 'admitted',
      width: 150,
      render: (d: string) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 13 }}>{dayjs(d).format('DD MMM YYYY')}</Text>
          <Text type="secondary" style={{ fontSize: 11 }}>{dayjs(d).fromNow()}</Text>
        </Space>
      ),
    },
    {
      title: 'Discharged',
      dataIndex: 'discharged_at',
      key: 'discharged',
      width: 130,
      render: (d: string | null) => d ? dayjs(d).format('DD MMM YYYY HH:mm') : '—',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 110,
      render: (_: unknown, r: Admission) =>
        r.status === 'ACTIVE' ? (
          <Button type="link" danger size="small" icon={<ExportOutlined />} onClick={() => handleDischarge(r.id)}>
            Discharge
          </Button>
        ) : null,
    },
  ];

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Col><Title level={2} style={{ margin: 0 }}>Admissions</Title></Col>
        <Col>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>New Admission</Button>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card><Statistic title="Active" value={counts.active} prefix={<MedicineBoxOutlined />} valueStyle={{ color: '#1890ff' }} /></Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card><Statistic title="Discharged" value={counts.discharged} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} /></Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card><Statistic title="Total" value={counts.total} prefix={<SwapOutlined />} /></Card>
        </Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Row gutter={12} align="middle">
          <Col>
            <Select placeholder="Status" allowClear style={{ width: 140 }} value={statusFilter} onChange={setStatusFilter}
              options={[
                { value: 'ACTIVE', label: 'Active' }, { value: 'DISCHARGED', label: 'Discharged' },
                { value: 'TRANSFERRED', label: 'Transferred' }, { value: 'LAMA', label: 'LAMA' },
              ]}
            />
          </Col>
          <Col>
            <Select placeholder="Type" allowClear style={{ width: 120 }} value={typeFilter} onChange={setTypeFilter}
              options={[{ value: 'IPD', label: 'IPD' }, { value: 'OPD', label: 'OPD' }]}
            />
          </Col>
          <Col>
            <Button icon={<ReloadOutlined />} onClick={() => fetchAdmissions(1)} />
          </Col>
        </Row>
      </Card>

      <Card>
        <Table
          dataSource={admissions} columns={columns} rowKey="id" loading={loading} size="small"
          pagination={{
            current: meta.page, pageSize: meta.limit, total: meta.total,
            showTotal: (t) => `Total ${t}`, onChange: (p) => fetchAdmissions(p),
          }}
        />
      </Card>

      <Modal title="New Admission" open={createOpen} onCancel={() => setCreateOpen(false)}
        onOk={handleCreate} confirmLoading={saving} okText="Create">
        <Form form={createForm} layout="vertical">
          <Form.Item name="patient_id" label="Patient ID" rules={[{ required: true, message: 'Required' }]}>
            <Input placeholder="Patient UUID" />
          </Form.Item>
          <Form.Item name="type" label="Type" rules={[{ required: true, message: 'Required' }]}>
            <Select options={[{ value: 'IPD', label: 'IPD' }, { value: 'OPD', label: 'OPD' }]} />
          </Form.Item>
          <Form.Item name="bed_id" label="Bed (for IPD)">
            <Select allowClear placeholder="Select available bed" showSearch optionFilterProp="label"
              options={beds.map((b) => ({ value: b.id, label: `${b.ward} / ${b.room} / ${b.number}` }))}
            />
          </Form.Item>
          <Form.Item name="doctor_id" label="Doctor ID">
            <Input placeholder="Doctor UUID (optional)" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
