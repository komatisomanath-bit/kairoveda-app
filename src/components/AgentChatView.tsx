import React, { useState, useRef, useEffect } from 'react';
import { Send, Film, RotateCcw, Loader2, ArrowUpRight } from 'lucide-react';
import type { ChatMessage } from '../types';
import { KairoVedaLogo } from './KairoVedaLogo';

interface AgentChatViewProps {
  messages: ChatMessage[];
  onUpdateMessages: (next: ChatMessage[]) => void;
  onTurnIntoDualVideos: (question: string, contextText: string, source: 'chat') => Promise<void>;
  isGeneratingVideo: boolean;
}

const QUICK_FOLLOWUPS = [
  'Compare passive geothermal cooling vs heat-pump microgrids for residential districts',
  'How does biochar soil amendment affect crop nitrogen retention over 5 years?',
  'Explain solid-state electrolyte dendrite suppression in plain engineering terms',
];

export const AgentChatView: React.FC<AgentChatViewProps> = ({
  messages,
  onUpdateMessages,
  onTurnIntoDualVideos,
  isGeneratingVideo,
}) => {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [convertingMsgId, setConvertingMsgId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isSending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: Date.now(),
    };

    const updated = [...messages, userMsg];
    onUpdateMessages(updated);
    setInput('');
    setIsSending(true);

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          message: clean,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to get reply from KairoVeda Agent.');
      }

      const modelMsg: ChatMessage = {
        id: `msg_m_${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestamp: Date.now(),
        suggestedVideoTopic: data.suggestedVideoTopic || clean,
      };
      onUpdateMessages([...updated, modelMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Gemini Agent.');
    } finally {
      setIsSending(false);
    }
  };

  const handleTurnIntoVideo = async (msg: ChatMessage, msgIndex: number) => {
    if (isGeneratingVideo) return;
    setConvertingMsgId(msg.id);
    const precedingUser = [...messages.slice(0, msgIndex)]
      .reverse()
      .find((m) => m.role === 'user');
    const topic = msg.suggestedVideoTopic || precedingUser?.text || msg.text.slice(0, 110);
    try {
      await onTurnIntoDualVideos(topic, msg.text, 'chat');
    } finally {
      setConvertingMsgId(null);
    }
  };

  return (
    <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white overflow-hidden min-h-[68vh]">
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-neutral-100">
        <div>
          <h1 className="font-display text-lg font-bold text-neutral-950">
            Interactive Agent Chat
          </h1>
          <p className="text-xs text-neutral-500">
            Multi-turn Gemini advisor · Turn any reply into a side-by-side Dual-Video Comparison
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => onUpdateMessages([])}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-neutral-200 text-xs font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Thread</span>
          </button>
        )}
      </div>

      {/* Scrollable Conversation Area */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-6 bg-neutral-50/40">
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto py-8 space-y-6">
            <div className="space-y-2 text-center">
              <KairoVedaLogo className="w-12 h-12 rounded-xl mx-auto mb-3" />
              <h2 className="font-display text-xl font-bold text-neutral-900">
                Ask KairoVeda Agent Anything
              </h2>
              <p className="text-xs font-medium text-botanical-800">
                Personal Edition • Private AI Studio
              </p>
              <p className="text-sm text-neutral-600">
                Explore follow-up questions in your private thread, then click{' '}
                <strong className="text-botanical-900">Turn into Dual Videos</strong> on any
                response to benchmark ChatGPT Baseline vs Multi-AI Frontier Research.
              </p>
            </div>
            <div className="space-y-2.5">
              {QUICK_FOLLOWUPS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="w-full flex items-center justify-between gap-3 text-left px-4 py-3.5 rounded-xl border border-neutral-200 bg-white hover:border-botanical-300 hover:bg-botanical-50/40 text-sm text-neutral-800 transition-colors cursor-pointer"
                >
                  <span>{prompt}</span>
                  <ArrowUpRight className="w-4 h-4 text-botanical-700 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-5">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-4 sm:px-5 py-3.5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-botanical-900 text-white'
                        : 'bg-white border border-neutral-200 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 mb-1.5 text-[11px] opacity-75">
                      <span className="font-semibold">
                        {isUser ? 'You' : 'KairoVeda Agent'}
                      </span>
                      <span className="font-mono tabular-nums">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="whitespace-pre-wrap break-words">{msg.text}</div>

                    {!isUser && (
                      <div className="mt-4 pt-3 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-neutral-500">
                          Ready for private dual-video comparison
                        </span>
                        <button
                          type="button"
                          disabled={isGeneratingVideo}
                          onClick={() => handleTurnIntoVideo(msg, idx)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-botanical-50 border border-botanical-200 text-botanical-900 text-xs font-semibold hover:bg-botanical-900 hover:text-white transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          {convertingMsgId === msg.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Creating Dual Videos...</span>
                            </>
                          ) : (
                            <>
                              <Film className="w-3.5 h-3.5" />
                              <span>Turn into Dual Videos</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex items-start">
                <div className="rounded-2xl border border-neutral-200 bg-white px-5 py-3.5 text-sm text-neutral-600 inline-flex items-center gap-2.5">
                  <Loader2 className="w-4 h-4 animate-spin text-botanical-800" />
                  <span>KairoVeda Agent is drafting a response...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {error && (
        <div className="px-5 py-2.5 bg-red-50 border-t border-red-200 text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Composer Footer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-4 bg-white border-t border-neutral-200 flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question or follow up on the previous answer..."
          className="flex-1 min-h-[46px] rounded-xl border border-neutral-300 px-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-botanical-700/25 focus:border-botanical-700"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-botanical-900 text-white text-sm font-medium hover:bg-botanical-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};
