import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Spin,
  Table,
  Tabs,
  Tag,
  message,
} from 'antd';
import { Plus, SlidersHorizontal, Boxes } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const InventoryPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [materials, setMaterials] = useState<any[]>([]);
  const [slowMoving, setSlowMoving] = useState<any>({ count: 0, totalTiedCapitalUsd: 0, items: [] });
  const [consumption, setConsumption] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<any>(null);
  const [form] = Form.useForm();
  const [adjForm] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [mRes, sRes, cRes] = await Promise.all([
        api.get('/inventory/materials', { params: { category, search } }),
        api.get('/inventory/slow-moving'),
        api.get('/inventory/consumption'),
      ]);
      setMaterials(mRes.data);
      setSlowMoving(sRes.data);
      setConsumption(cRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [category]);

  const handleCreate = async (values: any) => {
    try {
      await api.post('/inventory/materials', values);
      message.success('Raw material added');
      setCreateOpen(false);
      form.resetFields();
      load();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to add material');
    }
  };

  const handleAdjust = async (values: { delta: number; reason?: string }) => {
    if (!adjustTarget) return;
    try {
      await api.patch(`/inventory/materials/${adjustTarget.id}/adjust`, values);
      message.success(`Stock adjusted for ${adjustTarget.sku}`);
      setAdjustTarget(null);
      adjForm.resetFields();
      load();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Adjustment failed');
    }
  };

  const totalValue = Math.round(materials.reduce((s, m) => s + m.stockValueUsd, 0));

  return (
    <div className="space-y-5">
      <div className="fm-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Inventory Intelligence</h2>
          <p className="text-xs text-slate-500">
            Real-time fabric, trim, button & zipper balances, slow-moving stock, and consumption variance.
          </p>
        </div>
        {hasPermission('inventory:write') && (
          <Button
            type="primary"
            className="bg-emerald-600"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Add Raw Material
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Active SKUs</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{materials.length}</div>
        </div>
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Total Inventory Valuation</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            ${totalValue.toLocaleString()}
          </div>
        </div>
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Critical / Low Stock SKUs</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">
            {materials.filter((m) => m.stockHealth === 'CRITICAL' || m.stockHealth === 'LOW').length}
          </div>
        </div>
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Slow-Moving Tied Capital</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            ${slowMoving.totalTiedCapitalUsd.toLocaleString()}
          </div>
        </div>
      </div>

      <Card className="fm-card">
        <Tabs
          items={[
            {
              key: 'all',
              label: (
                <span className="flex items-center gap-1.5">
                  <Boxes className="w-4 h-4" /> Real-Time Stock ({materials.length})
                </span>
              ),
              children: (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-3">
                    <Input.Search
                      placeholder="Search SKU, material, or supplier..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      onSearch={load}
                      className="max-w-xs"
                      allowClear
                    />
                    <Select
                      value={category}
                      onChange={setCategory}
                      style={{ width: 180 }}
                      options={[
                        { value: 'ALL', label: 'All Categories' },
                        { value: 'FABRIC', label: 'Fabric' },
                        { value: 'ZIPPER', label: 'Zipper' },
                        { value: 'BUTTON', label: 'Button' },
                        { value: 'THREAD', label: 'Thread' },
                        { value: 'TRIM', label: 'Trim' },
                        { value: 'LABEL', label: 'Label' },
                      ]}
                    />
                  </div>
                  {loading ? (
                    <Spin />
                  ) : (
                    <Table
                      rowKey="id"
                      scroll={{ x: 960 }}
                      dataSource={materials}
                      columns={[
                        { title: 'SKU', dataIndex: 'sku', render: (v) => <strong>{v}</strong> },
                        { title: 'Material Name', dataIndex: 'name' },
                        { title: 'Category', dataIndex: 'category', render: (v) => <Tag>{v}</Tag> },
                        {
                          title: 'On Hand / Reserved',
                          render: (_, r: any) =>
                            `${r.currentStock.toLocaleString()} / ${r.reservedStock.toLocaleString()} ${r.unit}`,
                        },
                        {
                          title: 'Available',
                          render: (_, r: any) => (
                            <span className="font-semibold">
                              {r.availableStock.toLocaleString()} {r.unit}
                            </span>
                          ),
                        },
                        {
                          title: 'Cover Days',
                          dataIndex: 'daysOfCover',
                          render: (v) => (v > 365 ? '365+ d' : `${v} d`),
                        },
                        { title: 'Supplier', dataIndex: 'supplierName' },
                        {
                          title: 'Health',
                          dataIndex: 'stockHealth',
                          render: (v) => (
                            <Tag
                              color={
                                v === 'CRITICAL'
                                  ? 'red'
                                  : v === 'LOW'
                                    ? 'orange'
                                    : v === 'EXCESS'
                                      ? 'purple'
                                      : 'green'
                              }
                            >
                              {v}
                            </Tag>
                          ),
                        },
                        ...(hasPermission('inventory:write')
                          ? [
                              {
                                title: 'Action',
                                render: (_: any, r: any) => (
                                  <Button
                                    size="small"
                                    icon={<SlidersHorizontal className="w-3 h-3" />}
                                    onClick={() => setAdjustTarget(r)}
                                  >
                                    Adjust
                                  </Button>
                                ),
                              },
                            ]
                          : []),
                      ]}
                    />
                  )}
                </div>
              ),
            },
            {
              key: 'slow',
              label: `Excess & Slow-Moving (${slowMoving.count})`,
              children: (
                <Table
                  rowKey="id"
                  pagination={false}
                  scroll={{ x: 750 }}
                  dataSource={slowMoving.items}
                  columns={[
                    { title: 'SKU', dataIndex: 'sku', render: (v) => <strong>{v}</strong> },
                    { title: 'Material', dataIndex: 'name' },
                    {
                      title: 'Idle On-Hand',
                      render: (_, r: any) => `${r.currentStock.toLocaleString()} ${r.unit}`,
                    },
                    {
                      title: 'Days Idle',
                      dataIndex: 'daysSinceMovement',
                      render: (v) => <Tag color="volcano">{v} days</Tag>,
                    },
                    {
                      title: 'Monthly Burn',
                      render: (_, r: any) => `${r.monthlyAvgConsumption} ${r.unit}/mo`,
                    },
                    {
                      title: 'Tied Capital',
                      dataIndex: 'stockValueUsd',
                      render: (v) => <strong>${v.toLocaleString()}</strong>,
                    },
                  ]}
                />
              ),
            },
            {
              key: 'consumption',
              label: `Consumption Variance (${consumption.length})`,
              children: (
                <Table
                  rowKey="id"
                  pagination={false}
                  scroll={{ x: 750 }}
                  dataSource={consumption}
                  columns={[
                    { title: 'Date', dataIndex: 'recordedDate' },
                    { title: 'Order #', dataIndex: 'orderNumber', render: (v) => <strong>{v}</strong> },
                    { title: 'SKU', dataIndex: 'sku' },
                    { title: 'Material', dataIndex: 'materialName' },
                    { title: 'Planned', render: (_, r: any) => `${r.plannedQty} ${r.unit}` },
                    { title: 'Actual', render: (_, r: any) => `${r.actualQty} ${r.unit}` },
                    {
                      title: 'Wastage Variance',
                      dataIndex: 'variancePct',
                      render: (v) => (
                        <Tag color={v > 5 ? 'red' : v > 0 ? 'orange' : 'green'}>
                          {v > 0 ? `+${v}%` : `${v}%`}
                        </Tag>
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
        title="Add New Raw Material"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="SKU" name="sku" rules={[{ required: true }]}>
              <Input placeholder="FAB-COTTON-200" />
            </Form.Item>
            <Form.Item label="Category" name="category" rules={[{ required: true }]}>
              <Select
                options={[
                  'FABRIC',
                  'YARN',
                  'TRIM',
                  'BUTTON',
                  'ZIPPER',
                  'THREAD',
                  'LABEL',
                  'PACKAGING',
                ].map((c) => ({ value: c }))}
              />
            </Form.Item>
          </div>
          <Form.Item label="Material Name" name="name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <div className="grid grid-cols-3 gap-3">
            <Form.Item label="Unit" name="unit" rules={[{ required: true }]}>
              <Input placeholder="meters / pcs / kg" />
            </Form.Item>
            <Form.Item label="Initial Stock" name="currentStock" rules={[{ required: true }]}>
              <InputNumber className="w-full" min={0} />
            </Form.Item>
            <Form.Item label="Unit Cost ($)" name="unitCost" rules={[{ required: true }]}>
              <InputNumber className="w-full" min={0} step={0.1} />
            </Form.Item>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Form.Item label="Reorder Level" name="reorderLevel" rules={[{ required: true }]}>
              <InputNumber className="w-full" min={0} />
            </Form.Item>
            <Form.Item label="Safety Stock" name="safetyStock" rules={[{ required: true }]}>
              <InputNumber className="w-full" min={0} />
            </Form.Item>
            <Form.Item label="Lead Time (days)" name="leadTimeDays" rules={[{ required: true }]}>
              <InputNumber className="w-full" min={1} />
            </Form.Item>
          </div>
          <Form.Item label="Supplier Name" name="supplierName" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Button type="primary" htmlType="submit" block className="bg-emerald-600">
            Save Material
          </Button>
        </Form>
      </Modal>

      <Modal
        title={`Adjust Stock — ${adjustTarget?.sku || ''}`}
        open={Boolean(adjustTarget)}
        onCancel={() => setAdjustTarget(null)}
        footer={null}
      >
        <Form form={adjForm} layout="vertical" onFinish={handleAdjust}>
          <Form.Item
            label="Quantity Delta (+ to receive, - to issue)"
            name="delta"
            rules={[{ required: true }]}
          >
            <InputNumber className="w-full" />
          </Form.Item>
          <Form.Item label="Adjustment Reason" name="reason">
            <Input placeholder="e.g., GRN receipt / floor issue" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block className="bg-emerald-600">
            Apply Stock Adjustment
          </Button>
        </Form>
      </Modal>
    </div>
  );
};
