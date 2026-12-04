import React, { useEffect, useState } from 'react';
import { Button, Card, Progress, Spin, Tag } from 'antd';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  Sparkles,
  PackageCheck,
  Clock,
  AlertTriangle,
  Activity,
  Boxes,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../services/api';
import { ModuleKey } from '../types';

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: '#16a34a',
  SEWING: '#22c55e',
  CUTTING: '#0ea5e9',
  FINISHING: '#f59e0b',
  PLANNED: '#94a3b8',
  DELAYED: '#ef4444',
  ON_HOLD: '#f97316',
};

interface DashboardPageProps {
  onNavigate: (module: ModuleKey, prompt?: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/intelligence/dashboard')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center h-80">
        <Spin size="large" />
      </div>
    );
  }

  const { kpis } = data;

  const kpiCards = [
    {
      label: 'Total Production Orders',
      value: kpis.totalOrders,
      sub: `${kpis.inProgressOrders} in progress`,
      icon: <PackageCheck className="w-5 h-5 text-emerald-600" />,
      accent: 'bg-emerald-50 border-emerald-200',
      onClick: () => onNavigate('orders'),
    },
    {
      label: 'Orders In Progress',
      value: kpis.inProgressOrders,
      sub: `${kpis.completedOrders} completed`,
      icon: <Clock className="w-5 h-5 text-sky-600" />,
      accent: 'bg-sky-50 border-sky-200',
      onClick: () => onNavigate('orders'),
    },
    {
      label: 'Completed Production',
      value: kpis.completedOrders,
      sub: 'Shipped / packed',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
      accent: 'bg-emerald-50 border-emerald-200',
      onClick: () => onNavigate('orders'),
    },
    {
      label: 'Delayed Orders',
      value: kpis.delayedOrders,
      sub: 'Requires line intervention',
      icon: <AlertTriangle className="w-5 h-5 text-rose-600" />,
      accent: 'bg-rose-50 border-rose-200',
      onClick: () => onNavigate('orders'),
    },
    {
      label: 'Inventory Availability',
      value: `${kpis.inventoryAvailabilityPct}%`,
      sub: `${kpis.materialShortageAlerts} shortage alerts`,
      icon: <Boxes className="w-5 h-5 text-amber-600" />,
      accent: 'bg-amber-50 border-amber-200',
      onClick: () => onNavigate('shortages'),
    },
    {
      label: 'Production Efficiency',
      value: `${kpis.overallEfficiencyPct}%`,
      sub: `Today: ${data.todayProduction.actualOutput}/${data.todayProduction.plannedOutput} pcs`,
      icon: <Activity className="w-5 h-5 text-emerald-600" />,
      accent: 'bg-emerald-50 border-emerald-200',
      onClick: () => onNavigate('production'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="fm-card p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-white to-emerald-50/70">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">
              Manufacturing Operations Command Center
            </h1>
            {data.isDemoData && <Tag color="green">Demo Apparel ERP Dataset</Tag>}
          </div>
          <p className="text-sm text-slate-600 mt-1">
            {data.tenantName} — Live ERP metrics paired with Google Gemini operational intelligence.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Sparkles className="w-4 h-4" />}
            type="primary"
            className="bg-emerald-600 hover:bg-emerald-700"
            onClick={() => onNavigate('chat', "What is today's production status?")}
          >
            Ask AI Copilot
          </Button>
          <Button onClick={() => onNavigate('reports')}>Generate AI Report</Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpiCards.map((c) => (
          <button
            key={c.label}
            onClick={c.onClick}
            className="fm-card p-4 text-left hover:border-emerald-300 transition flex items-start justify-between gap-3"
          >
            <div>
              <div className="text-xs font-medium text-slate-500">{c.label}</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{c.value}</div>
              <div className="text-xs text-slate-500 mt-1">{c.sub}</div>
            </div>
            <div className={`p-2.5 rounded-xl border ${c.accent}`}>{c.icon}</div>
          </button>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card
          title="Planned vs Actual Garment Output (7-Day Actuals)"
          className="lg:col-span-7 fm-card"
          extra={
            <Button type="link" size="small" onClick={() => onNavigate('production')}>
              Full Production View
            </Button>
          }
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="plannedOutput" name="Planned Units" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actualOutput" name="Actual Units" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Production Order Status Breakdown"
          className="lg:col-span-5 fm-card"
          extra={
            <Button type="link" size="small" onClick={() => onNavigate('orders')}>
              Track Orders
            </Button>
          }
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.orderStatusBreakdown}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {data.orderStatusBreakdown.map((entry: any) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] || '#64748b'}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* AI Insights + Line Efficiency */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card
          title={
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              AI-Generated Operational Insights
            </span>
          }
          className="lg:col-span-7 fm-card"
        >
          <div className="space-y-3">
            {data.aiInsights.map((ins: any) => (
              <div
                key={ins.id}
                className="rounded-xl border border-slate-200 p-3.5 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag color={ins.type === 'PREDICTION' ? 'purple' : 'blue'}>
                      {ins.type}
                    </Tag>
                    <Tag color={ins.severity === 'CRITICAL' ? 'red' : 'orange'}>
                      {ins.severity}
                    </Tag>
                    <span className="text-sm font-semibold text-slate-900">{ins.title}</span>
                  </div>
                  <p className="text-xs text-slate-600">{ins.detail}</p>
                </div>
                <Button
                  size="small"
                  className="shrink-0"
                  onClick={() => onNavigate(ins.targetModule)}
                >
                  {ins.actionLabel} <ArrowRight className="w-3 h-3 inline ml-1" />
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Sewing & Finishing Bay Efficiency"
          className="lg:col-span-5 fm-card"
          extra={
            <Button type="link" size="small" onClick={() => onNavigate('bottlenecks')}>
              Bottlenecks
            </Button>
          }
        >
          <div className="space-y-3.5">
            {data.linePerformance.map((line: any) => (
              <div key={line.id}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-800">
                    {line.code} — {line.department}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {line.status === 'BOTTLENECK' && (
                      <Tag color="red" className="m-0 text-[10px]">
                        BOTTLENECK
                      </Tag>
                    )}
                    <span className="font-semibold text-slate-900">
                      {line.currentEfficiencyPct}%
                    </span>
                    <span className="text-slate-400">/ {line.targetEfficiencyPct}%</span>
                  </span>
                </div>
                <Progress
                  percent={Math.min(100, Math.round(line.currentEfficiencyPct))}
                  showInfo={false}
                  strokeColor={
                    line.status === 'BOTTLENECK'
                      ? '#ef4444'
                      : line.currentEfficiencyPct >= line.targetEfficiencyPct
                        ? '#16a34a'
                        : '#f59e0b'
                  }
                  size="small"
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Pending Human Approvals Banner */}
      {data.pendingApprovals?.length > 0 && (
        <div className="fm-card p-4 border-amber-200 bg-amber-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-slate-900">
                {data.pendingApprovals.length} AI-Recommended Action(s) Awaiting Human Approval
              </div>
              <div className="text-xs text-slate-600">
                Sensitive operational actions (PO replenishments, overtime shifts) never execute
                without manager review.
              </div>
            </div>
          </div>
          <Button type="primary" className="bg-emerald-600" onClick={() => onNavigate('alerts')}>
            Review Approval Queue
          </Button>
        </div>
      )}
    </div>
  );
};
