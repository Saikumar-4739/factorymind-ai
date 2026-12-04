import React, { useRef, useState } from 'react';
import { Button, Card, Input, Switch, Tag, message } from 'antd';
import { Mic, Square, Volume2, VolumeX, Send, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { MarkdownText } from '../components/MarkdownText';

const VOICE_PRESETS = [
  "What is today's production status?",
  'Which production orders are delayed?',
  'Show me materials with insufficient stock.',
  'Why is production efficiency decreasing?',
];

export const VoiceAssistantPage: React.FC = () => {
  const [listening, setListening] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<
    Array<{ query: string; reply: string; engineMode: string; sources: any[] }>
  >([]);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const speak = (text: string) => {
    if (!ttsEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  const submitVoiceQuery = async (text: string, audioBlob?: Blob) => {
    setLoading(true);
    try {
      const formData = new FormData();
      if (text) formData.append('transcript', text);
      if (audioBlob) formData.append('audio', audioBlob, 'voice-command.webm');

      const { data } = await api.post('/ai/voice', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setTranscript(data.transcript);
      setHistory((prev) => [
        {
          query: data.transcript,
          reply: data.reply,
          engineMode: data.engineMode,
          sources: data.sources || [],
        },
        ...prev,
      ]);
      speak(data.spokenText);
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Voice command processing failed');
    } finally {
      setLoading(false);
    }
  };

  const startVoiceCapture = async () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.onresult = (evt: any) => {
        const text = Array.from(evt.results)
          .map((r: any) => r[0].transcript)
          .join('');
        setTranscript(text);
        if (evt.results[0].isFinal) {
          setListening(false);
          submitVoiceQuery(text);
        }
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
      return;
    }

    // Fallback to MediaRecorder -> Gemini Multimodal Audio endpoint
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((t) => t.stop());
        submitVoiceQuery('', blob);
      };
      mediaRecorderRef.current = recorder;
      setRecordingAudio(true);
      recorder.start();
    } catch {
      message.warning('Microphone permission denied or unavailable. Type your voice command below.');
    }
  };

  const stopVoiceCapture = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
    }
    if (recordingAudio) {
      mediaRecorderRef.current?.stop();
      setRecordingAudio(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="fm-card p-6 bg-gradient-to-br from-white via-emerald-50/50 to-white flex flex-col items-center text-center space-y-4">
        <div className="flex items-center gap-2">
          <Tag color="green">Hands-Free Floor Mode</Tag>
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            {ttsEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> : <VolumeX className="w-3.5 h-3.5" />}
            Voice Output:
            <Switch size="small" checked={ttsEnabled} onChange={setTtsEnabled} />
          </span>
        </div>

        <h1 className="text-xl font-bold text-slate-900">
          FactoryMind Voice Operations Assistant
        </h1>
        <p className="text-xs text-slate-600 max-w-lg">
          Speak naturally to query sewing efficiency, delayed orders, or fabric shortages. Supports
          browser speech recognition, Gemini multimodal audio, and spoken TTS briefings.
        </p>

        <div className="py-2">
          {listening || recordingAudio ? (
            <button
              onClick={stopVoiceCapture}
              className="h-20 w-20 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg voice-pulse"
            >
              <Square className="w-7 h-7" />
            </button>
          ) : (
            <button
              onClick={startVoiceCapture}
              disabled={loading}
              className="h-20 w-20 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-lg transition"
            >
              <Mic className="w-8 h-8" />
            </button>
          )}
        </div>

        <div className="text-xs font-medium text-slate-500">
          {listening
            ? 'Listening... speak your manufacturing question'
            : recordingAudio
              ? 'Recording audio for Gemini multimodal... click to stop'
              : loading
                ? 'Analyzing ERP data & preparing spoken response...'
                : 'Tap microphone to speak, or select/type a command below'}
        </div>

        <div className="w-full max-w-xl flex gap-2">
          <Input
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onPressEnter={() => transcript.trim() && submitVoiceQuery(transcript)}
            placeholder="Or type a simulated voice command..."
            size="large"
          />
          <Button
            type="primary"
            size="large"
            loading={loading}
            className="bg-emerald-600"
            icon={<Send className="w-4 h-4" />}
            onClick={() => transcript.trim() && submitVoiceQuery(transcript)}
          >
            Ask
          </Button>
        </div>

        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {VOICE_PRESETS.map((p) => (
            <Button
              key={p}
              size="small"
              disabled={loading}
              onClick={() => submitVoiceQuery(p)}
              icon={<Sparkles className="w-3 h-3 text-emerald-600" />}
            >
              {p}
            </Button>
          ))}
        </div>
      </div>

      {/* Spoken Interaction Log */}
      <div className="space-y-4">
        {history.map((h, i) => (
          <Card key={i} className="fm-card">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="text-sm font-semibold text-emerald-800">“{h.query}”</div>
              <div className="flex items-center gap-2">
                <Button size="small" icon={<Volume2 className="w-3.5 h-3.5" />} onClick={() => speak(h.reply.replace(/\*\*/g, ''))}>
                  Replay Voice
                </Button>
                <Tag>{h.engineMode}</Tag>
              </div>
            </div>
            <MarkdownText content={h.reply} />
          </Card>
        ))}
      </div>
    </div>
  );
};
