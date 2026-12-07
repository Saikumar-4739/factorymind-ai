import React, { useState } from 'react';
import { Badge, Drawer, Dropdown, Tag, Input, Select } from 'antd';
import {
  LayoutDashboard,
  MessageSquareText,
  Mic,
  Activity,
  Boxes,
  AlertTriangle,
  ClipboardList,
  GitMerge,
  TrendingUp,
  FileBarChart2,
  BellRing,
  Users,
  Database,
  Settings,
  Factory,
  Menu,
  LogOut,
  Search,
  ChevronRight,
} from 'lucide-react';
import { ModuleKey } from '../types';
import { useAuth } from '../context/AuthContext';
import { useUnit } from '../context/UnitContext';

export interface NavItem {
  key: ModuleKey;
  label: string;
  group: 'Command Center' | 'Manufacturing & Inventory' | 'Intelligence & Governance';
  icon: React.ReactNode;
}

export const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'AI Dashboard', group: 'Command Center', icon: <LayoutDashboard className="w-4 h-4" /> },
  { key: 'chat', label: 'AI Chat Assistant', group: 'Command Center', icon: <MessageSquareText className="w-4 h-4" /> },
  { key: 'voice', label: 'Voice Assistant', group: 'Command Center', icon: <Mic className="w-4 h-4" /> },
  { key: 'production', label: 'Production Intelligence', group: 'Manufacturing & Inventory', icon: <Activity className="w-4 h-4" /> },
  { key: 'orders', label: 'Order Tracking', group: 'Manufacturing & Inventory', icon: <ClipboardList className="w-4 h-4" /> },
  { key: 'inventory', label: 'Inventory Intelligence', group: 'Manufacturing & Inventory', icon: <Boxes className="w-4 h-4" /> },
  { key: 'shortages', label: 'Material Shortage Analysis', group: 'Manufacturing & Inventory', icon: <AlertTriangle className="w-4 h-4" /> },
  { key: 'bottlenecks', label: 'Bottleneck Detection', group: 'Intelligence & Governance', icon: <GitMerge className="w-4 h-4" /> },
  { key: 'predictions', label: 'Predictive Insights', group: 'Intelligence & Governance', icon: <TrendingUp className="w-4 h-4" /> },
  { key: 'reports', label: 'AI Reports', group: 'Intelligence & Governance', icon: <FileBarChart2 className="w-4 h-4" /> },
  { key: 'alerts', label: 'Alerts & Approvals', group: 'Intelligence & Governance', icon: <BellRing className="w-4 h-4" /> },
  { key: 'users', label: 'Users & Roles', group: 'Intelligence & Governance', icon: <Users className="w-4 h-4" /> },
  { key: 'xpparel', label: 'Xpparel Integration', group: 'Intelligence & Governance', icon: <Database className="w-4 h-4" /> },
  { key: 'settings', label: 'AI Configuration', group: 'Intelligence & Governance', icon: <Settings className="w-4 h-4" /> },
];

interface LayoutShellProps {
  activeModule: ModuleKey;
  onSelectModule: (key: ModuleKey) => void;
  onQuickAsk: (question: string) => void;
  alertCount: number;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeModule,
  onSelectModule,
  onQuickAsk,
  alertCount,
  children,
}) => {
  const { user, tenant, logout } = useAuth();
  const { unit, units, setUnit } = useUnit();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');

  const groups: NavItem['group'][] = [
    'Command Center',
    'Manufacturing & Inventory',
    'Intelligence & Governance',
  ];

  const handleQuickSubmit = () => {
    if (!quickPrompt.trim()) return;
    const q = quickPrompt.trim();
    setQuickPrompt('');
    onQuickAsk(q);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-4 py-4 border-b border-slate-100 flex items-center gap-2.5">
        <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
          <Factory className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-slate-900 text-sm leading-tight">FactoryMind AI</div>
          <div className="text-[11px] text-emerald-700 font-medium truncate">
            {tenant?.name || 'Apparel Operations'}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5 fm-scrollbar">
        {groups.map((group) => (
          <div key={group}>
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {group}
            </div>
            <div className="space-y-0.5">
              {NAV_ITEMS.filter((n) => n.group === group).map((item) => {
                const active = activeModule === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => {
                      onSelectModule(item.key);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium transition ${
                      active
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span className={active ? 'text-emerald-600' : 'text-slate-400'}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.key === 'alerts' && alertCount > 0 && (
                      <Badge count={alertCount} size="small" color="#16a34a" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-slate-100 bg-slate-50/70">
        {tenant?.isDemoTenant && (
          <div className="mb-2 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] text-emerald-800">
            <span className="font-semibold">Demo Plant Active</span> — Sample apparel ERP dataset
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 truncate">{user?.name}</div>
            <div className="text-[11px] text-slate-500 truncate">{user?.role}</div>
          </div>
          <button
            onClick={logout}
            title="Sign Out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const currentNav = NAV_ITEMS.find((n) => n.key === activeModule);

  return (
    <div className="min-h-screen flex bg-[#f6faf7]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      <Drawer
        placement="left"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        width={268}
        styles={{ body: { padding: 0 } }}
        closable={false}
      >
        {renderSidebarContent()}
      </Drawer>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 lg:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="hidden sm:inline font-medium text-slate-400">FactoryMind</span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-300" />
              <span className="font-semibold text-slate-900 truncate">
                {currentNav?.label || 'Dashboard'}
              </span>
              {tenant?.isDemoTenant && (
                <Tag color="green" className="hidden md:inline-flex m-0 text-[11px]">
                  Demo ERP Data
                </Tag>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-1 max-w-md justify-end">
            {units.length > 0 && (
              <Select
                value={unit}
                onChange={setUnit}
                size="middle"
                style={{ width: 150 }}
                className="shrink-0"
                title="Active unit: applies to all pages"
                options={[
                  { value: 'ALL', label: 'All units' },
                  ...units.map((u) => ({ value: u.unitCode, label: `Unit ${u.unitCode} (${u.orders})` })),
                ]}
              />
            )}
            <Input
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              onPressEnter={handleQuickSubmit}
              placeholder="Ask FactoryMind AI (e.g., delayed orders?)..."
              prefix={<Search className="w-3.5 h-3.5 text-emerald-600" />}
              className="rounded-xl bg-slate-50 border-slate-200 hidden sm:flex"
            />
            <button
              onClick={() => onSelectModule('alerts')}
              className="relative p-2 rounded-xl border border-slate-200 hover:bg-emerald-50 text-slate-600 transition shrink-0"
              title="Alerts & Approvals"
            >
              <BellRing className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {alertCount}
                </span>
              )}
            </button>
            <Dropdown
              menu={{
                items: [
                  { key: 'role', label: `Role: ${user?.role}`, disabled: true },
                  { key: 'settings', label: 'AI Configuration', onClick: () => onSelectModule('settings') },
                  { type: 'divider' },
                  { key: 'logout', label: 'Sign Out', danger: true, onClick: logout },
                ],
              }}
            >
              <button className="h-8 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold whitespace-nowrap">
                {user?.name?.split(' ')[0]}
              </button>
            </Dropdown>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
