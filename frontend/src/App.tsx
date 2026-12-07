import React, { useEffect, useState } from 'react';
import { ConfigProvider, Spin } from 'antd';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UnitProvider, useUnit } from './context/UnitContext';
import { AuthPage } from './components/AuthPage';
import { LayoutShell } from './components/LayoutShell';
import { ModuleKey } from './types';
import { api } from './services/api';

import { DashboardPage } from './pages/DashboardPage';
import { AiChatPage } from './pages/AiChatPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { ProductionPage } from './pages/ProductionPage';
import { InventoryPage } from './pages/InventoryPage';
import { ShortagesPage } from './pages/ShortagesPage';
import { OrdersPage } from './pages/OrdersPage';
import { BottlenecksPage } from './pages/BottlenecksPage';
import { PredictionsPage } from './pages/PredictionsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AlertsPage } from './pages/AlertsPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';
import { XpparelPage } from './pages/XpparelPage';

const WorkspaceApp: React.FC = () => {
  const { user, loading } = useAuth();
  const { unit } = useUnit();
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [queuedPrompt, setQueuedPrompt] = useState<string | undefined>();
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      api.get('/intelligence/alerts', { params: { status: 'OPEN' } }),
      api.get('/intelligence/approvals'),
    ])
      .then(([alRes, apRes]) => {
        const openAlerts = alRes.data?.length || 0;
        const pendingAp = apRes.data?.filter((a: any) => a.status === 'PENDING').length || 0;
        setAlertCount(openAlerts + pendingAp);
      })
      .catch(() => {});
  }, [user, activeModule]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6faf7]">
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const navigateToAi = (prompt: string) => {
    setQueuedPrompt(prompt);
    setActiveModule('chat');
  };

  const handleNavigate = (mod: ModuleKey, prompt?: string) => {
    if (prompt) setQueuedPrompt(prompt);
    setActiveModule(mod);
  };

  const renderPage = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'chat':
        return (
          <AiChatPage
            initialPrompt={queuedPrompt}
            onClearInitialPrompt={() => setQueuedPrompt(undefined)}
          />
        );
      case 'voice':
        return <VoiceAssistantPage />;
      case 'production':
        return <ProductionPage onAskAi={navigateToAi} />;
      case 'inventory':
        return <InventoryPage />;
      case 'shortages':
        return <ShortagesPage onAskAi={navigateToAi} />;
      case 'orders':
        return <OrdersPage />;
      case 'bottlenecks':
        return <BottlenecksPage onAskAi={navigateToAi} />;
      case 'predictions':
        return <PredictionsPage onAskAi={navigateToAi} />;
      case 'reports':
        return <ReportsPage />;
      case 'alerts':
        return <AlertsPage onCountChange={setAlertCount} />;
      case 'users':
        return <UsersPage />;
      case 'xpparel':
        return <XpparelPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <LayoutShell
      activeModule={activeModule}
      onSelectModule={setActiveModule}
      onQuickAsk={navigateToAi}
      alertCount={alertCount}
    >
      {/* key: switching unit remounts the page so it reloads its data for the new unit */}
      <React.Fragment key={unit}>{renderPage()}</React.Fragment>
    </LayoutShell>
  );
};

export function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#16a34a',
          borderRadius: 10,
          fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        },
      }}
    >
      <AuthProvider>
        <UnitProvider>
          <WorkspaceApp />
        </UnitProvider>
      </AuthProvider>
    </ConfigProvider>
  );
}

export default App;
