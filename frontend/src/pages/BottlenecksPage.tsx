import React, { useEffect, useState } from 'react';
import { Button, Card, Progress, Spin, Table, Tag } from 'antd';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Sparkles, AlertOctagon } from 'lucide-react';
import { api } from '../services/api';

export const BottlenecksPage: React.FC<{ onAskAi: (prompt: string) => void }> = ({ onAskAi }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/intelligence/bottlenecks')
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

  return (
    <div className="space-y-5">
      <div className="fm-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Floor Bottleneck Detection</h2>
          <p className="text-xs text-slate-500">
            Identifies constrained sewing, cutting, and finishing stations from WIP backlog,
            downtime minutes, and SMV efficiency gaps.
          </p>
        </div>
        <Button
          type="primary"
          className="bg-emerald-600"
          icon={<Sparkles className="w-4 h-4" />}
          onClick={() => onAskAi('Why is production efficiency decreasing?')}
        >
          AI Rebalancing Plan
        </Button>
      </div>

      {data.criticalBays.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.criticalBays.map((b: any) => (
            <div
              key={b.lineId}
              className="fm-card p-4 border-rose-200 bg-rose-50/40 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <AlertOctagon className="w-4 h-4 text-rose-600" />
                  {b.lineCode} — {b.lineName}
                </div>
                <Tag color="red">Score: {b.bottleneckScore}/100</Tag>
              </div>
              <div className="text-xs text-slate-700">
                <strong>Primary Bottleneck Station:</strong> {b.primaryStation}
              </div>
              <div className="text-xs text-slate-600">
                Efficiency: <strong>{b.currentEfficiencyPct}%</strong> vs {b.targetEfficiencyPct}%
                target • Avg Downtime: <strong>{b.avgDowntimeMin} min/shift</strong> • WIP Backlog:{' '}
                <strong>{b.wipDaysBacklog} days</strong>
              </div>
              <div className="text-xs bg-white rounded-lg p-2.5 border border-rose-200 text-slate-700">
                <strong className="text-emerald-700">AI Recommendation:</strong> {b.recommendation}
              </div>
            </div>
          ))}
        </div>
      )}

      <Card title="Bottleneck Severity Score by Bay (0–100)" className="fm-card">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.allLines}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="lineCode" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="bottleneckScore" name="Bottleneck Score" fill="#ef4444" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="All Manufacturing Bays Diagnostic" className="fm-card">
        <Table
          rowKey="lineId"
          pagination={false}
          scroll={{ x: 900 }}
          dataSource={data.allLines}
          columns={[
            { title: 'Bay', dataIndex: 'lineCode', render: (v) => <strong>{v}</strong> },
            { title: 'Department', dataIndex: 'department' },
            { title: 'Primary Constraint', dataIndex: 'primaryStation' },
            {
              title: 'Efficiency Gap',
              render: (_, r: any) => (
                <span className={r.efficiencyGap > 8 ? 'text-rose-600 font-semibold' : 'text-emerald-700'}>
                  {r.currentEfficiencyPct}% / {r.targetEfficiencyPct}%
                </span>
              ),
            },
            { title: 'WIP Backlog', render: (_, r: any) => `${r.remainingWip} pcs (${r.wipDaysBacklog}d)` },
            {
              title: 'Score',
              width: 140,
              render: (_, r: any) => (
                <Progress
                  percent={r.bottleneckScore}
                  size="small"
                  strokeColor={r.severity === 'CRITICAL' ? '#ef4444' : r.severity === 'MODERATE' ? '#f59e0b' : '#16a34a'}
                />
              ),
            },
            {
              title: 'Severity',
              dataIndex: 'severity',
              render: (v) => (
                <Tag color={v === 'CRITICAL' ? 'red' : v === 'MODERATE' ? 'orange' : 'green'}>
                  {v}
                </Tag>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
};
