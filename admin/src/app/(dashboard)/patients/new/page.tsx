'use client';

import React, { useState } from 'react';
import {
  Card, Form, Input, Select, DatePicker, Button, Typography, message, Row, Col, Divider,
} from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

const { Title } = Typography;

export default function NewPatientPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: Record<string, unknown>) => {
    setLoading(true);
    try {
      const payload = {
        mrn: values.mrn,
        name: values.name,
        dob: values.dob ? (values.dob as { format: (f: string) => string }).format('YYYY-MM-DD') : null,
        gender: values.gender || null,
        phone: values.phone || null,
        abha_id: values.abha_id || null,
        address_json: {
          line1: values.address_line1 || '',
          line2: values.address_line2 || '',
          city: values.city || '',
          state: values.state || '',
          pincode: values.pincode || '',
        },
      };
      await api.post('/patients', payload);
      message.success('Patient registered successfully');
      router.push('/patients');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      message.error(error.response?.data?.error || 'Failed to register patient');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/patients')} style={{ marginBottom: 16 }}>
        Back to Patients
      </Button>
      <Card style={{ maxWidth: 800 }}>
        <Title level={3}>Register New Patient</Title>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="mrn" label="MRN" rules={[{ required: true, message: 'MRN is required' }]}>
                <Input placeholder="e.g. MRN-0001" />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="name" label="Full Name" rules={[{ required: true, message: 'Name is required' }]}>
                <Input placeholder="Patient full name" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item name="gender" label="Gender">
                <Select placeholder="Select" allowClear
                  options={[
                    { value: 'MALE', label: 'Male' },
                    { value: 'FEMALE', label: 'Female' },
                    { value: 'OTHER', label: 'Other' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="dob" label="Date of Birth">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="phone" label="Phone">
                <Input placeholder="+91 XXXXX XXXXX" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="abha_id" label="ABHA ID">
            <Input placeholder="Optional" />
          </Form.Item>

          <Divider>Address</Divider>
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Form.Item name="address_line1" label="Address Line 1">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="address_line2" label="Address Line 2">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col xs={24} sm={8}>
              <Form.Item name="city" label="City"><Input /></Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="state" label="State"><Input /></Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="pincode" label="Pincode"><Input /></Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ marginTop: 16 }}>
            <Button type="primary" htmlType="submit" loading={loading} size="large">
              Register Patient
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
