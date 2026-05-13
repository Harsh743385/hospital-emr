'use client';

import React, { useEffect, useState } from 'react';
import {
  Card, Descriptions, Tag, Table, Tabs, Spin, Typography, Space, Button, Row, Col, Timeline, Empty,
} from 'antd';
import {
  ArrowLeftOutlined, UserOutlined, MedicineBoxOutlined, FileTextOutlined,
  HeartOutlined,
} from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import dayjs from 'dayjs';
import api from '@/lib/api';

const { Title, Text } = Typography;

interface PatientDetail {
  id: string;
  mrn: string;
  name: string;
  dob: string | null;
  gender: string | null;
  phone: string | null;
  abha_id: string | null;
  address_json: Record<string, string>;
  admissions: Admission[] | null;
  created_at: string;
}

interface Admission {
  id: string;
  type: string;
  status: string;
  admitted_at: string;
  discharged_at: string | null;
  bed_id: string | null;
  doctor_id: string | null;
}

interface Vital {
  id: string;
  recorded_at: string;
  bp_sys: number | null;
  bp_dia: number | null;
  pulse: number | null;
  temp: number | null;
  spo2: number | null;
  recorded_by_name: string | null;
}

interface NursingNote {
  id: string;
  note_text: string | null;
  nurse_name: string;
  created_at: string;
}

interface Prescription {
  id: string;
  items_json: Record<string, unknown>[];
  doctor_name: string;
  created_at: string;
}

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [vitals, setVitals] = useState<Vital[]>([]);
  const [notes, setNotes] = useState<NursingNote[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api.get(`/patients/${id}`),
      api.get(`/vitals/patient/${id}?limit=20`).catch(() => ({ data: { data: [] } })),
      api.get(`/nursing/notes?patient_id=${id}&limit=20`).catch(() => ({ data: { data: [] } })),
      api.get(`/prescriptions/patient/${id}`).catch(() => ({ data: { data: [] } })),
    ]).then(([pRes, vRes, nRes, prRes]) => {
      setPatient(pRes.data.data);
      setVitals(vRes.data.data);
      setNotes(nRes.data.data);
      setPrescriptions(prRes.data.data);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;
  if (!patient) return <Empty description="Patient not found" />;

  const age = patient.dob
    ? `${dayjs().diff(dayjs(patient.dob), 'year')} yrs`
    : '—';

  const admissionColumns = [
    { title: 'Type', dataIndex: 'type', key: 'type', render: (t: string) => <Tag color={t === 'IPD' ? 'blue' : 'green'}>{t}</Tag> },
    {
      title: 'Status', dataIndex: 'status', key: 'status',
      render: (s: string) => <Tag color={s === 'ACTIVE' ? 'processing' : 'success'}>{s}</Tag>,
    },
    { title: 'Admitted', dataIndex: 'admitted_at', key: 'admitted_at', render: (d: string) => dayjs(d).format('DD MMM YYYY HH:mm') },
    { title: 'Discharged', dataIndex: 'discharged_at', key: 'discharged_at', render: (d: string | null) => d ? dayjs(d).format('DD MMM YYYY HH:mm') : '—' },
  ];

  const vitalsColumns = [
    { title: 'Time', dataIndex: 'recorded_at', key: 'recorded_at', render: (d: string) => dayjs(d).format('DD MMM HH:mm') },
    { title: 'BP', key: 'bp', render: (_: unknown, r: Vital) => r.bp_sys && r.bp_dia ? `${r.bp_sys}/${r.bp_dia}` : '—' },
    { title: 'Pulse', dataIndex: 'pulse', key: 'pulse', render: (v: number | null) => v ?? '—' },
    { title: 'Temp', dataIndex: 'temp', key: 'temp', render: (v: number | null) => v ? `${v}°F` : '—' },
    { title: 'SpO2', dataIndex: 'spo2', key: 'spo2', render: (v: number | null) => v ? `${v}%` : '—' },
    { title: 'By', dataIndex: 'recorded_by_name', key: 'by', render: (n: string | null) => n || '—' },
  ];

  const address = patient.address_json || {};
  const addressStr = [address.line1, address.line2, address.city, address.state, address.pincode]
    .filter(Boolean).join(', ') || '—';

  const tabItems = [
    {
      key: 'admissions',
      label: <span><MedicineBoxOutlined /> Admissions</span>,
      children: (
        <Table
          dataSource={patient.admissions || []}
          columns={admissionColumns}
          rowKey="id"
          pagination={false}
          size="small"
          locale={{ emptyText: 'No admissions' }}
        />
      ),
    },
    {
      key: 'vitals',
      label: <span><HeartOutlined /> Vitals</span>,
      children: (
        <Table
          dataSource={vitals}
          columns={vitalsColumns}
          rowKey="id"
          pagination={false}
          size="small"
          locale={{ emptyText: 'No vitals recorded' }}
        />
      ),
    },
    {
      key: 'notes',
      label: <span><FileTextOutlined /> Nursing Notes</span>,
      children: notes.length > 0 ? (
        <Timeline
          items={notes.map((n) => ({
            children: (
              <div key={n.id}>
                <Text>{n.note_text || '(scribble note)'}</Text>
                <br />
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {n.nurse_name} — {dayjs(n.created_at).format('DD MMM YYYY HH:mm')}
                </Text>
              </div>
            ),
          }))}
        />
      ) : <Empty description="No nursing notes" />,
    },
    {
      key: 'prescriptions',
      label: <span><MedicineBoxOutlined /> Prescriptions</span>,
      children: prescriptions.length > 0 ? (
        <Space direction="vertical" style={{ width: '100%' }}>
          {prescriptions.map((p) => (
            <Card key={p.id} size="small" title={`Dr. ${p.doctor_name} — ${dayjs(p.created_at).format('DD MMM YYYY HH:mm')}`}>
              <pre style={{ fontSize: 12, margin: 0, whiteSpace: 'pre-wrap' }}>
                {JSON.stringify(p.items_json, null, 2)}
              </pre>
            </Card>
          ))}
        </Space>
      ) : <Empty description="No prescriptions" />,
    },
  ];

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/patients')} style={{ marginBottom: 16 }}>
        Back to Patients
      </Button>

      <Row gutter={16}>
        <Col xs={24} lg={8}>
          <Card>
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: 64, height: 64, borderRadius: '50%', background: '#1890ff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px',
                }}>
                  <UserOutlined style={{ fontSize: 28, color: '#fff' }} />
                </div>
                <Title level={4} style={{ margin: 0 }}>{patient.name}</Title>
                <Text type="secondary">MRN: {patient.mrn}</Text>
              </div>
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Gender">
                  {patient.gender ? <Tag>{patient.gender}</Tag> : '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Age">{age}</Descriptions.Item>
                <Descriptions.Item label="DOB">
                  {patient.dob ? dayjs(patient.dob).format('DD MMM YYYY') : '—'}
                </Descriptions.Item>
                <Descriptions.Item label="Phone">{patient.phone || '—'}</Descriptions.Item>
                <Descriptions.Item label="ABHA ID">{patient.abha_id || '—'}</Descriptions.Item>
                <Descriptions.Item label="Address">{addressStr}</Descriptions.Item>
                <Descriptions.Item label="Registered">
                  {dayjs(patient.created_at).format('DD MMM YYYY')}
                </Descriptions.Item>
              </Descriptions>
            </Space>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card>
            <Tabs items={tabItems} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
