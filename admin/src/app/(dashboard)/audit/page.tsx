'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Table, Typography, Row, Col, Select, DatePicker, Button, Tag, Space, Input, message,
} from 'antd';
import { SearchOutlined, ReloadOutlined, ClearOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import api from '@/lib/api';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

interface AuditEvent {
  id: string;
  event_type: string;
  actor_id: string | null;
  actor_name: string | null;
  patient_id: string | null;
  entity_id: string | null;
  diff_json: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

interface Meta {
  page: number;
  limit: number;
  total: number;
}

interface UserOption {
  id: string;
  username: string;
}

const EVENT_TYPES = [
  'LOGIN', 'LOGOUT', 'PATIENT_CREATE', 'PATIENT_UPDATE',
  'ADMISSION_CREATE', 'ADMISSION_DISCHARGE',
  'FORM_CREATE', 'FORM_UPDATE', 'FORM_LOCK', 'FORM_UNLOCK',
  'PRESCRIPTION_CREATE', 'VITALS_RECORD', 'NURSING_NOTE',
  'USER_CREATE', 'USER_UPDATE', 'BED_UPDATE',
];

const EVENT_COLORS: Record<string, string> = {
  LOGIN: 'green', LOGOUT: 'default',
  PATIENT_CREATE: 'blue', PATIENT_UPDATE: 'cyan',
  ADMISSION_CREATE: 'purple', ADMISSION_DISCHARGE: 'orange',
  FORM_CREATE: 'geekblue', FORM_UPDATE: 'geekblue',
  PRESCRIPTION_CREATE: 'magenta', VITALS_RECORD: 'lime',
  NURSING_NOTE: 'gold', USER_CREATE: 'red', USER_UPDATE: 'red',
  BED_UPDATE: 'volcano',
};

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [meta, setMeta] = useState<Meta>({ page: 1, limit: 20, total: 0 });
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<UserOption[]>([]);

  const [eventType, setEventType] = useState<string | undefined>();
  const [actorId, setActorId] = useState<string | undefined>();
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [entitySearch, setEntitySearch] = useState('');

  useEffect(() => {
    api.get('/users').then((res) => {
      setUsers(res.data.data.map((u: UserOption) => ({ id: u.id, username: u.username })));
    }).catch(() => {});
  }, []);

  const fetchEvents = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (eventType) params.event_type = eventType;
      if (actorId) params.actor_id = actorId;
      if (dateRange?.[0]) params.from = dateRange[0].startOf('day').toISOString();
      if (dateRange?.[1]) params.to = dateRange[1].endOf('day').toISOString();
      const res = await api.get('/audit/events', { params });
      setEvents(res.data.data);
      setMeta(res.data.meta);
    } catch {
      message.error('Failed to load audit events');
    } finally {
      setLoading(false);
    }
  }, [eventType, actorId, dateRange]);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const clearFilters = () => {
    setEventType(undefined);
    setActorId(undefined);
    setDateRange(null);
    setEntitySearch('');
  };

  const filtered = entitySearch
    ? events.filter((e) =>
        e.entity_id?.toLowerCase().includes(entitySearch.toLowerCase()) ||
        e.patient_id?.toLowerCase().includes(entitySearch.toLowerCase())
      )
    : events;

  const columns = [
    {
      title: 'Time',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (d: string) => (
        <Space direction="vertical" size={0}>
          <Text style={{ fontSize: 13 }}>{dayjs(d).format('DD MMM YYYY')}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>{dayjs(d).format('HH:mm:ss')}</Text>
        </Space>
      ),
    },
    {
      title: 'Event',
      dataIndex: 'event_type',
      key: 'event_type',
      width: 200,
      render: (t: string) => (
        <Tag color={EVENT_COLORS[t] || 'default'}>{t.replace(/_/g, ' ')}</Tag>
      ),
    },
    {
      title: 'Actor',
      dataIndex: 'actor_name',
      key: 'actor_name',
      width: 140,
      render: (n: string | null) => n ? <Text strong>{n}</Text> : <Text type="secondary">System</Text>,
    },
    {
      title: 'Entity ID',
      dataIndex: 'entity_id',
      key: 'entity_id',
      width: 200,
      render: (e: string | null) => e ? <Text code style={{ fontSize: 11 }}>{e}</Text> : '—',
    },
    {
      title: 'Patient ID',
      dataIndex: 'patient_id',
      key: 'patient_id',
      width: 200,
      render: (p: string | null) => p ? <Text code style={{ fontSize: 11 }}>{p.slice(0, 8)}...</Text> : '—',
    },
    {
      title: 'IP',
      dataIndex: 'ip_address',
      key: 'ip_address',
      width: 130,
      render: (ip: string | null) => ip || '—',
    },
    {
      title: 'Changes',
      dataIndex: 'diff_json',
      key: 'diff_json',
      ellipsis: true,
      render: (d: Record<string, unknown> | null) => {
        if (!d || Object.keys(d).length === 0) return '—';
        const keys = Object.keys(d);
        return (
          <Text type="secondary" style={{ fontSize: 12 }}>
            {keys.slice(0, 3).join(', ')}{keys.length > 3 ? ` +${keys.length - 3} more` : ''}
          </Text>
        );
      },
    },
  ];

  return (
    <div>
      <Title level={2} style={{ marginBottom: 16 }}>Audit Log</Title>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={6}>
            <Select
              placeholder="Event Type"
              allowClear
              style={{ width: '100%' }}
              value={eventType}
              onChange={setEventType}
              showSearch
              options={EVENT_TYPES.map((t) => ({ value: t, label: t.replace(/_/g, ' ') }))}
            />
          </Col>
          <Col xs={24} sm={6}>
            <Select
              placeholder="Actor"
              allowClear
              style={{ width: '100%' }}
              value={actorId}
              onChange={setActorId}
              showSearch
              optionFilterProp="label"
              options={users.map((u) => ({ value: u.id, label: u.username }))}
            />
          </Col>
          <Col xs={24} sm={6}>
            <RangePicker
              style={{ width: '100%' }}
              value={dateRange}
              onChange={(vals) => setDateRange(vals)}
            />
          </Col>
          <Col xs={24} sm={6}>
            <Input
              placeholder="Search entity/patient ID..."
              prefix={<SearchOutlined />}
              value={entitySearch}
              onChange={(e) => setEntitySearch(e.target.value)}
              allowClear
            />
          </Col>
        </Row>
        <Row style={{ marginTop: 12 }} justify="end">
          <Space>
            <Button icon={<ClearOutlined />} onClick={clearFilters}>Clear</Button>
            <Button icon={<ReloadOutlined />} type="primary" onClick={() => fetchEvents(1)}>Refresh</Button>
          </Space>
        </Row>
      </Card>

      <Card>
        <Table
          dataSource={filtered}
          columns={columns}
          rowKey="id"
          loading={loading}
          size="small"
          pagination={{
            current: meta.page,
            pageSize: meta.limit,
            total: meta.total,
            showTotal: (total) => `Total ${total} events`,
            showSizeChanger: false,
            onChange: (page) => fetchEvents(page),
          }}
          expandable={{
            expandedRowRender: (record: AuditEvent) => (
              <div style={{ padding: 8 }}>
                <Text strong>Full Details:</Text>
                <pre style={{ fontSize: 11, margin: '8px 0', background: '#fafafa', padding: 12, borderRadius: 4, maxHeight: 200, overflow: 'auto' }}>
                  {JSON.stringify({
                    id: record.id,
                    event_type: record.event_type,
                    actor_id: record.actor_id,
                    patient_id: record.patient_id,
                    entity_id: record.entity_id,
                    ip_address: record.ip_address,
                    diff_json: record.diff_json,
                    created_at: record.created_at,
                  }, null, 2)}
                </pre>
              </div>
            ),
            rowExpandable: () => true,
          }}
        />
      </Card>
    </div>
  );
}
