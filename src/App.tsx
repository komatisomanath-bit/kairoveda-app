import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Home,
  Archive,
  FlaskConical,
  MessageSquare,
  PhoneCall,
  Search,
  RotateCcw,
  WifiOff,
  Loader2,
} from 'lucide-react';
import type { AppTab, ChatMessage, DualVideoComparison, ResearchReport } from './types';
import { createSeedComparisons } from './data/seedComparisons';
import { ComparisonArena } from './components/ComparisonArena';
import { AgentResearcherView } from './components/AgentResearcherView';
import { AgentChatView } from './components/AgentChatView';
import { LiveVoiceView } from './components/LiveVoiceView';
import { KairoVedaLogo } from './components/KairoVedaLogo';
import { useOnlineStatus } from './hooks/usePWAInstall';

const DAY_MS = 24 * 60 * 60 * 1000;
const STORAGE_COMPARISONS = 'kairoveda_comparisons_v1';
const STORAGE_CHAT = 'kairoveda_chat_v1';
const STORAGE_RESEARCH = 'kairoveda_research_v1';

function loadStored<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw) as T;
    if (Array.isArray(parsed) && parsed.length === 0) return fallback();
    return parsed;
  } catch {
    return fallback();
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [comparisons, setComparisons] = useState<DualVideoComparison[]>(() =>
    loadStored(STORAGE_COMPARISONS, () => createSeedComparisons(Date.now()))
  );
  const [selectedHomeId, setSelectedHomeId] = useState<string | null>(null);
  const [selectedArchiveId, setSelectedArchiveId] = useState<string | null>(null);
  const [archiveSearch, setArchiveSearch] = useState('');

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CHAT);
      return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
    } catch {
      return [];
    }
  });

  const [researchReports, setResearchReports] = useState<ResearchReport[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_RESEARCH);
      return raw ? (JSON.parse(raw) as ResearchReport[]) : [];
    } catch {
      return [];
    }
  });

  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const isOnline = useOnlineStatus();

  // Persist private workspace locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPARISONS, JSON.stringify(comparisons));
    } catch {
      // Storage quota ignored
    }
  }, [comparisons]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHAT, JSON.stringify(chatMessages));
    } catch {
      // Storage quota ignored
    }
  }, [chatMessages]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RESEARCH, JSON.stringify(researchReports));
    } catch {
      // Storage quota ignored
    }
  }, [researchReports]);

  // Automatic 24-hour clock sweep every 30 seconds to auto-archive expired items
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  // Sync live 24/7 Autonomous Idea Research & ChatGPT-synced videos from server
  const syncFeedFromServer = useCallback(async () => {
    try {
      const res = await fetch('/api/feed');
      if (!res.ok) return;
      const data = (await res.json()) as {
        comparisons?: DualVideoComparison[];
        researchReports?: ResearchReport[];
      };
      if (Array.isArray(data.comparisons) && data.comparisons.length > 0) {
        setComparisons((prev) => {
          const seen = new Set(data.comparisons!.map((c) => c.id));
          const merged = [...data.comparisons!, ...prev.filter((p) => !seen.has(p.id))];
          return merged.slice(0, 80);
        });
      }
      if (Array.isArray(data.researchReports) && data.researchReports.length > 0) {
        setResearchReports((prev) => {
          const seen = new Set(data.researchReports!.map((r) => r.id));
          const merged = [...data.researchReports!, ...prev.filter((p) => !seen.has(p.id))];
          return merged.slice(0, 80);
        });
      }
    } catch {
      // Offline / background ignore
    }
  }, []);

  useEffect(() => {
    void syncFeedFromServer();
    const feedTimer = window.setInterval(() => {
      void syncFeedFromServer();
    }, 15_000);
    return () => window.clearInterval(feedTimer);
  }, [syncFeedFromServer]);

  const handleRunAutoResearchNow = useCallback(async () => {
    setIsGeneratingVideo(true);
    try {
      const res = await fetch('/api/auto-research/run', { method: 'POST' });
      if (res.ok) {
        await syncFeedFromServer();
      }
    } finally {
      setIsGeneratingVideo(false);
    }
  }, [syncFeedFromServer]);

  // Partition comparisons dynamically: < 24h in Home (24h), >= 24h in After 24h Archive
  const homeComparisons = useMemo(
    () =>
      comparisons
        .filter((c) => nowMs - c.createdAt < DAY_MS)
        .sort((a, b) => b.createdAt - a.createdAt),
    [comparisons, nowMs]
  );

  const archiveComparisons = useMemo(() => {
    const q = archiveSearch.trim().toLowerCase();
    return comparisons
      .filter((c) => nowMs - c.createdAt >= DAY_MS)
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.question.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [comparisons, nowMs, archiveSearch]);

  const activeHomeComparison =
    homeComparisons.find((c) => c.id === selectedHomeId) ?? homeComparisons[0] ?? null;

  const activeArchiveComparison =
    archiveComparisons.find((c) => c.id === selectedArchiveId) ?? archiveComparisons[0] ?? null;

  // Generate Dual-Video Comparison from Arena, Chat, Researcher, or Voice
  const handleGenerateDualVideo = useCallback(
    async (
      question: string,
      contextText = '',
      source: 'arena' | 'chat' | 'researcher' | 'voice' = 'arena'
    ) => {
      if (!question.trim() || isGeneratingVideo) return;
      setIsGeneratingVideo(true);
      setGlobalError(null);

      try {
        const resp = await fetch('/api/dual-video', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: question.trim(), contextText, source }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || 'Unable to generate dual-video comparison.');
        }
        const created = data as DualVideoComparison;
        setComparisons((prev) => [created, ...prev]);
        setSelectedHomeId(created.id);
        setNowMs(Date.now());
        setActiveTab('home');
      } catch (err) {
        setGlobalError(
          err instanceof Error ? err.message : 'Failed to generate dual videos.'
        );
      } finally {
        setIsGeneratingVideo(false);
      }
    },
    [isGeneratingVideo]
  );

  // Personal Verdict Handler
  const handleVote = useCallback((comparisonId: string, side: 'baseline' | 'frontier') => {
    setComparisons((prev) =>
      prev.map((item) => {
        if (item.id !== comparisonId) return item;
        const previousVote = item.votes.userVote;
        if (previousVote === side) return item;

        let baseline = item.votes.baseline;
        let frontier = item.votes.frontier;
        if (previousVote === 'baseline') baseline = Math.max(0, baseline - 1);
        if (previousVote === 'frontier') frontier = Math.max(0, frontier - 1);
        if (side === 'baseline') baseline += 1;
        else frontier += 1;

        return {
          ...item,
          votes: { baseline, frontier, userVote: side },
        };
      })
    );
  }, []);

  // Move item past 24h threshold immediately
  const handleMoveToArchive = useCallback((comparisonId: string) => {
    setComparisons((prev) =>
      prev.map((item) =>
        item.id === comparisonId
          ? { ...item, createdAt: Date.now() - 25 * 60 * 60 * 1000 }
          : item
      )
    );
    setSelectedArchiveId(comparisonId);
    setNowMs(Date.now());
  }, []);

  const handleRestoreToHome = useCallback((comparisonId: string) => {
    setComparisons((prev) =>
      prev.map((item) =>
        item.id === comparisonId ? { ...item, createdAt: Date.now() } : item
      )
    );
    setSelectedHomeId(comparisonId);
    setNowMs(Date.now());
    setActiveTab('home');
  }, []);

  const navItems: {
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: 'home',
      label: 'Home (24h)',
      shortLabel: 'Home 24h',
      icon: Home,
      count: homeComparisons.length,
    },
    {
      id: 'archive',
      label: 'After 24h Archive',
      shortLabel: 'Archive',
      icon: Archive,
      count: archiveComparisons.length,
    },
    {
      id: 'researcher',
      label: 'Agent Researcher',
      shortLabel: 'Research',
      icon: FlaskConical,
    },
    {
      id: 'chat',
      label: 'Agent Chat',
      shortLabel: 'Chat',
      icon: MessageSquare,
    },
    {
      id: 'voice',
      label: 'Call AI Agent',
      shortLabel: 'Call',
      icon: PhoneCall,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-botanical-700 rounded-lg"
          >
            <KairoVedaLogo className="w-8 h-8 rounded-lg shrink-0" />
            <span className="font-display text-lg font-extrabold tracking-tight text-botanical-950">
              KairoVeda
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-botanical-900 font-semibold'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  <span>{item.label}</span>
                  {typeof item.count === 'number' && (
                    <span className="ml-1.5 font-mono text-xs text-neutral-400 tabular-nums">
                      {item.count}
                    </span>
                  )}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[13px] h-0.5 bg-botanical-900" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-14 space-y-6">
        {/* Global Generating / Error Notice */}
        {isGeneratingVideo && (
          <div className="rounded-2xl border border-botanical-200 bg-botanical-50 px-5 py-4 flex items-center gap-3 text-sm text-botanical-950">
            <Loader2 className="w-4 h-4 animate-spin text-botanical-800 shrink-0" />
            <span>
              Generating side-by-side ChatGPT Baseline Video and Multi-AI Frontier Research Video
              with automated scoreboard...
            </span>
          </div>
        )}

        {globalError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 flex items-center justify-between gap-4 text-sm text-red-800">
            <span>{globalError}</span>
            <button
              type="button"
              onClick={() => setGlobalError(null)}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: HOME (24h) */}
        {activeTab === 'home' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-botanical-800">
                  Personal Edition • 24/7 Autonomous Idea Researcher &amp; Problem-Solver · Home (24h)
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-neutral-950 [text-wrap:balance]">
                  Dual-Video Comparison Arena
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isGeneratingVideo}
                  onClick={() => void handleRunAutoResearchNow()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-botanical-800 hover:bg-botanical-900 disabled:opacity-50 text-white text-xs font-semibold px-3.5 py-2 transition cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>{isGeneratingVideo ? 'Solving...' : 'Solve Next Problem Now (24/7)'}</span>
                </button>
                <p className="text-xs text-neutral-500 font-mono tabular-nums">
                  {homeComparisons.length} active in 24h · {archiveComparisons.length} archived
                </p>
              </div>
            </div>

            {/* Active 24h Comparison Switcher */}
            {homeComparisons.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {homeComparisons.map((item) => {
                  const selected = activeHomeComparison?.id === item.id;
                  const hrsAgo = Math.max(
                    0,
                    (nowMs - item.createdAt) / (60 * 60 * 1000)
                  );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedHomeId(item.id)}
                      className={`text-left rounded-2xl border p-4 transition-colors cursor-pointer space-y-2 ${
                        selected
                          ? 'border-botanical-800 bg-botanical-50/60'
                          : 'border-neutral-200 bg-white hover:border-botanical-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                        <span className="font-medium text-botanical-800 truncate">
                          {item.category}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {hrsAgo < 1 ? 'Just now' : `${Math.floor(hrsAgo)}h ago`}
                        </span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-neutral-950 line-clamp-2">
                        {item.title}
                      </h3>
                      <div className="flex items-center justify-between text-xs font-mono text-neutral-600 tabular-nums pt-1 border-t border-neutral-100">
                        <span>Baseline {item.scoreboard.baselineTotal}</span>
                        <span className="font-semibold text-botanical-900">
                          Multi-AI {item.scoreboard.frontierTotal}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {activeHomeComparison ? (
              <ComparisonArena
                comparison={activeHomeComparison}
                onVote={handleVote}
                onGenerateNew={(q) => handleGenerateDualVideo(q, '', 'arena')}
                isGenerating={isGeneratingVideo}
                onSimulateArchive={handleMoveToArchive}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/50 p-10 text-center space-y-4">
                <KairoVedaLogo className="w-12 h-12 rounded-xl mx-auto" />
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold text-neutral-900">
                    No comparisons created in the last 24 hours
                  </h2>
                  <p className="text-xs font-medium text-botanical-800">
                    KairoVeda · Personal Edition • Private AI Studio
                  </p>
                </div>
                <p className="text-sm text-neutral-600 max-w-md mx-auto">
                  All older items have automatically moved to After 24h Archive. Generate a fresh
                  Dual-Video Comparison or review your private archive.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleGenerateDualVideo(
                        'How do solid-state sodium batteries compare to LFP for home solar microgrids?',
                        '',
                        'arena'
                      )
                    }
                    className="min-h-[44px] px-5 rounded-xl bg-botanical-900 text-white text-sm font-medium hover:bg-botanical-800 cursor-pointer"
                  >
                    Generate Sample Comparison
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('archive')}
                    className="min-h-[44px] px-5 rounded-xl border border-neutral-300 bg-white text-neutral-800 text-sm font-medium hover:bg-neutral-50 cursor-pointer"
                  >
                    Open After 24h Archive
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AFTER 24h ARCHIVE */}
        {activeTab === 'archive' && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-botanical-800">
                  Personal Edition • Private Archive · Items Older Than 24 Hours
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-neutral-950">
                  After 24h Archive
                </h1>
              </div>

              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={archiveSearch}
                  onChange={(e) => setArchiveSearch(e.target.value)}
                  placeholder="Filter archived comparisons..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-botanical-700/25 focus:border-botanical-700"
                />
              </div>
            </div>

            {archiveComparisons.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {archiveComparisons.map((item) => {
                    const selected = activeArchiveComparison?.id === item.id;
                    const hrsOld = Math.floor((nowMs - item.createdAt) / (60 * 60 * 1000));
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border p-4 transition-colors space-y-3 ${
                          selected
                            ? 'border-botanical-800 bg-botanical-50/50'
                            : 'border-neutral-200 bg-white hover:border-botanical-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedArchiveId(item.id)}
                          className="w-full text-left space-y-1.5 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                            <span className="font-medium text-botanical-800 truncate">
                              {item.category}
                            </span>
                            <span className="font-mono tabular-nums shrink-0">
                              {hrsOld}h ago
                            </span>
                          </div>
                          <h3 className="font-display text-sm font-bold text-neutral-950 line-clamp-2">
                            {item.title}
                          </h3>
                        </button>
                        <div className="flex items-center justify-between pt-2 border-t border-neutral-100 text-xs">
                          <span className="font-mono text-botanical-900 font-semibold tabular-nums">
                            Multi-AI {item.scoreboard.frontierTotal} vs{' '}
                            {item.scoreboard.baselineTotal}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRestoreToHome(item.id)}
                            className="inline-flex items-center gap-1 text-neutral-600 hover:text-botanical-900 font-medium cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Refresh to 24h</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {activeArchiveComparison && (
                  <ComparisonArena
                    comparison={activeArchiveComparison}
                    onVote={handleVote}
                    isArchivedView
                  />
                )}
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/50 p-10 text-center space-y-3">
                <KairoVedaLogo className="w-11 h-11 rounded-xl mx-auto" />
                <div className="space-y-1">
                  <h2 className="font-display text-base font-bold text-neutral-900">
                    No matching archived items
                  </h2>
                  <p className="text-xs font-medium text-botanical-800">
                    Personal Edition • Private AI Studio
                  </p>
                </div>
                <p className="text-sm text-neutral-500 max-w-md mx-auto">
                  Comparisons older than 24 hours appear here automatically. Clear your search
                  filter or archive an active item from Home (24h).
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DEEP MULTI-AI AGENT RESEARCHER */}
        {activeTab === 'researcher' && (
          <AgentResearcherView
            reports={researchReports}
            onAddReport={(rep) => setResearchReports((prev) => [rep, ...prev])}
            onTurnIntoDualVideos={handleGenerateDualVideo}
            isGeneratingVideo={isGeneratingVideo}
          />
        )}

        {/* TAB 4: INTERACTIVE AGENT CHAT */}
        {activeTab === 'chat' && (
          <AgentChatView
            messages={chatMessages}
            onUpdateMessages={setChatMessages}
            onTurnIntoDualVideos={handleGenerateDualVideo}
            isGeneratingVideo={isGeneratingVideo}
          />
        )}

        {/* TAB 5: LIVE VOICE CALLER */}
        {activeTab === 'voice' && (
          <LiveVoiceView
            onTurnIntoDualVideos={handleGenerateDualVideo}
            isGeneratingVideo={isGeneratingVideo}
          />
        )}
      </main>

      {/* Quiet Editorial Footer (Desktop) */}
      <footer className="hidden md:block border-t border-neutral-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-6 text-xs text-neutral-500">
          <span>KairoVeda · Personal Edition • Private AI Studio</span>
          <span>Private Local Workspace</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone, <=15% Mobile Sticky Cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200 pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-[60px]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-botanical-900' : 'text-neutral-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Offline Mode · Viewing local KairoVeda studio data</span>
        </div>
      )}
    </div>
  );
}
