import React, { useEffect, useState } from 'react';
import { Alert as AntAlert, Button, Card, Spin, Table, Tag } from 'antd';
import { Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../services/api';

export const PredictionsPage: React.FC<{ onAskAi: (prompt: string) => void }> = ({ onAskAi }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/intelligence/predictions')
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
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Predictive Insights</h2>
            <Tag color="purple">FORECAST / PREDICTION</Tag>
          </div>
          <p className="text-xs text-slate-500">
            Delivery delay projections and raw material stockout forecasts clearly separated from
            actual ERP records.
          </p>
        </div>
        <Button
          type="primary"
          className="bg-emerald-600"
          icon={<Sparkles className="w-4 h-4" />}
          onClick={() => onAskAi('Which orders are at risk of missing delivery dates?')}
        >
          Explain Risks with AI
        </Button>
      </div>

      <AntAlert type="info" showIcon message={data.disclaimer} className="rounded-xl" />

      <Card
        title={
          <span className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-purple-600" />
            Order Delivery Risk Projections ({data.allOrderPredictions.length} Pending Orders)
          </span>
        }
        className="fm-card"
      >
        <Table
          rowKey="orderId"
          scroll={{ x: 980 }}
          dataSource={data.allOrderPredictions}
          columns={[
            { title: 'Order #', dataIndex: 'orderNumber', render: (v) => <strong>{v}</strong> },
            { title: 'Buyer', dataIndex: 'buyer' },
            { title: 'Due Date', dataIndex: 'dueDate' },
            { title: 'Remaining Qty', dataIndex: 'remainingQty', render: (v) => `${v} pcs` },
            { title: '3d Run Rate', dataIndex: 'avgDailyOutput', render: (v) => `${v} pcs/day` },
            {
              title: 'Projected Delay',
              dataIndex: 'projectedDelayDays',
              render: (v) =>
                v > 0 ? (
                  <Tag color="red">+{v} days late (PREDICTION)</Tag>
                ) : (
                  <Tag color="green">On Time</Tag>
                ),
            },
            {
              title: 'Risk Score',
              render: (_, r: any) => (
                <Tag
                  color={
                    r.riskLevel === 'CRITICAL'
                      ? 'red'
                      : r.riskLevel === 'HIGH'
                        ? 'orange'
                        : r.riskLevel === 'MEDIUM'
                          ? 'gold'
                          : 'green'
                  }
                >
                  {r.riskScore}/100 ({r.riskLevel})
                </Tag>
              ),
            },
            { title: 'Analytical Reasoning', dataIndex: 'reasoning', width: 320 },
          ]}
        />
      </Card>

      <Card title="Raw Material Stockout Horizon Forecast (PREDICTION)" className="fm-card">
        <Table
          rowKey="sku"
          pagination={false}
          scroll={{ x: 800 }}
          dataSource={data.stockoutPredictions}
          columns={[
            { title: 'SKU', dataIndex: 'sku', render: (v) => <strong>{v}</strong> },
            { title: 'Material', dataIndex: 'name' },
            { title: 'Available', render: (_, r: any) => `${r.availableStock} ${r.unit}` },
            { title: 'Daily Burn', render: (_, r: any) => `${r.dailyBurnRate} ${r.unit}/day` },
            {
              title: 'Est. Stockout In',
              dataIndex: 'estimatedDaysUntilStockout',
              render: (v) => <strong>{v} days</strong>,
            },
            { title: 'Supplier Lead Time', dataIndex: 'leadTimeDays', render: (v) => `${v} days` },
            {
              title: 'Lead-Time Window Risk',
              dataIndex: 'stockoutBeforeReplenishment',
              render: (v) =>
                v ? (
                  <Tag color="red">STOCKOUT BEFORE DELIVERY</Tag>
                ) : (
                  <Tag color="green">Covered</Tag>
                ),
            },
          ]}
        />
      </Card>
    </div>
  );
};
