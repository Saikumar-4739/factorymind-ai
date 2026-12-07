import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Empty, Spin, Table, Tag, message } from 'antd';
import { RefreshCw, Database, DownloadCloud } from 'lucide-react';
import { api } from '../services/api';

interface DbSummary {
  name: string;
  tables: number;
  tablesWithRows: number;
  totalRows: number;
  topTables: Array<{ name: string; rows: number }>;
}

interface SyncResult {
  ok: boolean;
  startedAt: string;
  durationMs: number;
  styles: { created: number; updated: number };
  orders: { created: number; updated: number };
  materials: { created: number; updated: number };
  sourceRows: { moInfo: number; stockItems: number };
  notes: string[];
  error: string | null;
}

interface Status {
  connected: boolean;
  error: string | null;
  host: string;
  port: number;
  user: string;
  prefix: string;
  databases: DbSummary[];
  totalRows: number;
  checkedAt: string;
  lastSync?: SyncResult | null;
}

export const XpparelPage: React.FC = () => {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);

  const load = async () => {
    setLoading(true);
    setRequestError(null);
    try {
      const { data } = await api.get('/xpparel/status', { timeout: 120000 });
      setStatus(data);
    } catch (err: any) {
      setRequestError(err?.response?.data?.message || err?.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const runSync = async () => {
    setSyncing(true);
    try {
      const { data } = await api.post('/xpparel/sync', undefined, { timeout: 300000 });
      setSyncResult(data);
      if (data.ok) message.success('Sync finished');
      else message.error(data.error || 'Sync failed');
    } catch (err: any) {
      message.error(err?.response?.data?.message || err?.message || 'Sync request failed');
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div className="fm-card p-5 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-600" /> Xpparel Integration
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Read-only check of the Xpparel databases on your MySQL server. Shows whether they are reachable and
            whether they contain data.
          </p>
        </div>
        <div className="flex gap-2">
          <Button icon={<RefreshCw className="w-4 h-4" />} loading={loading} onClick={load}>
            Re-check
          </Button>
          <Button
            type="primary"
            className="bg-emerald-600"
            icon={<DownloadCloud className="w-4 h-4" />}
            loading={syncing}
            onClick={runSync}
          >
            Sync now
          </Button>
        </div>
      </div>

      {loading && !status && (
        <div className="flex justify-center py-16">
          <Spin size="large" />
        </div>
      )}

      {requestError && (
        <Alert
          type="error"
          showIcon
          message="Could not reach the FactoryMind API"
          description={`${requestError}. This page needs your Owner or Production Manager login, and the backend running.`}
        />
      )}

      {status && (
        <>
          <Card className="fm-card">
            <div className="flex flex-wrap items-center gap-3">
              <Tag color={status.connected ? 'green' : 'red'}>{status.connected ? 'MySQL connected' : 'Not connected'}</Tag>
              <span className="text-xs text-slate-600">
                {status.user}@{status.host}:{status.port} · databases starting with “{status.prefix}”
              </span>
              <span className="text-xs text-slate-400">checked {new Date(status.checkedAt).toLocaleTimeString()}</span>
            </div>
            {status.error && <Alert className="mt-3" type="error" showIcon message={status.error} />}
            {status.connected && (
              <div className="mt-3 text-sm">
                {status.totalRows > 0 ? (
                  <span className="text-emerald-700 font-semibold">
                    Data found: {status.totalRows.toLocaleString()} rows across{' '}
                    {status.databases.filter((d) => d.totalRows > 0).length} database(s).
                  </span>
                ) : (
                  <span className="text-amber-700 font-semibold">
                    Connected, but all Xpparel tables are empty ({status.databases.length} database(s) found).
                  </span>
                )}
              </div>
            )}
          </Card>

          {(syncResult || status.lastSync) && (() => {
            const r = (syncResult || status.lastSync) as SyncResult;
            return (
              <Card className="fm-card" title="Last sync">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Tag color={r.ok ? 'green' : 'red'}>{r.ok ? 'Succeeded' : 'Failed'}</Tag>
                  <span className="text-xs text-slate-500">
                    {new Date(r.startedAt).toLocaleString()} · {(r.durationMs / 1000).toFixed(1)}s
                  </span>
                </div>
                {r.error && <Alert className="mt-3" type="error" showIcon message={r.error} />}
                {r.ok && (
                  <Table
                    className="mt-3"
                    size="small"
                    pagination={false}
                    rowKey="what"
                    dataSource={[
                      { what: 'Orders', source: r.sourceRows.moInfo, ...r.orders },
                      { what: 'Styles', source: '-', ...r.styles },
                      { what: 'Raw materials', source: r.sourceRows.stockItems, ...r.materials },
                    ]}
                    columns={[
                      { title: 'Data', dataIndex: 'what' },
                      { title: 'Rows read from Xpparel', dataIndex: 'source' },
                      { title: 'Created', dataIndex: 'created' },
                      { title: 'Updated', dataIndex: 'updated' },
                    ]}
                  />
                )}
                {r.notes.map((n) => (
                  <div key={n} className="text-xs text-slate-500 mt-2">
                    {n}
                  </div>
                ))}
              </Card>
            );
          })()}

          {status.connected && status.databases.length === 0 && (
            <Empty description={`No databases starting with “${status.prefix}” on this server`} />
          )}

          {status.databases.length > 0 && (
            <Card className="fm-card" title="Xpparel databases">
              <Table
                size="small"
                rowKey="name"
                pagination={false}
                dataSource={status.databases}
                columns={[
                  { title: 'Database', dataIndex: 'name' },
                  { title: 'Tables', dataIndex: 'tables', width: 90 },
                  { title: 'Tables with data', dataIndex: 'tablesWithRows', width: 150 },
                  {
                    title: 'Total rows',
                    dataIndex: 'totalRows',
                    width: 120,
                    render: (v: number) => (v > 0 ? <Tag color="green">{v.toLocaleString()}</Tag> : <Tag>0</Tag>),
                  },
                ]}
                expandable={{
                  rowExpandable: (r) => r.topTables.length > 0,
                  expandedRowRender: (r) => (
                    <div className="flex flex-wrap gap-2">
                      {r.topTables.map((t) => (
                        <Tag key={t.name}>
                          {t.name}: {t.rows.toLocaleString()}
                        </Tag>
                      ))}
                    </div>
                  ),
                }}
              />
            </Card>
          )}
        </>
      )}
    </div>
  );
};
