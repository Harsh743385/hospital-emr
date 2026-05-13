'use client';

import React, { useEffect, useState } from 'react';
import {
  Card, Row, Col, Statistic, Table, Tag, Typography, Spin, Space, Timeline,
} from 'antd';
import {
  TeamOutlined, MedicineBoxOutlined, CheckCircleOutlined,
  HomeOutlined, ClockCircleOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import api from '@/lib/api';

dayjs.extend(relativeTime);

const { Title } = Typography;

interface Stats {
  totalPatients: number;
  activeAdmissions: number;
  todayDischarges: number;
  bedsAvailable: number;
  totalBeds: number;
}

interface WardData {
  ward: string;
  active: string;
  total_beds: string;
}

interface RecentAdmission {
  id: string;
  type: string;
  status: string;
  admitted_at: string;
  patient_name: string;
  mrn: string;
  ward: string | null;
  bed_number: string | null;
  doctor_name: string | null;
}

interface AuditEvent {
  id: string;
  event_type: string;
  actor_name: string | null;
  created_at: string;
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [wardData, setWardData] = useState<WardData[]>([]);
  const [recentAdmissions, setRecentAdmissions] = useState<RecentAdmission[]>([]);
  const [recentAudit, setRecentAudit] = useState<AuditEvent[]>([]);

  useEffect(() => {
    api.get('/dashboard')
      .then((res) => {
        const d = res.data.data;
        setStats(d.stats);
        setWardData(d.wardData);
        setRecentAdmissions(d.recentAdmissions);
        setRecentAudit(d.recentAudit);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>;
  }

  const admissionColumns = [
    {
      title: 'Patient',
      dataIndex: 'patient_name',
      key: 'patient_name',
      render: (name: string, r: RecentAdmission) => (
        <Space direction="vertical" size={0}>
          <span style={{ fontWeight: 500 }}>{name}</span>
          <span style={{ fontSize: 12, color: '#888' }}>{r.mrn}</span>
        </Space>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (t: string) => <Tag color={t === 'IPD' ? 'blue' : 'green'}>{t}</Tag>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => {
        const colors: Record<string, string> = {
          ACTIVE: 'processing', DISCHARGED: 'success', TRANSFERRED: 'warning', LAMA: 'error',
        };
        return <Tag color={colors[s] || 'default'}>{s}</Tag>;
      },
    },
    {
      title: 'Ward / Bed',
      key: 'ward',
      render: (_: unknown, r: RecentAdmission) =>
        r.ward ? `${r.ward} / ${r.bed_number}` : '—',
    },
    {
      title: 'Doctor',
      dataIndex: 'doctor_name',
      key: 'doctor_name',
      render: (d: string | null) => d || '—',
    },
    {
      title: 'Admitted',
      dataIndex: 'admitted_at',
      key: 'admitted_at',
      render: (d: string) => dayjs(d).fromNow(),
    },
  ];

  const wardColumns = [
    { title: 'Ward', dataIndex: 'ward', key: 'ward' },
    { title: 'Active', dataIndex: 'active', key: 'active' },
    { title: 'Total Beds', dataIndex: 'total_beds', key: 'total_beds' },
    {
      title: 'Occupancy',
      key: 'occupancy',
      render: (_: unknown, r: WardData) => {
        const pct = parseInt(r.total_beds) > 0
          ? Math.round((parseInt(r.active) / parseInt(r.total_beds)) * 100) : 0;
        return <Tag color={pct > 80 ? 'red' : pct > 50 ? 'orange' : 'green'}>{pct}%</Tag>;
      },
    },
  ];

  return (
    <div>
      <Title level={2} style={{ marginBottom: 24 }}>Dashboard</Title>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Patients"
              value={stats?.totalPatients ?? 0}
              prefix={<TeamOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Active Admissions"
              value={stats?.activeAdmissions ?? 0}
              prefix={<MedicineBoxOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Today's Discharges"
              value={stats?.todayDischarges ?? 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Beds Available"
              value={`${stats?.bedsAvailable ?? 0} / ${stats?.totalBeds ?? 0}`}
              prefix={<HomeOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={16}>
          <Card title="Recent Admissions" size="small">
            <Table
              dataSource={recentAdmissions}
              columns={admissionColumns}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Ward Occupancy" size="small" style={{ marginBottom: 16 }}>
            <Table
              dataSource={wardData}
              columns={wardColumns}
              rowKey="ward"
              pagination={false}
              size="small"
            />
          </Card>
          <Card title="Recent Activity" size="small">
            <Timeline
              items={recentAudit.map((e) => ({
                color: 'blue',
                children: (
                  <div key={e.id}>
                    <div style={{ fontWeight: 500 }}>{e.event_type}</div>
                    <div style={{ fontSize: 12, color: '#888' }}>
                      <ClockCircleOutlined /> {dayjs(e.created_at).fromNow()}
                      {e.actor_name && ` by ${e.actor_name}`}
                    </div>
                  </div>
                ),
              }))}
            />
            {recentAudit.length === 0 && (
              <div style={{ color: '#888', textAlign: 'center' }}>No recent activity</div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
