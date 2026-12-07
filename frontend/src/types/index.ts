export type UserRole =
  | 'OWNER'
  | 'PRODUCTION_MANAGER'
  | 'INVENTORY_MANAGER'
  | 'SUPERVISOR'
  | 'VIEWER';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string | null;
  tenantId: string;
  permissions: string[];
}

export interface TenantInfo {
  id: string;
  code: string;
  name: string;
  industry: string;
  location: string;
  isDemoTenant: boolean;
}

export type ModuleKey =
  | 'dashboard'
  | 'chat'
  | 'voice'
  | 'production'
  | 'inventory'
  | 'shortages'
  | 'orders'
  | 'bottlenecks'
  | 'predictions'
  | 'reports'
  | 'alerts'
  | 'users'
  | 'xpparel'
  | 'settings';

export interface ChatSource {
  module: string;
  label: string;
  recordCount?: number;
  dataType: 'ACTUAL' | 'PREDICTION';
}

export interface ChatVisualPayload {
  chartType?: 'bar' | 'line';
  chartTitle?: string;
  xKey?: string;
  series?: Array<{ dataKey: string; name: string; color: string }>;
  chartData?: Array<Record<string, unknown>>;
  tableTitle?: string;
  tableColumns?: Array<{ title: string; dataIndex: string; key: string }>;
  tableData?: Array<Record<string, unknown>>;
  approvalCard?: {
    id: string;
    title: string;
    description: string;
    status: string;
  };
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: Array<{ name: string; args?: Record<string, unknown>; summary?: string }> | null;
  sources?: ChatSource[] | null;
  visuals?: ChatVisualPayload | null;
  engineMode?: string | null;
  createdAt?: string;
}
