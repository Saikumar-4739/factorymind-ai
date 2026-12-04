import React, { useEffect, useState } from 'react';
import { Button, Card, Spin, Table, Tag, message } from 'antd';
import { Sparkles, ShoppingCart } from 'lucide-react';
import { api } from '../services/api';

export const ShortagesPage: React.FC<{ onAskAi: (prompt: string) => void }> = ({ onAskAi }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/inventory/shortages')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  const requestApproval = async (item: any) => {
    try {
      await api.post('/ai/chat', {
        message: `Create a replenishment approval request for SKU ${item.sku} with quantity ${item.recommendedReplenishmentQty} because net BOM deficit is ${item.netShortage} ${item.unit}.`,
      });
      message.success(`Replenishment request for ${item.sku} sent to Human Approval Queue!`);
    } catch {
      message.error('Could not create approval request');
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
          <h2 className="text-lg font-bold text-slate-900">
            Material Shortage Analysis (Live BOM Explosion)
          </h2>
          <p className="text-xs text-slate-500">
            Calculates exact fabric & trim requirements across {data.pendingOrdersCount} pending
            orders (including wastage %) against unreserved stock.
          </p>
        </div>
        <Button
          type="primary"
          className="bg-emerald-600"
          icon={<Sparkles className="w-4 h-4" />}
          onClick={() => onAskAi('How much raw material is required for pending orders?')}
        >
          Analyze with Gemini AI
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Pending Production Orders Analyzed</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{data.pendingOrdersCount}</div>
        </div>
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Materials in Net Deficit</div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{data.shortageCount}</div>
        </div>
        <div className="fm-card p-4">
          <div className="text-xs text-slate-500">Estimated Replenishment Cost</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            ${data.totalEstimatedReplenishmentUsd.toLocaleString()}
          </div>
        </div>
      </div>

      <Card title="Shortage & Reorder Priority Queue" className="fm-card">
        <Table
          rowKey="materialId"
          scroll={{ x: 960 }}
          dataSource={data.shortages}
          expandable={{
            expandedRowRender: (record: any) => (
              <div className="text-xs text-slate-600 space-y-1 py-1">
                <div className="font-semibold text-slate-800">Affected Production Orders:</div>
                {record.affectedOrders.length === 0 ? (
                  <div>No immediate pending order demand; below reorder threshold.</div>
                ) : (
                  record.affectedOrders.map((ao: any) => (
                    <div key={ao.orderNumber}>
                      • <strong>{ao.orderNumber}</strong> ({ao.buyer}, {ao.styleCode}) —{' '}
                      {ao.remainingUnits} pcs left → needs{' '}
                      <strong>
                        {ao.requiredQty} {record.unit}
                      </strong>{' '}
                      (Due {ao.dueDate})
                    </div>
                  ))
                )}
              </div>
            ),
          }}
          columns={[
            { title: 'SKU', dataIndex: 'sku', render: (v) => <strong>{v}</strong> },
            { title: 'Material', dataIndex: 'name' },
            {
              title: 'Available',
              render: (_, r: any) => `${r.availableStock.toLocaleString()} ${r.unit}`,
            },
            {
              title: 'BOM Needed',
              render: (_, r: any) => (
                <strong>
                  {r.grossRequiredForPendingOrders.toLocaleString()} {r.unit}
                </strong>
              ),
            },
            {
              title: 'Net Deficit',
              render: (_, r: any) => (
                <span className={r.netShortage > 0 ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                  {r.netShortage.toLocaleString()} {r.unit}
                </span>
              ),
            },
            {
              title: 'Rec. Replenish',
              render: (_, r: any) =>
                r.recommendedReplenishmentQty > 0
                  ? `${r.recommendedReplenishmentQty.toLocaleString()} ${r.unit} ($${r.estimatedReplenishmentCostUsd.toLocaleString()})`
                  : '—',
            },
            {
              title: 'Lead Time',
              dataIndex: 'leadTimeDays',
              render: (v, r: any) => `${v}d (${r.supplierName})`,
            },
            {
              title: 'Severity',
              dataIndex: 'severity',
              render: (v) => (
                <Tag color={v === 'CRITICAL' ? 'red' : v === 'HIGH' ? 'orange' : 'gold'}>
                  {v}
                </Tag>
              ),
            },
            {
              title: 'Action',
              render: (_, r: any) =>
                r.recommendedReplenishmentQty > 0 && (
                  <Button
                    size="small"
                    icon={<ShoppingCart className="w-3.5 h-3.5" />}
                    onClick={() => requestApproval(r)}
                  >
                    Queue PO Approval
                  </Button>
                ),
            },
          ]}
        />
      </Card>
    </div>
  );
};
