import React, { useEffect, useRef, useState } from 'react';
import { Button, Input, Spin, Table, Tag, Tooltip, message } from 'antd';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  Legend,
} from 'recharts';
import {
  Send,
  Plus,
  Trash2,
  Mic,
  MicOff,
  Paperclip,
  Sparkles,
  Database,
  Wrench,
  ShieldCheck,
} from 'lucide-react';
import { api, streamAiChat } from '../services/api';
import { ChatMessageItem } from '../types';
import { MarkdownText } from '../components/MarkdownText';

const SUGGESTED_QUESTIONS = [
  "What is today's production status?",
  'Which production orders are delayed?',
  'Show me materials with insufficient stock.',
  'Why is production efficiency decreasing?',
  'Which orders are at risk of missing delivery dates?',
  'How much raw material is required for pending orders?',
  "Generate today's factory performance report.",
  'Compare planned production with actual production.',
];

interface AiChatPageProps {
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
}

export const AiChatPage: React.FC<AiChatPageProps> = ({
  initialPrompt,
  onClearInitialPrompt,
}) => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [attachment, setAttachment] = useState<{
    name: string;
    base64: string;
    mimeType: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const loadSessions = async () => {
    const { data } = await api.get('/ai/sessions');
    setSessions(data);
    if (data.length > 0 && !activeSessionId) {
      selectSession(data[0].id);
    }
  };

  const selectSession = async (id: string) => {
    setActiveSessionId(id);
    const { data } = await api.get(`/ai/sessions/${id}/messages`);
    setMessages(data.messages || []);
  };

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    if (initialPrompt) {
      sendMessage(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streaming]);

  const handleNewChat = async () => {
    const { data } = await api.post('/ai/sessions', { title: 'New Operations Conversation' });
    setSessions((prev) => [data, ...prev]);
    setActiveSessionId(data.id);
    setMessages([]);
  };

  const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await api.delete(`/ai/sessions/${id}`);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSessionId === id) {
      setActiveSessionId(undefined);
      setMessages([]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      setAttachment({ name: file.name, base64, mimeType: file.type || 'image/png' });
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      message.warning('Browser speech recognition is unavailable; use Voice Assistant tab or type.');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.onresult = (evt: any) => {
      const transcript = evt.results[0][0].transcript;
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || streaming) return;

    if (!overrideText) setInput('');
    const currentAttachment = attachment;
    setAttachment(null);

    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: currentAttachment ? `${text}\n\n[Attached: ${currentAttachment.name}]` : text,
    };

    const assistantTempId = `a-${Date.now()}`;
    const assistantMsg: ChatMessageItem = {
      id: assistantTempId,
      role: 'assistant',
      content: '',
      toolCalls: [],
      sources: [],
      visuals: undefined,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setStreaming(true);
    setActiveTool(null);

    try {
      await streamAiChat(
        {
          sessionId: activeSessionId,
          message: text,
          attachmentBase64: currentAttachment?.base64,
          attachmentMimeType: currentAttachment?.mimeType,
        },
        {
          onToolCall: (tc) => {
            setActiveTool(tc.name);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantTempId
                  ? { ...m, toolCalls: [...(m.toolCalls || []), { name: tc.name, args: tc.args }] }
                  : m,
              ),
            );
          },
          onVisuals: (visuals) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantTempId ? { ...m, visuals } : m)),
            );
          },
          onSources: (sources) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantTempId ? { ...m, sources } : m)),
            );
          },
          onChunk: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantTempId ? { ...m, content: m.content + chunk } : m,
              ),
            );
          },
          onDone: (done) => {
            setActiveTool(null);
            if (!activeSessionId || activeSessionId !== done.sessionId) {
              setActiveSessionId(done.sessionId);
              api.get('/ai/sessions').then((r) => setSessions(r.data));
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantTempId
                  ? {
                      ...m,
                      id: done.messageId,
                      engineMode: done.engineMode,
                      toolCalls: done.toolCalls,
                    }
                  : m,
              ),
            );
          },
          onError: (errMsg) => {
            message.error(errMsg);
          },
        },
      );
    } catch (err: any) {
      message.error(err?.message || 'Failed to stream AI response');
    } finally {
      setStreaming(false);
      setActiveTool(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-120px)] min-h-[580px]">
      {/* Chat History Sidebar */}
      <div className="lg:col-span-3 fm-card flex flex-col overflow-hidden">
        <div className="p-3 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Conversations
          </span>
          <Button
            size="small"
            type="primary"
            className="bg-emerald-600"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={handleNewChat}
          >
            New Chat
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1 fm-scrollbar">
          {sessions.map((s) => (
            <div
              key={s.id}
              onClick={() => selectSession(s.id)}
              className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-xs transition ${
                activeSessionId === s.id
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{s.title}</span>
              <button
                onClick={(e) => handleDeleteSession(s.id, e)}
                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Main Chat Pane */}
      <div className="lg:col-span-9 fm-card flex flex-col overflow-hidden">
        {/* Top Suggested Questions Bar */}
        <div className="p-3 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Suggested Manufacturing Prompts (Backed by Live ERP Tools)
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 fm-scrollbar">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                disabled={streaming}
                onClick={() => sendMessage(q)}
                className="shrink-0 text-xs px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 text-slate-700 transition"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5 fm-scrollbar">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-2">
              <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-slate-900">
                FactoryMind AI Manufacturing Copilot
              </h3>
              <p className="text-xs text-slate-500">
                Ask about production orders, sewing line bottlenecks, BOM shortages, or delivery
                risks. You can also attach fabric defect photos or tech packs.
              </p>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] lg:max-w-[85%] rounded-2xl p-4 ${
                  m.role === 'user'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {m.role === 'user' ? (
                  <div className="text-sm whitespace-pre-wrap">{m.content}</div>
                ) : (
                  <div className="space-y-3">
                    {/* Tool Calls Executed */}
                    {Array.isArray(m.toolCalls) && m.toolCalls.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {m.toolCalls.map((tc, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded-md bg-white border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                          >
                            <Wrench className="w-3 h-3" />
                            {tc.name}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Markdown Reply */}
                    {m.content ? (
                      <MarkdownText content={m.content} />
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Spin size="small" />
                        {activeTool
                          ? `Querying ERP tool: ${activeTool}...`
                          : 'Analyzing factory data...'}
                      </div>
                    )}

                    {/* Inline Chart */}
                    {m.visuals && Array.isArray(m.visuals.chartData) && m.visuals.chartData.length > 0 && (
                      <div className="bg-white rounded-xl border border-slate-200 p-3">
                        <div className="text-xs font-semibold text-slate-800 mb-2">
                          {m.visuals.chartTitle}
                        </div>
                        <div className="h-56">
                          <ResponsiveContainer width="100%" height="100%">
                            {m.visuals.chartType === 'line' ? (
                              <LineChart data={m.visuals.chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey={m.visuals.xKey || 'date'} tick={{ fontSize: 10 }} />
                                <YAxis tick={{ fontSize: 10 }} />
                                <RTooltip />
                                <Legend />
                                {(m.visuals.series || []).map((s) => (
                                  <Line
                                    key={s.dataKey}
                                    type="monotone"
                                    dataKey={s.dataKey}
                                    name={s.name}
                                    stroke={s.color}
                                    strokeWidth={2}
                                  />
                                ))}
                              </LineChart>
                            ) : (
                              <BarChart data={m.visuals.chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey={m.visuals.xKey || 'date'} tick={{ fontSize: 10 }} />
                                <YAxis tick={{ fontSize: 10 }} />
                                <RTooltip />
                                <Legend />
                                {(m.visuals.series || []).map((s) => (
                                  <Bar
                                    key={s.dataKey}
                                    dataKey={s.dataKey}
                                    name={s.name}
                                    fill={s.color}
                                    radius={[4, 4, 0, 0]}
                                  />
                                ))}
                              </BarChart>
                            )}
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}

                    {/* Inline Table */}
                    {m.visuals && Array.isArray(m.visuals.tableData) && m.visuals.tableData.length > 0 && (
                      <div className="bg-white rounded-xl border border-slate-200 p-3 overflow-x-auto">
                        <div className="text-xs font-semibold text-slate-800 mb-2">
                          {m.visuals.tableTitle}
                        </div>
                        <Table
                          size="small"
                          pagination={false}
                          columns={m.visuals.tableColumns || []}
                          dataSource={m.visuals.tableData}
                        />
                      </div>
                    )}

                    {/* Inline Human Approval Card */}
                    {m.visuals?.approvalCard && (
                      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                        <div className="text-xs">
                          <div className="font-semibold text-slate-900">
                            {m.visuals.approvalCard.title}
                          </div>
                          <div className="text-slate-600 mt-0.5">
                            {m.visuals.approvalCard.description}
                          </div>
                          <Tag color="gold" className="mt-1.5">
                            Status: {m.visuals.approvalCard.status} (Review in Alerts & Approvals)
                          </Tag>
                        </div>
                      </div>
                    )}

                    {/* Source Data References */}
                    {Array.isArray(m.sources) && m.sources.length > 0 && (
                      <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 mr-1">
                          <Database className="w-3 h-3" /> Sources:
                        </span>
                        {m.sources.map((src, i) => (
                          <Tag
                            key={i}
                            color={src.dataType === 'PREDICTION' ? 'purple' : 'green'}
                            className="m-0 text-[10px]"
                          >
                            {src.dataType}: {src.module} — {src.label}
                          </Tag>
                        ))}
                        {m.engineMode && (
                          <span className="ml-auto text-[10px] text-slate-400">
                            {m.engineMode}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input Composer */}
        <div className="p-3 border-t border-slate-200 bg-white">
          {attachment && (
            <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs text-emerald-800">
              <span>Attached: {attachment.name}</span>
              <button onClick={() => setAttachment(null)} className="text-rose-600 font-bold">
                ×
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={handleFileSelect}
            />
            <Tooltip title="Attach garment defect image or tech pack">
              <Button
                icon={<Paperclip className="w-4 h-4" />}
                onClick={() => fileInputRef.current?.click()}
              />
            </Tooltip>
            <Tooltip title={listening ? 'Stop listening' : 'Voice dictation'}>
              <Button
                icon={listening ? <MicOff className="w-4 h-4 text-rose-600" /> : <Mic className="w-4 h-4" />}
                onClick={toggleVoiceInput}
              />
            </Tooltip>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPressEnter={() => sendMessage()}
              placeholder="Ask FactoryMind AI about orders, line efficiency, bottlenecks, or BOM shortages..."
              size="large"
              disabled={streaming}
            />
            <Button
              type="primary"
              size="large"
              className="bg-emerald-600 hover:bg-emerald-700"
              icon={<Send className="w-4 h-4" />}
              loading={streaming}
              onClick={() => sendMessage()}
            >
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
