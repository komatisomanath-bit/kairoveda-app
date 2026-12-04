import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  PhoneCall,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  Send,
  Film,
  Loader2,
} from 'lucide-react';
import type { VoiceTranscriptEntry } from '../types';
import { KairoVedaLogo } from './KairoVedaLogo';

interface LiveVoiceViewProps {
  onTurnIntoDualVideos: (question: string, contextText: string, source: 'voice') => Promise<void>;
  isGeneratingVideo: boolean;
}

type CallStatus = 'idle' | 'connecting' | 'live' | 'error';
type VoiceMode = 'live-api' | 'speech-turn';

function float32ToBase64Pcm16(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

export const LiveVoiceView: React.FC<LiveVoiceViewProps> = ({
  onTurnIntoDualVideos,
  isGeneratingVideo,
}) => {
  const [status, setStatus] = useState<CallStatus>('idle');
  const [voiceMode, setVoiceMode] = useState<VoiceMode>('live-api');
  const [isMuted, setIsMuted] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [transcript, setTranscript] = useState<VoiceTranscriptEntry[]>([]);
  const [quickSpeakText, setQuickSpeakText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const isMutedRef = useRef<boolean>(false);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recognitionRef = useRef<unknown>(null);
  const transcriptRef = useRef<VoiceTranscriptEntry[]>([]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  // Call duration timer
  useEffect(() => {
    if (status !== 'live') {
      setElapsedSec(0);
      return;
    }
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Real-time audio waveform visualizer on <canvas>
  useEffect(() => {
    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const canvas = waveCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const barCount = 36;
      const gap = 6;
      const barW = Math.floor((width - gap * (barCount - 1)) / barCount);

      let freqData: Uint8Array<ArrayBuffer> | null = null;
      if (analyserRef.current && status === 'live' && !isMutedRef.current) {
        freqData = new Uint8Array(new ArrayBuffer(analyserRef.current.frequencyBinCount));
        analyserRef.current.getByteFrequencyData(freqData);
      }

      phase += 0.08;
      for (let i = 0; i < barCount; i++) {
        let amp = 0.08;
        if (status === 'live') {
          if (isAgentSpeaking) {
            amp = 0.25 + 0.55 * Math.abs(Math.sin(phase + i * 0.35));
          } else if (freqData && !isMutedRef.current) {
            const idx = Math.floor((i / barCount) * (freqData.length * 0.5));
            amp = Math.max(0.1, freqData[idx] / 255);
          } else {
            amp = 0.12 + 0.05 * Math.sin(phase * 0.6 + i * 0.4);
          }
        }
        const h = Math.max(6, Math.round(amp * (height - 16)));
        const x = i * (barW + gap);
        const y = Math.round((height - h) / 2);

        ctx.fillStyle =
          status === 'live'
            ? isAgentSpeaking
              ? '#14532d'
              : isMutedRef.current
              ? '#9ca3af'
              : '#246a46'
            : '#d1d5db';
        ctx.beginPath();
        ctx.roundRect(x, y, barW, h, 3);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [status, isAgentSpeaking]);

  const stopOutputPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
    setIsAgentSpeaking(false);
  }, []);

  const appendTranscript = useCallback((speaker: 'user' | 'agent', text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker && Date.now() - last.timestamp < 4500) {
        return [
          ...prev.slice(0, -1),
          {
            ...last,
            text: `${last.text} ${clean}`.replace(/\s+/g, ' ').trim(),
            timestamp: Date.now(),
          },
        ];
      }
      return [
        ...prev,
        {
          id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speaker,
          text: clean,
          timestamp: Date.now(),
        },
      ];
    });
  }, []);

  const endCall = useCallback(() => {
    stopOutputPlayback();

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        (recognitionRef.current as { stop: () => void }).stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    analyserRef.current = null;

    setStatus('idle');
    setIsMuted(false);
    setIsAgentSpeaking(false);
  }, [stopOutputPlayback]);

  useEffect(() => {
    return () => {
      endCall();
    };
  }, [endCall]);

  // Fallback turn-based speech-to-text + Gemini TTS
  const runSpeechTurn = useCallback(
    async (spokenText: string) => {
      const clean = spokenText.trim();
      if (!clean) return;
      appendTranscript('user', clean);

      try {
        const resp = await fetch('/api/voice-turn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            history: transcriptRef.current.map((t) => ({
              speaker: t.speaker,
              text: t.text,
            })),
            transcript: clean,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Voice response failed.');

        appendTranscript('agent', data.replyText);

        if (data.audioBase64) {
          setIsAgentSpeaking(true);
          const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
          audio.onended = () => setIsAgentSpeaking(false);
          audio.onerror = () => setIsAgentSpeaking(false);
          await audio.play().catch(() => setIsAgentSpeaking(false));
        } else if ('speechSynthesis' in window) {
          setIsAgentSpeaking(true);
          const utter = new SpeechSynthesisUtterance(data.replyText);
          utter.onend = () => setIsAgentSpeaking(false);
          window.speechSynthesis.speak(utter);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Voice turn failed.');
      }
    },
    [appendTranscript]
  );

  const startSpeechRecognitionFallback = useCallback(async () => {
    setVoiceMode('speech-turn');
    setErrorMsg(null);
    setStatus('live');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      inputCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      analyserRef.current = analyser;
    } catch {
      // Allow text-assisted speech mode if mic denied
    }

    const SpeechRecCtor =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown })
        .webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      setErrorMsg(
        'Browser speech recognition is unavailable here. Use the live voice input box below to speak with KairoVeda Agent.'
      );
      return;
    }

    const rec = new SpeechRecCtor() as {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      onresult: (ev: {
        resultIndex: number;
        results: { length: number; [k: number]: { isFinal: boolean; 0: { transcript: string } } };
      }) => void;
      onend: () => void;
      start: () => void;
    };
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      if (isMutedRef.current) return;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          const spoken = event.results[i][0].transcript;
          runSpeechTurn(spoken);
        }
      }
    };
    rec.onend = () => {
      if (recognitionRef.current === rec) {
        try {
          rec.start();
        } catch {
          // Ignore restart race
        }
      }
    };
    recognitionRef.current = rec;
    rec.start();
  }, [runSpeechTurn]);

  const startCall = async () => {
    if (status === 'connecting' || status === 'live') return;
    setErrorMsg(null);
    setStatus('connecting');

    if (voiceMode === 'speech-turn') {
      await startSpeechRecognitionFallback();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const source = inputCtx.createMediaStreamSource(stream);
      const analyser = inputCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      analyserRef.current = analyser;

      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${wsProtocol}//${window.location.host}/ws/live-voice`);
      wsRef.current = ws;

      ws.onopen = () => {
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;
        source.connect(processor);
        processor.connect(inputCtx.destination);

        processor.onaudioprocess = (ev) => {
          if (isMutedRef.current) return;
          if (ws.readyState !== WebSocket.OPEN) return;
          const samples = ev.inputBuffer.getChannelData(0);
          const base64 = float32ToBase64Pcm16(samples);
          ws.send(JSON.stringify({ type: 'audio', data: base64 }));
        };
        setStatus('live');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            data?: string;
            text?: string;
            message?: string;
          };

          if (msg.type === 'audio' && msg.data && outputCtxRef.current) {
            const float32 = base64Pcm16ToFloat32(msg.data);
            const buffer = outputCtxRef.current.createBuffer(1, float32.length, 24000);
            buffer.getChannelData(0).set(float32);

            const srcNode = outputCtxRef.current.createBufferSource();
            srcNode.buffer = buffer;
            srcNode.connect(outputCtxRef.current.destination);

            const now = outputCtxRef.current.currentTime;
            const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
            srcNode.start(startAt);
            nextStartTimeRef.current = startAt + buffer.duration;
            activeSourcesRef.current.push(srcNode);
            setIsAgentSpeaking(true);

            srcNode.onended = () => {
              activeSourcesRef.current = activeSourcesRef.current.filter((n) => n !== srcNode);
              if (activeSourcesRef.current.length === 0) {
                setIsAgentSpeaking(false);
              }
            };
          } else if (msg.type === 'interrupted') {
            stopOutputPlayback();
          } else if (msg.type === 'inputTranscript' && msg.text) {
            appendTranscript('user', msg.text);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            appendTranscript('agent', msg.text);
          } else if (msg.type === 'error' && msg.message) {
            setErrorMsg(msg.message);
            endCall();
          }
        } catch {
          // Ignore parse error
        }
      };

      ws.onerror = () => {
        wsRef.current = null;
        endCall();
        setErrorMsg('Live audio socket unavailable — switching to hands-free Speech Recognition mode.');
        startSpeechRecognitionFallback();
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          wsRef.current = null;
          endCall();
        }
      };
    } catch (err) {
      endCall();
      setErrorMsg(
        err instanceof Error
          ? `Microphone access needed for voice call (${err.message}). You can also use Speech Recognition mode below.`
          : 'Unable to start voice call.'
      );
      setStatus('error');
    }
  };

  const handleSendTextToCall = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickSpeakText.trim();
    if (!clean) return;
    setQuickSpeakText('');

    if (voiceMode === 'live-api' && wsRef.current?.readyState === WebSocket.OPEN) {
      appendTranscript('user', clean);
      wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
    } else {
      await runSpeechTurn(clean);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleConvertCallToVideo = async () => {
    if (transcript.length === 0 || isGeneratingVideo) return;
    const firstUser = transcript.find((t) => t.speaker === 'user')?.text || 'KairoVeda Live Voice Session';
    const fullLog = transcript
      .map((t) => `${t.speaker === 'user' ? 'User' : 'KairoVeda Agent'}: ${t.text}`)
      .join('\n');
    await onTurnIntoDualVideos(firstUser, fullLog, 'voice');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Live Call Console */}
      <section className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-6 space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-botanical-800">
              Hands-Free Two-Way Voice Agent
            </p>
            <h1 className="font-display text-2xl font-bold text-neutral-950 mt-0.5">
              Call AI Agent
            </h1>
          </div>
          <span className="font-mono text-sm font-semibold text-neutral-700 tabular-nums">
            {formatTimer(elapsedSec)}
          </span>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl">
          <button
            type="button"
            disabled={status === 'live' || status === 'connecting'}
            onClick={() => setVoiceMode('live-api')}
            className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
              voiceMode === 'live-api'
                ? 'bg-white text-botanical-950 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Gemini Live Audio
          </button>
          <button
            type="button"
            disabled={status === 'live' || status === 'connecting'}
            onClick={() => setVoiceMode('speech-turn')}
            className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
              voiceMode === 'speech-turn'
                ? 'bg-white text-botanical-950 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Speech Recognition
          </button>
        </div>

        {/* Live Waveform Container */}
        <div className="rounded-2xl border border-botanical-100 bg-botanical-50/50 p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-botanical-950">
              {status === 'live'
                ? isAgentSpeaking
                  ? 'KairoVeda Agent is speaking'
                  : isMuted
                  ? 'Microphone muted'
                  : 'Listening to your microphone'
                : status === 'connecting'
                ? 'Connecting private voice line...'
                : 'Ready to start private call'}
            </span>
            <Volume2 className="w-4 h-4 text-botanical-800" />
          </div>

          <canvas
            ref={waveCanvasRef}
            width={420}
            height={92}
            className="w-full h-[92px] block"
          />
        </div>

        {/* Call Transport Buttons */}
        <div className="grid grid-cols-3 gap-3">
          {status !== 'live' && status !== 'connecting' ? (
            <button
              type="button"
              onClick={startCall}
              className="col-span-3 min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-botanical-900 text-white text-sm font-semibold hover:bg-botanical-800 transition-colors cursor-pointer"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Start Call</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className={`col-span-1 min-h-[52px] inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  isMuted
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isMuted ? 'Unmute' : 'Mute'}</span>
              </button>

              <button
                type="button"
                onClick={endCall}
                className="col-span-2 min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors cursor-pointer"
              >
                <PhoneOff className="w-4 h-4" />
                <span>End Call</span>
              </button>
            </>
          )}
        </div>

        {errorMsg && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
            {errorMsg}
          </p>
        )}

        <p className="text-xs text-neutral-500 leading-relaxed">
          Speak naturally once connected. You can interrupt the agent at any time, mute your
          microphone, or type a prompt into the live call transcript.
        </p>
      </section>

      {/* Right: Live Call Transcript */}
      <section className="lg:col-span-7 flex flex-col rounded-2xl border border-neutral-200 bg-white overflow-hidden min-h-[500px]">
        <div className="px-5 py-4 border-b border-neutral-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-neutral-900">
              Live Call Transcript
            </h2>
            <p className="text-xs text-neutral-500">
              {transcript.length} recorded utterances
            </p>
          </div>
          {transcript.length > 0 && (
            <button
              type="button"
              disabled={isGeneratingVideo}
              onClick={handleConvertCallToVideo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-botanical-50 border border-botanical-200 text-botanical-900 text-xs font-semibold hover:bg-botanical-900 hover:text-white transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {isGeneratingVideo ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Film className="w-3.5 h-3.5" />
                  <span>Turn Call into Dual Videos</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-neutral-50/40 max-h-[420px]">
          {transcript.length === 0 ? (
            <div className="py-12 text-center space-y-2.5">
              <KairoVedaLogo className="w-11 h-11 rounded-xl mx-auto" />
              <p className="text-sm font-semibold text-neutral-800">
                Private Voice Transcript
              </p>
              <p className="text-xs font-medium text-botanical-800">
                Personal Edition • Private AI Studio
              </p>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Press Start Call to speak hands-free, or send a spoken prompt below.
              </p>
            </div>
          ) : (
            transcript.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-xl px-4 py-3 text-sm ${
                  entry.speaker === 'user'
                    ? 'bg-botanical-900 text-white ml-8'
                    : 'bg-white border border-neutral-200 text-neutral-800 mr-8'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] opacity-75 mb-1">
                  <span className="font-semibold">
                    {entry.speaker === 'user' ? 'You' : 'KairoVeda Voice Agent'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {new Date(entry.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="leading-relaxed">{entry.text}</p>
              </div>
            ))
          )}
        </div>

        {/* Text-to-Voice Fallback / Assisted Prompt Bar */}
        <form
          onSubmit={handleSendTextToCall}
          className="p-4 border-t border-neutral-200 bg-white flex items-center gap-2.5"
        >
          <input
            type="text"
            value={quickSpeakText}
            onChange={(e) => setQuickSpeakText(e.target.value)}
            placeholder="Or type a question for the voice agent to answer aloud..."
            className="flex-1 min-h-[44px] rounded-xl border border-neutral-300 px-3.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-botanical-700/25 focus:border-botanical-700"
          />
          <button
            type="submit"
            disabled={!quickSpeakText.trim()}
            className="min-h-[44px] px-4 rounded-xl bg-botanical-900 text-white text-xs font-semibold hover:bg-botanical-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Speak</span>
          </button>
        </form>
      </section>
    </div>
  );
};
