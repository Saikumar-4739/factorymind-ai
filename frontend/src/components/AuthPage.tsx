import React, { useState } from 'react';
import { Button, Card, Form, Input, Tabs, Tag, Alert as AntAlert, message } from 'antd';
import { Factory, ShieldCheck, Sparkles, Lock, Mail, User, Building2, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { email: 'owner@factorymind.ai', role: 'Factory Owner', badge: 'Full Access' },
  { email: 'production@factorymind.ai', role: 'Production Manager', badge: 'Floor & AI' },
  { email: 'inventory@factorymind.ai', role: 'Inventory Manager', badge: 'Stores & BOM' },
  { email: 'supervisor@factorymind.ai', role: 'Line Supervisor', badge: 'Logs & Orders' },
];

export const AuthPage: React.FC = () => {
  const { login, registerTenant } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loginForm] = Form.useForm();

  const handleLogin = async (values: { email: string; password: string }) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await login(values.email, values.password);
      message.success('Welcome to FactoryMind AI');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (email: string) => {
    loginForm.setFieldsValue({ email, password: 'FactoryMind@2026' });
    await handleLogin({ email, password: 'FactoryMind@2026' });
  };

  const handleRegister = async (values: {
    companyName: string;
    ownerName: string;
    email: string;
    password: string;
    location?: string;
  }) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await registerTenant(values);
      message.success('Factory workspace created!');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f0fdf4] via-[#f6faf7] to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Hero */}
        <div className="lg:col-span-6 space-y-5 p-2 lg:p-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5" />
            Powered by Google Gemini Function Calling
          </div>
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
              <Factory className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                FactoryMind AI
              </h1>
              <p className="text-sm text-slate-600">
                Your Intelligent Manufacturing Operations Assistant
              </p>
            </div>
          </div>

          <p className="text-slate-600 text-sm leading-relaxed">
            Built for apparel and garment manufacturing plants. Converse naturally with your
            production lines, BOM shortages, sewing bottlenecks, and delivery forecasts —
            backed by authorized ERP services and human-in-the-loop governance.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-1">
            {[
              { title: 'Zero Hallucinated Data', desc: 'Validated NestJS ERP tool calls only' },
              { title: 'Voice & Multimodal', desc: 'Hands-free floor queries & spec review' },
              { title: 'BOM Shortage Engine', desc: 'Real-time fabric & trim net deficits' },
              { title: 'Human Approvals', desc: 'Safe PO & overtime governance queue' },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-white/90 border border-slate-200 p-3 shadow-sm"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  {item.title}
                </div>
                <p className="mt-1 text-xs text-slate-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6">
          <Card className="rounded-2xl shadow-md border-slate-200">
            {errorMsg && (
              <AntAlert
                type="error"
                message={errorMsg}
                showIcon
                closable
                onClose={() => setErrorMsg(null)}
                className="mb-4"
              />
            )}
            <Tabs
              defaultActiveKey="login"
              items={[
                {
                  key: 'login',
                  label: 'Sign In',
                  children: (
                    <div>
                      <Form
                        form={loginForm}
                        layout="vertical"
                        onFinish={handleLogin}
                        initialValues={{ email: 'owner@factorymind.ai', password: 'FactoryMind@2026' }}
                      >
                        <Form.Item
                          label="Work Email"
                          name="email"
                          rules={[{ required: true, type: 'email', message: 'Enter valid email' }]}
                        >
                          <Input
                            prefix={<Mail className="w-4 h-4 text-slate-400" />}
                            placeholder="owner@factorymind.ai"
                            size="large"
                          />
                        </Form.Item>
                        <Form.Item
                          label="Password"
                          name="password"
                          rules={[{ required: true, message: 'Enter your password' }]}
                        >
                          <Input.Password
                            prefix={<Lock className="w-4 h-4 text-slate-400" />}
                            placeholder="••••••••••••"
                            size="large"
                          />
                        </Form.Item>
                        <Button
                          type="primary"
                          htmlType="submit"
                          loading={submitting}
                          size="large"
                          block
                          className="bg-emerald-600 hover:bg-emerald-700 font-medium"
                        >
                          Sign In to FactoryMind AI
                        </Button>
                      </Form>

                      <div className="mt-5 pt-4 border-t border-slate-200">
                        <div className="flex items-center justify-between mb-2.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Quick Demo Login (Aurora Apparel Demo Plant)
                          </span>
                          <Tag color="green">Demo Dataset</Tag>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {DEMO_ACCOUNTS.map((acc) => (
                            <button
                              key={acc.email}
                              type="button"
                              disabled={submitting}
                              onClick={() => handleDemoLogin(acc.email)}
                              className="text-left rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 p-2.5 transition"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-slate-900">
                                  {acc.role}
                                </span>
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                  {acc.badge}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                {acc.email}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'register',
                  label: 'Register New Factory',
                  children: (
                    <Form layout="vertical" onFinish={handleRegister}>
                      <Form.Item
                        label="Company / Factory Name"
                        name="companyName"
                        rules={[{ required: true, min: 2 }]}
                      >
                        <Input
                          prefix={<Building2 className="w-4 h-4 text-slate-400" />}
                          placeholder="Apex Garments Ltd."
                        />
                      </Form.Item>
                      <Form.Item
                        label="Owner / Admin Name"
                        name="ownerName"
                        rules={[{ required: true, min: 2 }]}
                      >
                        <Input
                          prefix={<User className="w-4 h-4 text-slate-400" />}
                          placeholder="Full Name"
                        />
                      </Form.Item>
                      <Form.Item label="Plant Location" name="location">
                        <Input
                          prefix={<MapPin className="w-4 h-4 text-slate-400" />}
                          placeholder="Bengaluru Industrial Zone"
                        />
                      </Form.Item>
                      <Form.Item
                        label="Admin Email"
                        name="email"
                        rules={[{ required: true, type: 'email' }]}
                      >
                        <Input
                          prefix={<Mail className="w-4 h-4 text-slate-400" />}
                          placeholder="admin@apexgarments.com"
                        />
                      </Form.Item>
                      <Form.Item
                        label="Password (min 8 chars)"
                        name="password"
                        rules={[{ required: true, min: 8 }]}
                      >
                        <Input.Password
                          prefix={<Lock className="w-4 h-4 text-slate-400" />}
                          placeholder="Strong password"
                        />
                      </Form.Item>
                      <Button
                        type="primary"
                        htmlType="submit"
                        loading={submitting}
                        size="large"
                        block
                        className="bg-emerald-600 hover:bg-emerald-700 font-medium"
                      >
                        Create Isolated Factory Workspace
                      </Button>
                    </Form>
                  ),
                },
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
};
