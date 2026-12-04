import React, { useEffect, useState } from 'react';
import {
  Alert as AntAlert,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Slider,
  Spin,
  Switch,
  Tag,
  message,
} from 'antd';
import { CheckCircle2, KeyRound, RefreshCw, Sparkles, PlugZap } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const SettingsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [cfg, setCfg] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/ai/config');
      setCfg(data);
      form.setFieldsValue({
        geminiModel: data.geminiModel,
        temperature: data.temperature,
        maxTokens: data.maxTokens,
        voiceEnabled: data.voiceEnabled,
        requireHumanApprovalForActions: data.requireHumanApprovalForActions,
        autoInsightIntervalMinutes: data.autoInsightIntervalMinutes,
        customSystemInstructions: data.customSystemInstructions,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (values: any) => {
    setSaving(true);
    try {
      const { data } = await api.patch('/ai/config', values);
      setCfg(data);
      form.setFieldValue('geminiApiKey', '');
      message.success('AI configuration saved securely on backend');
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const { data } = await api.post('/ai/config/test');
      setTestResult(data);
    } catch (err: any) {
      setTestResult({ connected: false, message: err?.message });
    } finally {
      setTesting(false);
    }
  };

  const handleResetDemo = async () => {
    try {
      await api.post('/ai/demo/reset');
      message.success('Demo apparel manufacturing dataset reset successfully');
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Reset failed');
    }
  };

  if (loading || !cfg) {
    return (
      <div className="flex items-center justify-center h-80">
        <Spin size="large" />
      </div>
    );
  }

  const canEdit = hasPermission('ai:config') || hasPermission('production:write');

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="fm-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">AI Configuration & Settings</h2>
          <p className="text-xs text-slate-500">
            Configure Google Gemini model, encrypted server-side API key, safety governance, and
            demo environment controls.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Tag color={cfg.hasApiKey ? 'green' : 'gold'}>
            {cfg.hasApiKey ? `Key Active (${cfg.keySource}: ${cfg.maskedApiKey})` : 'No API Key — Fallback Mode'}
          </Tag>
        </div>
      </div>

      {testResult && (
        <AntAlert
          type={testResult.connected ? 'success' : 'warning'}
          showIcon
          message={
            testResult.connected
              ? `Connected to ${testResult.model} in ${testResult.latencyMs}ms (${testResult.reply})`
              : testResult.message || 'Connection test did not reach Gemini'
          }
          closable
          onClose={() => setTestResult(null)}
        />
      )}

      <Card
        title={
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Google Gemini Engine Settings
          </span>
        }
        className="fm-card"
        extra={
          canEdit && (
            <Button
              icon={<PlugZap className="w-4 h-4" />}
              loading={testing}
              onClick={handleTest}
            >
              Test Gemini Connection
            </Button>
          )
        }
      >
        <Form form={form} layout="vertical" onFinish={handleSave} disabled={!canEdit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Form.Item label="Gemini Model" name="geminiModel">
              <Select
                options={(cfg.availableModels || []).map((m: string) => ({
                  value: m,
                  label: m,
                }))}
              />
            </Form.Item>
            <Form.Item label="Max Output Tokens" name="maxTokens">
              <InputNumber className="w-full" min={256} max={8192} step={256} />
            </Form.Item>
          </div>

          <Form.Item
            label="Google Gemini API Key (Write-only — AES-256 encrypted on backend, never exposed to browser)"
            name="geminiApiKey"
          >
            <Input.Password
              prefix={<KeyRound className="w-4 h-4 text-slate-400" />}
              placeholder={
                cfg.hasApiKey
                  ? `Currently configured (${cfg.maskedApiKey}) — enter new key to replace`
                  : 'AIzaSy...'
              }
            />
          </Form.Item>

          <Form.Item label="Temperature (Lower = more deterministic ERP analysis)" name="temperature">
            <Slider min={0} max={1} step={0.05} marks={{ 0: '0.0', 0.2: '0.2', 0.5: '0.5', 1: '1.0' }} />
          </Form.Item>

          <Form.Item label="Custom Factory System Instructions" name="customSystemInstructions">
            <Input.TextArea rows={3} />
          </Form.Item>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <Form.Item
              label="Require Human Approval for Sensitive Actions"
              name="requireHumanApprovalForActions"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
            <Form.Item label="Enable Voice Assistant & TTS" name="voiceEnabled" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>

          {canEdit && (
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="primary"
                htmlType="submit"
                loading={saving}
                icon={<CheckCircle2 className="w-4 h-4" />}
                className="bg-emerald-600"
              >
                Save AI Settings
              </Button>
              {hasPermission('users:manage') && (
                <Button icon={<RefreshCw className="w-4 h-4" />} onClick={handleResetDemo}>
                  Reset Demo ERP Dataset
                </Button>
              )}
            </div>
          )}
        </Form>
      </Card>
    </div>
  );
};
