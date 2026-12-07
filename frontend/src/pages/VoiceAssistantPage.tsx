import React, { useEffect, useRef, useState } from 'react';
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
  const submittedRef = useRef(false);
  const finalTextRef = useRef('');
  const heardRef = useRef('');

  useEffect(() => {
    // Voices load asynchronously in Chrome; touching getVoices() triggers the load.
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
    return () => {
      recognitionRef.current?.abort?.();
      if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const speak = (text: string) => {
    if (!ttsEnabled || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const clean = text
      .replace(/\*\*|__|`|#{1,6}\s?/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean) return;
    const voices = synth.getVoices();
    const voice =
      voices.find((v) => v.lang === 'en-US' && v.localService) ||
      voices.find((v) => v.lang?.startsWith('en')) ||
      voices[0];
    // Chrome stops speaking long utterances after ~15s, so speak sentence by sentence.
    const chunks = clean.match(/[^.!?]+[.!?]*/g) || [clean];
    for (const chunk of chunks) {
      const part = chunk.trim();
      if (!part) continue;
      const u = new SpeechSynthesisUtterance(part);
      u.rate = 1.02;
      u.lang = 'en-US';
      if (voice) u.voice = voice;
      synth.speak(u);
    }
  };

  const submitVoiceQuery = async (text: string, audioBlob?: Blob) => {
    setLoading(true);
    try {
      const formData = new FormData();
      if (text) formData.append('transcript', text);
      if (audioBlob) {
        const ext = audioBlob.type.includes('mp4') ? 'mp4' : audioBlob.type.includes('ogg') ? 'ogg' : 'webm';
        formData.append('audio', audioBlob, `voice-command.${ext}`);
      }

      const { data } = await api.post('/ai/voice', formData);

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
      speak(data.spokenText || data.reply || '');
    } catch (err: any) {
      message.error(err?.response?.data?.message || 'Voice command processing failed');
    } finally {
      setLoading(false);
    }
  };

  const pickRecorderMime = () => {
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
    return candidates.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  };

  // Fallback: record raw audio and let the backend transcribe it (needs a Gemini key).
  const startAudioRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      message.warning('This browser cannot record audio. Type your command below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickRecorderMime();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecordingAudio(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType || 'audio/webm' });
        if (blob.size === 0) {
          message.warning('No audio was captured. Try again or type your command.');
          return;
        }
        submitVoiceQuery('', blob);
      };
      mediaRecorderRef.current = recorder;
      setRecordingAudio(true);
      recorder.start();
    } catch (err: any) {
      const denied = err?.name === 'NotAllowedError' || err?.name === 'SecurityError';
      message.warning(
        denied
          ? 'Microphone access is blocked. Allow it from the lock icon in the address bar, or type below.'
          : 'No microphone found. Type your command below.',
      );
    }
  };

  const startVoiceCapture = async () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      await startAudioRecording();
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    submittedRef.current = false;
    finalTextRef.current = '';
    heardRef.current = '';
    let failedWith: string | null = null;

    const submitOnce = (text: string) => {
      const q = text.trim();
      if (!q || submittedRef.current) return;
      submittedRef.current = true;
      submitVoiceQuery(q);
    };

    rec.onresult = (evt: any) => {
      let finalText = '';
      let interim = '';
      for (let i = 0; i < evt.results.length; i++) {
        const r = evt.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      finalTextRef.current = finalText || finalTextRef.current;
      heardRef.current = (finalText + interim).trim();
      setTranscript(heardRef.current);
      if (finalText) {
        rec.stop();
      }
    };

    rec.onerror = (evt: any) => {
      failedWith = evt?.error || 'unknown';
    };

    rec.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      if (failedWith && failedWith !== 'aborted' && failedWith !== 'no-speech') {
        if (failedWith === 'not-allowed' || failedWith === 'service-not-allowed') {
          message.warning('Microphone access is blocked. Allow it from the lock icon in the address bar, or type below.');
        } else if (failedWith === 'audio-capture') {
          message.warning('No microphone found. Type your command below.');
        } else {
          // e.g. "network": the browser speech service is unavailable (common on Linux/Brave).
          message.info('Browser speech recognition is unavailable. Recording audio instead; tap stop when done.');
          startAudioRecording();
        }
        return;
      }
      if (failedWith === 'no-speech') {
        message.info("Didn't hear anything. Tap the mic and try again.");
        return;
      }
      // Some browsers end without marking a result final: send what we heard.
      submitOnce(finalTextRef.current || heardRef.current);
    };

    recognitionRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
      await startAudioRecording();
    }
  };

  const stopVoiceCapture = () => {
    if (listening) {
      // stop() (not abort) so the recognizer still delivers what it heard.
      recognitionRef.current?.stop();
    }
    if (recordingAudio && mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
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
                <Button size="small" icon={<Volume2 className="w-3.5 h-3.5" />} onClick={() => speak(h.reply)}>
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
