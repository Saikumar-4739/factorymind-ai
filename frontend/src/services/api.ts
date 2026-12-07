import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 45000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fm_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  const unit = localStorage.getItem('fm_unit');
  if (unit && unit !== 'ALL') {
    config.headers['X-Unit-Code'] = unit;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('fm_token');
      window.dispatchEvent(new Event('fm:unauthorized'));
    }
    return Promise.reject(err);
  },
);

export async function streamAiChat(
  payload: {
    sessionId?: string;
    message: string;
    attachmentBase64?: string;
    attachmentMimeType?: string;
  },
  handlers: {
    onToolCall?: (data: { name: string; args?: Record<string, unknown> }) => void;
    onVisuals?: (data: any) => void;
    onSources?: (data: any[]) => void;
    onChunk?: (chunk: string) => void;
    onDone?: (data: { sessionId: string; messageId: string; engineMode: string; toolCalls: any[] }) => void;
    onError?: (err: string) => void;
  },
) {
  const token = localStorage.getItem('fm_token');
  const res = await fetch(`${API_BASE}/ai/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(localStorage.getItem('fm_unit') && localStorage.getItem('fm_unit') !== 'ALL'
        ? { 'X-Unit-Code': localStorage.getItem('fm_unit') as string }
        : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok || !res.body) {
    throw new Error(`Stream request failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const block of parts) {
      const lines = block.split('\n');
      let eventType = 'message';
      let dataStr = '';
      for (const line of lines) {
        if (line.startsWith('event: ')) eventType = line.slice(7).trim();
        if (line.startsWith('data: ')) dataStr = line.slice(6).trim();
      }
      if (!dataStr) continue;
      try {
        const parsed = JSON.parse(dataStr);
        if (eventType === 'tool_call') handlers.onToolCall?.(parsed);
        else if (eventType === 'visuals') handlers.onVisuals?.(parsed);
        else if (eventType === 'sources') handlers.onSources?.(parsed);
        else if (eventType === 'chunk') handlers.onChunk?.(parsed);
        else if (eventType === 'done') handlers.onDone?.(parsed);
        else if (eventType === 'error') handlers.onError?.(parsed.message);
      } catch {
        // ignore partial JSON frames
      }
    }
  }
}
