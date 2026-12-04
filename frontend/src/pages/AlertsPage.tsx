import React, { useEffect, useState } from 'react';
import { Button, Card, Input, Modal, Spin, Tabs, Tag, message } from 'antd';
import { Check, X, BellRing, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const AlertsPage: React.FC<{ onCountChange?: (n: number) => void }> = ({
  onCountChange,
}) => {
  const { hasPermission } = useAuth();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [decisionTarget, setDecisionTarget] = useState<{
    item: any;
    decision: 'APPROVED' | 'REJECTED';
  } | null>(null);
  const [note, setNote] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [alRes, apRes] = await Promise.all([
        api.get('/intelligence/alerts'),
        api.get('/intelligence/approvals'),
      ]);
      setAlerts(alRes.data);
      setApprovals(apRes.data);
      const openCount =
        alRes.data.filter((a: any) => a.status === 'OPEN').length +
        apRes.data.filter((a: any) => a.status === 'PENDING').length;
      onCountChange?.(openCount);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateAlert = async (id: string, status: 'ACKNOWLEDGED' | 'RESOLVED') => {
    await api.patch(`/intelligence/alerts/${id}`, { status });
    message.success(`Alert marked ${status}`);
    load();
  };

  const submitDecision = async () => {
    if (!decisionTarget) return;
    try {
      await api.post(`/intelligence/approvals/${decisionTarget.item.id}/decide`, {
        decision: decisionTarget.decision,
        reviewNote: note,
      });
      message.success(`Action ${decisionTarget.decision}`);
      setDecisionTarget(null);
      setNote('');
      load();
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Approval update failed');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-80">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="fm-card p-4">
        <h2 className="text-lg font-bold text-slate-900">
          Alerts, Notifications & Human Approval Queue
        </h2>
        <p className="text-xs text-slate-500">
          Priority-ranked factory warnings with explainable AI reasoning, plus mandatory human
          sign-off for sensitive operational actions.
        </p>
      </div>

      <Card className="fm-card">
        <Tabs
          items={[
            {
              key: 'approvals',
              label: (
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Human Approval Queue ({approvals.filter((a) => a.status === 'PENDING').length}{' '}
                  Pending)
                </span>
              ),
              children: (
                <div className="space-y-3">
                  {approvals.map((ap) => (
                    <div
                      key={ap.id}
                      className="rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Tag
                            color={
                              ap.status === 'PENDING'
                                ? 'gold'
                                : ap.status === 'APPROVED'
                                  ? 'green'
                                  : 'red'
                            }
                          >
                            {ap.status}
                          </Tag>
                          <Tag>{ap.actionType}</Tag>
                          <span className="font-semibold text-slate-900 text-sm">{ap.title}</span>
                        </div>
                        <p className="text-xs text-slate-700">{ap.description}</p>
                        <p className="text-xs text-slate-500">
                          <strong>AI Reasoning:</strong> {ap.reasoning}
                        </p>
                        <div className="text-[11px] text-slate-400">
                          Requested by {ap.requestedBy}
                          {ap.reviewedBy ? ` • Reviewed by ${ap.reviewedBy}` : ''}
                        </div>
                      </div>

                      {ap.status === 'PENDING' && hasPermission('approvals:decide') && (
                        <div className="flex gap-2 shrink-0">
                          <Button
                            type="primary"
                            className="bg-emerald-600"
                            icon={<Check className="w-4 h-4" />}
                            onClick={() => setDecisionTarget({ item: ap, decision: 'APPROVED' })}
                          >
                            Approve
                          </Button>
                          <Button
                            danger
                            icon={<X className="w-4 h-4" />}
                            onClick={() => setDecisionTarget({ item: ap, decision: 'REJECTED' })}
                          >
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ),
            },
            {
              key: 'alerts',
              label: (
                <span className="flex items-center gap-1.5">
                  <BellRing className="w-4 h-4" />
                  Operational Alerts ({alerts.filter((a) => a.status === 'OPEN').length} Open)
                </span>
              ),
              children: (
                <div className="space-y-3">
                  {alerts.map((al) => (
                    <div
                      key={al.id}
                      className="rounded-xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Tag
                            color={
                              al.severity === 'CRITICAL'
                                ? 'red'
                                : al.severity === 'HIGH'
                                  ? 'orange'
                                  : 'gold'
                            }
                          >
                            {al.severity}
                          </Tag>
                          <Tag color={al.isPrediction ? 'purple' : 'blue'}>
                            {al.isPrediction ? 'PREDICTION' : 'ACTUAL'}
                          </Tag>
                          <Tag>{al.status}</Tag>
                          <span className="font-semibold text-slate-900 text-sm">{al.title}</span>
                        </div>
                        <p className="text-xs text-slate-700">{al.description}</p>
                        <p className="text-xs text-slate-500">
                          <strong>Reasoning:</strong> {al.reasoning}
                        </p>
                        <p className="text-xs text-emerald-800 bg-emerald-50 p-2 rounded-lg border border-emerald-100">
                          <strong>Recommendation:</strong> {al.recommendation}
                        </p>
                      </div>

                      {al.status !== 'RESOLVED' && hasPermission('alerts:manage') && (
                        <div className="flex gap-2 shrink-0">
                          {al.status === 'OPEN' && (
                            <Button
                              size="small"
                              onClick={() => updateAlert(al.id, 'ACKNOWLEDGED')}
                            >
                              Acknowledge
                            </Button>
                          )}
                          <Button
                            size="small"
                            type="primary"
                            className="bg-emerald-600"
                            onClick={() => updateAlert(al.id, 'RESOLVED')}
                          >
                            Resolve
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={`${decisionTarget?.decision === 'APPROVED' ? 'Approve' : 'Reject'} Action`}
        open={Boolean(decisionTarget)}
        onCancel={() => setDecisionTarget(null)}
        onOk={submitDecision}
        okText={`Confirm ${decisionTarget?.decision}`}
      >
        <p className="text-xs text-slate-600 mb-3">{decisionTarget?.item?.title}</p>
        <Input.TextArea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional audit note for this decision..."
        />
      </Modal>
    </div>
  );
};
