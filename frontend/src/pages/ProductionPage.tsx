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
  Tag,
  message,
} from 'antd';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Plus, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const ProductionPage: React.FC<{ onAskAi: (prompt: string) => void }> = ({
  onAskAi,
}) => {
  const { hasPermission } = useAuth();
  const [data, setData] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [intelRes, ordersRes] = await Promise.all([
        api.get('/production/intelligence'),
        api.get('/production/orders', { params: { status: 'PENDING' } }),
      ]);
      setData(intelRes.data);
      setOrders(ordersRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleLogOutput = async (values: any) => {
    setSubmitting(true);
    try {
      await api.post('/production/logs', values);
      message.success('Daily shift output logged & line efficiency updated');
      setModalOpen(false);
      form.resetFields();
      load();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Failed to log shift output');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-80">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="fm-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Production Intelligence</h2>
          <p className="text-xs text-slate-500">
            Planned vs actual garment output, shift efficiency variance, downtime & defect tracking.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            icon={<Sparkles className="w-4 h-4 text-emerald-600" />}
            onClick={() => onAskAi('Why is production efficiency decreasing?')}
          >
            Diagnose Efficiency Drop
          </Button>
          {hasPermission('production:write') && (
            <Button
              type="primary"
              className="bg-emerald-600"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setModalOpen(true)}
            >
              Log Shift Output
            </Button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Today Plan Attainment</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.todaySummary.attainmentPct}%
          </div>
          <div className="text-xs text-slate-500">
            {data.todaySummary.actualOutput} / {data.todaySummary.plannedOutput} units
          </div>
        </div>
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Today Avg Efficiency</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {data.todaySummary.actualEfficiencyPct}%
          </div>
          <div className="text-xs text-slate-500">
            Target: {data.todaySummary.targetEfficiencyPct}%
          </div>
        </div>
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Cumulative Units Produced</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.totals.totalCompletedUnits.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500">
            of {data.totals.totalPlannedUnits.toLocaleString()} planned
          </div>
        </div>
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Overall Defect Rate</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {data.totals.defectRatePct}%
          </div>
          <div className="text-xs text-slate-500">
            {data.totals.totalDefects} total defective units
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card title="Efficiency Trend (%) — Target vs Actual" className="fm-card">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[50, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="targetEfficiencyPct" name="Target %" stroke="#94a3b8" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="actualEfficiencyPct" name="Actual %" stroke="#16a34a" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Line Performance — Actual vs Target Efficiency" className="fm-card">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.linePerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="targetEfficiencyPct" name="Target %" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="currentEfficiencyPct" name="Current %" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Line Table */}
      <Card title="Production Line & Department Matrix" className="fm-card">
        <Table
          rowKey="id"
          pagination={false}
          scroll={{ x: 800 }}
          dataSource={data.linePerformance}
          columns={[
            { title: 'Code', dataIndex: 'code', render: (v) => <strong>{v}</strong> },
            { title: 'Line / Bay Name', dataIndex: 'name' },
            { title: 'Dept', dataIndex: 'department', render: (v) => <Tag>{v}</Tag> },
            { title: 'Supervisor', dataIndex: 'supervisorName' },
            { title: 'Operators', dataIndex: 'operatorCount' },
            {
              title: 'Current vs Target Eff.',
              render: (_, r: any) => (
                <span className={r.variancePct < -10 ? 'text-rose-600 font-semibold' : 'text-emerald-700 font-semibold'}>
                  {r.currentEfficiencyPct}% / {r.targetEfficiencyPct}% ({r.variancePct > 0 ? '+' : ''}
                  {r.variancePct}%)
                </span>
              ),
            },
            { title: '7d Downtime', dataIndex: 'totalDowntime', render: (v) => `${v} min` },
            {
              title: 'Status',
              dataIndex: 'status',
              render: (v) => (
                <Tag color={v === 'BOTTLENECK' ? 'red' : 'green'}>{v}</Tag>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="Log Daily Shift Production Output"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleLogOutput}
          initialValues={{
            logDate: new Date().toISOString().slice(0, 10),
            shift: 'SHIFT_A',
            downtimeMinutes: 0,
            defectCount: 0,
          }}
        >
          <Form.Item label="Production Order" name="orderId" rules={[{ required: true }]}>
            <Select
              options={orders.map((o) => ({
                value: o.id,
                label: `${o.orderNumber} — ${o.buyer} (${o.styleCode})`,
              }))}
            />
          </Form.Item>
          <Form.Item label="Production Line" name="lineId" rules={[{ required: true }]}>
            <Select
              options={data.linePerformance.map((l: any) => ({
                value: l.id,
                label: `${l.code} — ${l.name}`,
              }))}
            />
          </Form.Item>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Date" name="logDate" rules={[{ required: true }]}>
              <Input type="date" />
            </Form.Item>
            <Form.Item label="Shift" name="shift" rules={[{ required: true }]}>
              <Select options={[{ value: 'SHIFT_A' }, { value: 'SHIFT_B' }]} />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Planned Output (pcs)" name="plannedOutput" rules={[{ required: true }]}>
              <InputNumber className="w-full" min={1} />
            </Form.Item>
            <Form.Item label="Actual Output (pcs)" name="actualOutput" rules={[{ required: true }]}>
              <InputNumber className="w-full" min={0} />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Form.Item label="Downtime (min)" name="downtimeMinutes">
              <InputNumber className="w-full" min={0} />
            </Form.Item>
            <Form.Item label="Defect Count" name="defectCount">
              <InputNumber className="w-full" min={0} />
            </Form.Item>
          </div>
          <Form.Item label="Bottleneck Station (if any)" name="bottleneckStation">
            <Input placeholder="e.g., Bartack Station #4" />
          </Form.Item>
          <Form.Item label="Notes" name="notes">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting} block className="bg-emerald-600">
            Save Production Log
          </Button>
        </Form>
      </Modal>
    </div>
  );
};
