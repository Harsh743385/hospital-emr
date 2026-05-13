'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Card, Table, Button, Tag, Space, Typography, Modal, Form, Input, Select,
  Switch, message, Row, Col, Checkbox, Divider,
} from 'antd';
import { PlusOutlined, EditOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '@/lib/api';

const { Title, Text } = Typography;

interface User {
  id: string;
  username: string;
  role: string;
  entity_id: string | null;
  permissions_json: Record<string, string[]>;
  last_login: string | null;
  is_active: boolean;
  created_at: string;
}

const ROLES = ['ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'];

const PERMISSION_MODULES = [
  'patients', 'admissions', 'beds', 'forms', 'users',
  'audit', 'prescriptions', 'nursing', 'vitals', 'reports',
];
const PERMISSION_ACTIONS = ['create', 'read', 'update', 'delete'];

const ROLE_DEFAULTS: Record<string, Record<string, string[]>> = {
  ADMIN: Object.fromEntries(PERMISSION_MODULES.map((m) => [m, [...PERMISSION_ACTIONS]])),
  DOCTOR: {
    patients: ['create', 'read', 'update'], admissions: ['create', 'read', 'update'],
    beds: ['read'], forms: ['create', 'read', 'update'],
    prescriptions: ['create', 'read', 'update'], vitals: ['read'], reports: ['read'],
  },
  NURSE: {
    patients: ['read'], admissions: ['read'], beds: ['read'], forms: ['read'],
    nursing: ['create', 'read', 'update'], vitals: ['create', 'read', 'update'],
  },
  RECEPTIONIST: {
    patients: ['create', 'read'], admissions: ['create', 'read'], beds: ['read'],
  },
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [permissions, setPermissions] = useState<Record<string, string[]>>({});

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data.data);
    } catch {
      message.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const openCreate = () => {
    setEditingUser(null);
    form.resetFields();
    setPermissions({});
    setModalOpen(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    form.setFieldsValue({
      username: user.username,
      role: user.role,
      entity_id: user.entity_id,
      is_active: user.is_active,
    });
    setPermissions(user.permissions_json || {});
    setModalOpen(true);
  };

  const handleRoleChange = (role: string) => {
    setPermissions(ROLE_DEFAULTS[role] || {});
  };

  const togglePermission = (module: string, action: string) => {
    setPermissions((prev) => {
      const current = prev[module] || [];
      const has = current.includes(action);
      const updated = has ? current.filter((a) => a !== action) : [...current, action];
      if (updated.length === 0) {
        const copy = { ...prev };
        delete copy[module];
        return copy;
      }
      return { ...prev, [module]: updated };
    });
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      const payload = { ...values, permissions_json: permissions };

      if (editingUser) {
        if (!payload.password) delete payload.password;
        await api.put(`/users/${editingUser.id}`, payload);
        message.success('User updated');
      } else {
        await api.post('/users', payload);
        message.success('User created');
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      if (error.response?.data?.error) message.error(error.response.data.error);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: 'Username',
      dataIndex: 'username',
      key: 'username',
      render: (u: string) => <Text strong>{u}</Text>,
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (r: string) => {
        const colors: Record<string, string> = {
          ADMIN: 'red', DOCTOR: 'blue', NURSE: 'green', RECEPTIONIST: 'orange',
        };
        return <Tag color={colors[r] || 'default'}>{r}</Tag>;
      },
    },
    {
      title: 'Entity ID',
      dataIndex: 'entity_id',
      key: 'entity_id',
      render: (e: string | null) => e || '—',
    },
    {
      title: 'Status',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (a: boolean) => <Tag color={a ? 'success' : 'error'}>{a ? 'Active' : 'Inactive'}</Tag>,
    },
    {
      title: 'Last Login',
      dataIndex: 'last_login',
      key: 'last_login',
      render: (d: string | null) => d ? dayjs(d).format('DD MMM YYYY HH:mm') : 'Never',
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (d: string) => dayjs(d).format('DD MMM YYYY'),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 80,
      render: (_: unknown, record: User) => (
        <Button type="link" icon={<EditOutlined />} onClick={() => openEdit(record)}>Edit</Button>
      ),
    },
  ];

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Col><Title level={2} style={{ margin: 0 }}>User Management</Title></Col>
        <Col>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={fetchUsers} />
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Create User</Button>
          </Space>
        </Col>
      </Row>

      <Card>
        <Table dataSource={users} columns={columns} rowKey="id" loading={loading} pagination={false} />
      </Card>

      <Modal
        title={editingUser ? 'Edit User' : 'Create User'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={saving}
        width={720}
        okText={editingUser ? 'Update' : 'Create'}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="username"
                label="Username"
                rules={[{ required: true, message: 'Required' }]}
              >
                <Input disabled={!!editingUser} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="password"
                label={editingUser ? 'New Password (leave blank to keep)' : 'Password'}
                rules={editingUser ? [] : [{ required: true, message: 'Required' }]}
              >
                <Input.Password />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="role" label="Role" rules={[{ required: true, message: 'Required' }]}>
                <Select options={ROLES.map((r) => ({ value: r, label: r }))} onChange={handleRoleChange} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="entity_id" label="Entity ID">
                <Input placeholder="e.g. DOC-001" />
              </Form.Item>
            </Col>
          </Row>
          {editingUser && (
            <Form.Item name="is_active" label="Active" valuePropName="checked">
              <Switch />
            </Form.Item>
          )}

          <Divider>Permissions</Divider>
          <div style={{ maxHeight: 300, overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <th style={{ textAlign: 'left', padding: '6px 8px' }}>Module</th>
                  {PERMISSION_ACTIONS.map((a) => (
                    <th key={a} style={{ textAlign: 'center', padding: '6px 8px', textTransform: 'capitalize' }}>{a}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_MODULES.map((mod) => (
                  <tr key={mod} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '6px 8px', textTransform: 'capitalize', fontWeight: 500 }}>{mod}</td>
                    {PERMISSION_ACTIONS.map((action) => (
                      <td key={action} style={{ textAlign: 'center', padding: '6px 8px' }}>
                        <Checkbox
                          checked={(permissions[mod] || []).includes(action)}
                          onChange={() => togglePermission(mod, action)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
