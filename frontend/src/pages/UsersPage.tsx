import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Switch,
  Table,
  Tabs,
  Tag,
  message,
} from 'antd';
import { Plus, Shield, History } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const UsersPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [matrix, setMatrix] = useState<Record<string, string[]>>({});
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [mRes, uRes, aRes] = await Promise.allSettled([
        api.get('/users/roles-matrix'),
        api.get('/users'),
        api.get('/audit-logs', { params: { limit: 80 } }),
      ]);
      if (mRes.status === 'fulfilled') setMatrix(mRes.value.data);
      if (uRes.status === 'fulfilled') setUsers(uRes.value.data);
      if (aRes.status === 'fulfilled') setAuditLogs(aRes.value.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (values: any) => {
    try {
      await api.post('/users', values);
      message.success('User created');
      setCreateOpen(false);
      form.resetFields();
      load();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to create user');
    }
  };

  const toggleActive = async (u: any, isActive: boolean) => {
    try {
      await api.patch(`/users/${u.id}`, { isActive });
      message.success(`${u.name} ${isActive ? 'activated' : 'disabled'}`);
      load();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="fm-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            User, Role & Security Governance
          </h2>
          <p className="text-xs text-slate-500">
            Tenant-isolated role-based access control (RBAC) and immutable ERP/AI audit logs.
          </p>
        </div>
        {hasPermission('users:manage') && (
          <Button
            type="primary"
            className="bg-emerald-600"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Add Team Member
          </Button>
        )}
      </div>

      <Card className="fm-card">
        <Tabs
          items={[
            {
              key: 'users',
              label: `Team Members (${users.length})`,
              children: (
                <Table
                  rowKey="id"
                  loading={loading}
                  scroll={{ x: 800 }}
                  dataSource={users}
                  columns={[
                    { title: 'Name', dataIndex: 'name', render: (v) => <strong>{v}</strong> },
                    { title: 'Email', dataIndex: 'email' },
                    { title: 'Department', dataIndex: 'department' },
                    {
                      title: 'Role',
                      dataIndex: 'role',
                      render: (v) => <Tag color="green">{v}</Tag>,
                    },
                    {
                      title: 'Active',
                      dataIndex: 'isActive',
                      render: (val, r: any) =>
                        hasPermission('users:manage') ? (
                          <Switch checked={val} onChange={(c) => toggleActive(r, c)} size="small" />
                        ) : (
                          <Tag color={val ? 'green' : 'default'}>{val ? 'Active' : 'Disabled'}</Tag>
                        ),
                    },
                  ]}
                />
              ),
            },
            {
              key: 'matrix',
              label: (
                <span className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4" /> Role Permissions Matrix
                </span>
              ),
              children: (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(matrix).map(([role, perms]) => (
                    <div key={role} className="rounded-xl border border-slate-200 p-4 space-y-2">
                      <div className="font-bold text-sm text-slate-900">{role}</div>
                      <div className="flex flex-wrap gap-1">
                        {perms.map((p) => (
                          <Tag key={p} color="green" className="text-[11px]">
                            {p}
                          </Tag>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ),
            },
            {
              key: 'audit',
              label: (
                <span className="flex items-center gap-1.5">
                  <History className="w-4 h-4" /> Security & AI Audit Logs ({auditLogs.length})
                </span>
              ),
              children: (
                <Table
                  rowKey="id"
                  scroll={{ x: 850 }}
                  dataSource={auditLogs}
                  columns={[
                    {
                      title: 'Timestamp',
                      dataIndex: 'createdAt',
                      render: (v) => new Date(v).toLocaleString(),
                    },
                    { title: 'Actor', dataIndex: 'userEmail' },
                    { title: 'Role', dataIndex: 'userRole', render: (v) => <Tag>{v}</Tag> },
                    { title: 'Action', dataIndex: 'action', render: (v) => <strong>{v}</strong> },
                    { title: 'Resource', dataIndex: 'resource' },
                    {
                      title: 'Metadata',
                      dataIndex: 'metadata',
                      render: (v) => (
                        <span className="text-[11px] text-slate-500">
                          {v ? JSON.stringify(v).slice(0, 100) : '—'}
                        </span>
                      ),
                    },
                  ]}
                />
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="Add Factory User"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item label="Full Name" name="name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Email" name="email" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Password (min 8 chars)" name="password" rules={[{ required: true, min: 8 }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item label="Role" name="role" rules={[{ required: true }]}>
            <Select
              options={[
                'OWNER',
                'PRODUCTION_MANAGER',
                'INVENTORY_MANAGER',
                'SUPERVISOR',
                'VIEWER',
              ].map((r) => ({ value: r }))}
            />
          </Form.Item>
          <Form.Item label="Department" name="department">
            <Input placeholder="e.g., Sewing Line 1 / Stores" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block className="bg-emerald-600">
            Create User
          </Button>
        </Form>
      </Modal>
    </div>
  );
};
