'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Typography, Row, Col, Tag, Badge, Select, Space, Button, Statistic, Tooltip, message, Modal,
} from 'antd';
import {
  ReloadOutlined, HomeOutlined, CheckCircleOutlined, ToolOutlined, LockOutlined,
} from '@ant-design/icons';
import api from '@/lib/api';

const { Title, Text } = Typography;

interface Bed {
  id: string;
  ward: string;
  room: string;
  number: string;
  status: string;
  current_admission: {
    admission_id: string;
    patient_id: string;
    patient_name: string;
    mrn: string;
    admitted_at: string;
    doctor_id: string | null;
  } | null;
}

interface WardSummary {
  ward: string;
  total: string;
  available: string;
  occupied: string;
  maintenance: string;
  reserved: string;
}

const STATUS_CONFIG: Record<string, { color: string; icon: React.ReactNode; badge: 'success' | 'processing' | 'error' | 'warning' | 'default' }> = {
  AVAILABLE:   { color: '#52c41a', icon: <CheckCircleOutlined />, badge: 'success' },
  OCCUPIED:    { color: '#1890ff', icon: <HomeOutlined />,        badge: 'processing' },
  MAINTENANCE: { color: '#faad14', icon: <ToolOutlined />,        badge: 'warning' },
  RESERVED:    { color: '#722ed1', icon: <LockOutlined />,        badge: 'default' },
};

export default function BedsPage() {
  const [beds, setBeds] = useState<Bed[]>([]);
  const [summary, setSummary] = useState<WardSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [wardFilter, setWardFilter] = useState<string | undefined>();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (wardFilter) params.ward = wardFilter;
      const [bedsRes, summaryRes] = await Promise.all([
        api.get('/beds', { params }),
        api.get('/beds/summary'),
      ]);
      setBeds(bedsRes.data.data);
      setSummary(summaryRes.data.data);
    } catch {
      message.error('Failed to load beds');
    } finally {
      setLoading(false);
    }
  }, [wardFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const wards = [...new Set(beds.map((b) => b.ward))];

  const handleStatusToggle = (bed: Bed) => {
    const nextStatus = bed.status === 'AVAILABLE' ? 'MAINTENANCE' :
                       bed.status === 'MAINTENANCE' ? 'AVAILABLE' : null;
    if (!nextStatus) {
      message.warning('Cannot change status of occupied/reserved beds from here');
      return;
    }
    Modal.confirm({
      title: `Change bed ${bed.number} to ${nextStatus}?`,
      onOk: async () => {
        try {
          await api.patch(`/beds/${bed.id}/status`, { status: nextStatus });
          message.success(`Bed ${bed.number} → ${nextStatus}`);
          fetchData();
        } catch {
          message.error('Failed to update bed status');
        }
      },
    });
  };

  const grouped = (wardFilter ? [wardFilter] : wards).map((ward) => ({
    ward,
    beds: beds.filter((b) => b.ward === ward),
  }));

  const totalStats = summary.reduce(
    (acc, s) => ({
      total: acc.total + parseInt(s.total),
      available: acc.available + parseInt(s.available),
      occupied: acc.occupied + parseInt(s.occupied),
      maintenance: acc.maintenance + parseInt(s.maintenance),
    }),
    { total: 0, available: 0, occupied: 0, maintenance: 0 }
  );

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Col><Title level={2} style={{ margin: 0 }}>Bed Management</Title></Col>
        <Col>
          <Space>
            <Select placeholder="All Wards" allowClear style={{ width: 180 }} value={wardFilter} onChange={setWardFilter}
              options={wards.map((w) => ({ value: w, label: w }))}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchData} loading={loading} />
          </Space>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card><Statistic title="Total" value={totalStats.total} valueStyle={{ fontSize: 28 }} /></Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card><Statistic title="Available" value={totalStats.available} valueStyle={{ color: '#52c41a', fontSize: 28 }} /></Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card><Statistic title="Occupied" value={totalStats.occupied} valueStyle={{ color: '#1890ff', fontSize: 28 }} /></Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card><Statistic title="Maintenance" value={totalStats.maintenance} valueStyle={{ color: '#faad14', fontSize: 28 }} /></Card>
        </Col>
      </Row>

      {grouped.map(({ ward, beds: wardBeds }) => (
        <Card key={ward} title={<Text strong style={{ fontSize: 16 }}>{ward}</Text>}
          size="small" style={{ marginBottom: 16 }}
          extra={
            <Space>
              <Tag color="green">{wardBeds.filter((b) => b.status === 'AVAILABLE').length} free</Tag>
              <Tag color="blue">{wardBeds.filter((b) => b.status === 'OCCUPIED').length} occupied</Tag>
            </Space>
          }
        >
          <Row gutter={[12, 12]}>
            {wardBeds.map((bed) => {
              const cfg = STATUS_CONFIG[bed.status] || STATUS_CONFIG.AVAILABLE;
              return (
                <Col xs={12} sm={8} md={6} lg={4} key={bed.id}>
                  <Tooltip title={
                    bed.current_admission
                      ? `${bed.current_admission.patient_name} (${bed.current_admission.mrn})`
                      : bed.status
                  }>
                    <Card
                      size="small"
                      hoverable
                      onClick={() => handleStatusToggle(bed)}
                      style={{
                        borderColor: cfg.color,
                        borderWidth: 2,
                        textAlign: 'center',
                        cursor: bed.status === 'OCCUPIED' || bed.status === 'RESERVED' ? 'default' : 'pointer',
                      }}
                    >
                      <Badge status={cfg.badge} />
                      <div style={{ fontWeight: 600, fontSize: 14, marginTop: 4 }}>{bed.number}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>Room {bed.room}</div>
                      {bed.current_admission && (
                        <div style={{ fontSize: 11, color: cfg.color, marginTop: 4, fontWeight: 500 }}>
                          {bed.current_admission.patient_name}
                        </div>
                      )}
                      <Tag color={cfg.color} style={{ marginTop: 4, fontSize: 10 }}>{bed.status}</Tag>
                    </Card>
                  </Tooltip>
                </Col>
              );
            })}
          </Row>
        </Card>
      ))}
    </div>
  );
}
