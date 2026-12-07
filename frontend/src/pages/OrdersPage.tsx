import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Select,
  Table,
  Tag,
  message,
} from 'antd';
import { Plus, Eye } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_TAG: Record<string, string> = {
  COMPLETED: 'green',
  SEWING: 'cyan',
  CUTTING: 'blue',
  FINISHING: 'gold',
  QC: 'purple',
  PLANNED: 'default',
  DELAYED: 'red',
  ON_HOLD: 'volcano',
};

export const OrdersPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [styles, setStyles] = useState<any[]>([]);
  const [lines, setLines] = useState<any[]>([]);
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<any>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [oRes, sRes, lRes] = await Promise.all([
        api.get('/production/orders', { params: { status, search } }),
        api.get('/production/styles'),
        api.get('/production/lines'),
      ]);
      setOrders(oRes.data);
      setStyles(sRes.data);
      setLines(lRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status]);


  const openDetail = async (id: string) => {
    const { data } = await api.get(`/production/orders/${id}`);
    setDetail(data);
  };

  const handleCreate = async (values: any) => {
    try {
      await api.post('/production/orders', values);
      message.success('Production order created');
      setCreateOpen(false);
      form.resetFields();
      load();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Could not create order');
    }
  };

  const handleStatusChange = async (id: string, nextStatus: string) => {
    await api.patch(`/production/orders/${id}`, { status: nextStatus });
    message.success('Order status updated');
    load();
    if (detail?.id === id) openDetail(id);
  };

  return (
    <div className="space-y-5">
      <div className="fm-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Production Order Tracking</h2>
          <p className="text-xs text-slate-500">
            Track garment POs across Cutting, Sewing, Finishing & QC with live BOM allocation.
          </p>
        </div>
        {hasPermission('production:write') && (
          <Button
            type="primary"
            className="bg-emerald-600"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setCreateOpen(true)}
          >
            New Production Order
          </Button>
        )}
      </div>

      <Card className="fm-card">
        <div className="flex flex-wrap gap-3 mb-4">
          <Input.Search
            placeholder="Search order #, buyer, or style..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={load}
            className="max-w-xs"
            allowClear
          />
          <Select
            value={status}
            onChange={setStatus}
            style={{ width: 170 }}
            options={[
              'ALL',
              'PENDING',
              'DELAYED',
              'ON_HOLD',
              'SEWING',
              'CUTTING',
              'FINISHING',
              'PLANNED',
              'COMPLETED',
            ].map((s) => ({ value: s, label: s }))}
          />
        </div>

        <Table
          rowKey="id"
          loading={loading}
          scroll={{ x: 1000 }}
          dataSource={orders}
          columns={[
            { title: 'Order #', dataIndex: 'orderNumber', render: (v) => <strong>{v}</strong> },
            { title: 'Buyer', dataIndex: 'buyer' },
            { title: 'Unit', dataIndex: 'unitCode', width: 80, render: (v) => (v ? <Tag color="blue">{v}</Tag> : '-') },
            {
              title: 'Style',
              render: (_, r: any) => (
                <div>
                  <div className="font-medium text-xs">{r.styleCode}</div>
                  <div className="text-[11px] text-slate-500">{r.styleName}</div>
                </div>
              ),
            },
            { title: 'Line', dataIndex: 'lineCode', render: (v) => <Tag>{v}</Tag> },
            {
              title: 'Progress',
              width: 190,
              render: (_, r: any) => (
                <div>
                  <div className="text-xs text-slate-600 mb-0.5">
                    {r.completedQty.toLocaleString()} / {r.plannedQty.toLocaleString()} pcs
                  </div>
                  <Progress
                    percent={Math.round(r.completionPct)}
                    size="small"
                    strokeColor={r.status === 'DELAYED' ? '#ef4444' : '#16a34a'}
                  />
                </div>
              ),
            },
            { title: 'Due Date', dataIndex: 'dueDate' },
            {
              title: 'Priority',
              dataIndex: 'priority',
              render: (v) => (
                <Tag color={v === 'URGENT' ? 'red' : v === 'HIGH' ? 'orange' : 'default'}>{v}</Tag>
              ),
            },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (v) => <Tag color={STATUS_TAG[v] || 'default'}>{v}</Tag>,
            },
            {
              title: 'Inspect',
              render: (_, r: any) => (
                <Button size="small" icon={<Eye className="w-3.5 h-3.5" />} onClick={() => openDetail(r.id)}>
                  Details
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Drawer
        title={detail ? `${detail.orderNumber} — ${detail.buyer}` : 'Order Details'}
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        width={620}
      >
        {detail && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500">Style:</span>{' '}
                <strong>{detail.style?.styleCode} — {detail.style?.name}</strong>
              </div>
              <div>
                <span className="text-slate-500">Assigned Line:</span>{' '}
                <strong>{detail.line?.code || 'Unassigned'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Quantity:</span>{' '}
                <strong>{detail.completedQty} / {detail.plannedQty} pcs</strong>
              </div>
              <div>
                <span className="text-slate-500">Due Date:</span> <strong>{detail.dueDate}</strong>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500">Current Stage:</span>{' '}
                <strong>{detail.currentStage}</strong>
              </div>
              {detail.delayReason && (
                <div className="col-span-2 text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200">
                  <strong>Delay Reason:</strong> {detail.delayReason}
                </div>
              )}
            </div>

            {hasPermission('production:write') && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Update Status:</span>
                <Select
                  value={detail.status}
                  style={{ width: 180 }}
                  onChange={(val) => handleStatusChange(detail.id, val)}
                  options={[
                    'PLANNED',
                    'CUTTING',
                    'SEWING',
                    'FINISHING',
                    'QC',
                    'COMPLETED',
                    'DELAYED',
                    'ON_HOLD',
                  ].map((s) => ({ value: s }))}
                />
              </div>
            )}

            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2">
                BOM Material Requirements (Remaining Units)
              </h4>
              <Table
                rowKey="materialId"
                size="small"
                pagination={false}
                dataSource={detail.bomRequirements}
                columns={[
                  { title: 'SKU', dataIndex: 'sku' },
                  { title: 'Material', dataIndex: 'materialName' },
                  { title: 'Needed', render: (_, r: any) => `${r.remainingRequired} ${r.unit}` },
                  { title: 'Available', render: (_, r: any) => `${r.availableStock} ${r.unit}` },
                  {
                    title: 'Check',
                    render: (_, r: any) =>
                      r.hasShortage ? <Tag color="red">SHORTAGE</Tag> : <Tag color="green">OK</Tag>,
                  },
                ]}
              />
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        title="Create Production Order"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Order Number" name="orderNumber" rules={[{ required: true }]}>
              <Input placeholder="PO-2026-1055" />
            </Form.Item>
            <Form.Item label="Buyer" name="buyer" rules={[{ required: true }]}>
              <Input placeholder="Zara International" />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Garment Style" name="styleId" rules={[{ required: true }]}>
              <Select
                options={styles.map((s) => ({
                  value: s.id,
                  label: `${s.styleCode} — ${s.name}`,
                }))}
              />
            </Form.Item>
            <Form.Item label="Production Line" name="lineId">
              <Select
                options={lines.map((l) => ({
                  value: l.id,
                  label: `${l.code} — ${l.name}`,
                }))}
              />
            </Form.Item>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Form.Item label="Planned Qty" name="plannedQty" rules={[{ required: true }]}>
              <InputNumber className="w-full" min={1} />
            </Form.Item>
            <Form.Item label="Start Date" name="startDate" rules={[{ required: true }]}>
              <Input type="date" />
            </Form.Item>
            <Form.Item label="Due Date" name="dueDate" rules={[{ required: true }]}>
              <Input type="date" />
            </Form.Item>
          </div>
          <Form.Item label="Priority" name="priority" initialValue="MEDIUM">
            <Select options={['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => ({ value: p }))} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block className="bg-emerald-600">
            Create Order
          </Button>
        </Form>
      </Modal>
    </div>
  );
};
