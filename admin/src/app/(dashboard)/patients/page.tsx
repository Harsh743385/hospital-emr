'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Table, Input, Tag, Button, Space, Typography, Row, Col, Select, message,
} from 'antd';
import {
  SearchOutlined, PlusOutlined, EyeOutlined, ReloadOutlined,
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import dayjs from 'dayjs';
import api from '@/lib/api';

const { Title } = Typography;

interface Patient {
  id: string;
  mrn: string;
  name: string;
  dob: string | null;
  gender: string | null;
  phone: string | null;
  created_at: string;
}

interface Meta {
  page: number;
  limit: number;
  total: number;
}

export default function PatientsPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0 });
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<string | undefined>();

  const fetchPatients = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (search) params.q = search;
      const res = await api.get('/patients/search', { params });
      setPatients(res.data.data);
      setMeta(res.data.meta);
    } catch {
      message.error('Failed to load patients');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const handleSearch = () => fetchPatients(1);

  const filteredPatients = genderFilter
    ? patients.filter((p) => p.gender === genderFilter)
    : patients;

  const columns = [
    {
      title: 'MRN',
      dataIndex: 'mrn',
      key: 'mrn',
      width: 120,
      render: (mrn: string) => <span style={{ fontWeight: 600 }}>{mrn}</span>,
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a: Patient, b: Patient) => a.name.localeCompare(b.name),
    },
    {
      title: 'Gender',
      dataIndex: 'gender',
      key: 'gender',
      width: 100,
      render: (g: string | null) => {
        if (!g) return '—';
        const colors: Record<string, string> = { MALE: 'blue', FEMALE: 'pink', OTHER: 'purple' };
        return <Tag color={colors[g] || 'default'}>{g}</Tag>;
      },
    },
    {
      title: 'DOB',
      dataIndex: 'dob',
      key: 'dob',
      width: 120,
      render: (d: string | null) => d ? dayjs(d).format('DD MMM YYYY') : '—',
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      width: 140,
      render: (p: string | null) => p || '—',
    },
    {
      title: 'Registered',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 120,
      render: (d: string) => dayjs(d).format('DD MMM YYYY'),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 80,
      render: (_: unknown, record: Patient) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => router.push(`/patients/${record.id}`)}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Col><Title level={2} style={{ margin: 0 }}>Patients</Title></Col>
        <Col>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/patients/new')}>
            Register Patient
          </Button>
        </Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Row gutter={12} align="middle">
          <Col flex="auto">
            <Input
              placeholder="Search by name or MRN..."
              prefix={<SearchOutlined />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onPressEnter={handleSearch}
              allowClear
            />
          </Col>
          <Col>
            <Select
              placeholder="Gender"
              allowClear
              style={{ width: 120 }}
              value={genderFilter}
              onChange={setGenderFilter}
              options={[
                { value: 'MALE', label: 'Male' },
                { value: 'FEMALE', label: 'Female' },
                { value: 'OTHER', label: 'Other' },
              ]}
            />
          </Col>
          <Col>
            <Space>
              <Button icon={<SearchOutlined />} type="primary" onClick={handleSearch}>Search</Button>
              <Button icon={<ReloadOutlined />} onClick={() => { setSearch(''); setGenderFilter(undefined); fetchPatients(1); }} />
            </Space>
          </Col>
        </Row>
      </Card>

      <Card>
        <Table
          dataSource={filteredPatients}
          columns={columns}
          rowKey="id"
          loading={loading}
          pagination={{
            current: meta.page,
            pageSize: meta.limit,
            total: meta.total,
            showTotal: (total) => `Total ${total} patients`,
            showSizeChanger: false,
            onChange: (page) => fetchPatients(page),
          }}
        />
      </Card>
    </div>
  );
}
