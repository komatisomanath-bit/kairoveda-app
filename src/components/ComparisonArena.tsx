import React, { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Trophy,
  ThumbsUp,
  CheckCircle2,
  Clock,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import type { DualVideoComparison } from '../types';
import { VideoPlayerCard } from './VideoPlayerCard';

interface ComparisonArenaProps {
  comparison: DualVideoComparison;
  onVote: (comparisonId: string, side: 'baseline' | 'frontier') => void;
  onGenerateNew?: (question: string) => Promise<void>;
  isGenerating?: boolean;
  onSimulateArchive?: (comparisonId: string) => void;
  isArchivedView?: boolean;
}

export const ComparisonArena: React.FC<ComparisonArenaProps> = ({
  comparison,
  onVote,
  onGenerateNew,
  isGenerating = false,
  onSimulateArchive,
  isArchivedView = false,
}) => {
  const [questionInput, setQuestionInput] = useState('');
  const [syncCommand, setSyncCommand] = useState<{
    action: 'play' | 'pause' | 'reset';
    nonce: number;
  } | null>(null);

  const totalVotes = Math.max(1, comparison.votes.baseline + comparison.votes.frontier);
  const baselinePct = Math.round((comparison.votes.baseline / totalVotes) * 100);
  const frontierPct = 100 - baselinePct;

  const ageHours = Math.max(0, (Date.now() - comparison.createdAt) / (60 * 60 * 1000));
  const hoursRemaining = Math.max(0, 24 - ageHours);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim() || !onGenerateNew || isGenerating) return;
    const q = questionInput.trim();
    setQuestionInput('');
    await onGenerateNew(q);
  };

  return (
    <div className="space-y-8">
      {/* Quick Prompt Generator Bar (only on Home Arena) */}
      {onGenerateNew && !isArchivedView && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-neutral-200 bg-botanical-50/40 p-4 sm:p-5"
        >
          <label
            htmlFor="arena-question"
            className="block font-display text-sm font-semibold text-neutral-900 mb-2"
          >
            Generate a new Dual-Video Comparison
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="arena-question"
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Ask any science, climate, energy, or technology question..."
              className="flex-1 min-h-[46px] rounded-xl border border-neutral-300 bg-white px-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-botanical-700/25 focus:border-botanical-700"
            />
            <button
              type="submit"
              disabled={isGenerating || !questionInput.trim()}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-botanical-900 text-white text-sm font-medium hover:bg-botanical-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Dual Videos...</span>
                </>
              ) : (
                <>
                  <span>Compare Videos</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Active Comparison Header + Sync Playback Toolbar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-neutral-200">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
            <span className="font-medium text-botanical-800">{comparison.category}</span>
            <span aria-hidden="true">·</span>
            <span>
              {isArchivedView
                ? `Archived (${Math.floor(ageHours)}h old)`
                : `${hoursRemaining.toFixed(1)}h left in Home (24h)`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">Source: {comparison.source}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 [text-wrap:balance]">
            {comparison.title}
          </h2>
          <p className="text-sm text-neutral-600 max-w-3xl">{comparison.question}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSyncCommand({ action: 'play', nonce: Date.now() })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-botanical-900 text-white text-xs font-medium hover:bg-botanical-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" fill="currentColor" />
            <span>Play Both</span>
          </button>
          <button
            type="button"
            onClick={() => setSyncCommand({ action: 'pause', nonce: Date.now() })}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-neutral-200 bg-white text-neutral-800 text-xs font-medium hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5" />
            <span>Pause</span>
          </button>
          <button
            type="button"
            onClick={() => setSyncCommand({ action: 'reset', nonce: Date.now() })}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-neutral-200 bg-white text-neutral-700 text-xs font-medium hover:bg-neutral-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          {onSimulateArchive && !isArchivedView && (
            <button
              type="button"
              onClick={() => onSimulateArchive(comparison.id)}
              title="Move this item past the 24-hour window to test Auto-Archive"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-neutral-200 bg-white text-neutral-600 text-xs font-medium hover:text-botanical-900 hover:border-botanical-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Move to Archive</span>
            </button>
          )}
        </div>
      </div>

      {/* Side-by-Side Dual Video Players */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <VideoPlayerCard
          deck={comparison.baselineVideo}
          variant="baseline"
          questionTitle={comparison.title}
          syncCommand={syncCommand}
        />
        <VideoPlayerCard
          deck={comparison.frontierVideo}
          variant="frontier"
          questionTitle={comparison.title}
          syncCommand={syncCommand}
        />
      </div>

      {/* Automated Verdict Banner */}
      <div className="rounded-2xl border border-botanical-200 bg-botanical-50/70 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-botanical-800">
              <Trophy className="w-4 h-4 shrink-0" />
              <span>Automated Verdict · Which One is Greater?</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-950">
              {comparison.scoreboard.verdictHeadline}
            </h3>
            <p className="text-sm text-neutral-700 leading-relaxed max-w-3xl">
              {comparison.scoreboard.verdictSummary}
            </p>
          </div>
          <div className="flex items-center gap-6 shrink-0 pt-2 sm:pt-0 sm:pl-6 sm:border-l border-botanical-200">
            <div>
              <p className="text-xs text-neutral-500">ChatGPT Baseline</p>
              <p className="font-mono text-2xl font-bold text-neutral-800 tabular-nums">
                {comparison.scoreboard.baselineTotal}
                <span className="text-sm font-normal text-neutral-400">/100</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-botanical-800 font-medium">Multi-AI Frontier</p>
              <p className="font-mono text-2xl font-bold text-botanical-900 tabular-nums">
                {comparison.scoreboard.frontierTotal}
                <span className="text-sm font-normal text-botanical-600">/100</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Automated Scoreboard Breakdown + Community User Voting */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Rubric Table */}
        <div className="lg:col-span-8 rounded-2xl border border-neutral-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-neutral-900">
              Which One is Greater? Scoreboard
            </h3>
            <span className="text-xs text-neutral-500 font-mono tabular-nums">
              4 Evaluation Criteria
            </span>
          </div>
          <div className="divide-y divide-neutral-100">
            {comparison.scoreboard.criteria.map((row) => (
              <div key={row.name} className="p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium text-sm text-neutral-900">{row.name}</span>
                  <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
                    <span className="text-neutral-500">Baseline {row.baselineScore}</span>
                    <span className="font-semibold text-botanical-900">
                      Multi-AI {row.frontierScore}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-neutral-400 transition-all duration-300"
                      style={{ width: `${Math.min(100, row.baselineScore)}%` }}
                    />
                  </div>
                  <div className="h-2 rounded-full bg-botanical-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-botanical-800 transition-all duration-300"
                      style={{ width: `${Math.min(100, row.frontierScore)}%` }}
                    />
                  </div>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">{row.rationale}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Personal Verdict Panel */}
        <div className="lg:col-span-4 rounded-2xl border border-neutral-200 bg-white p-5 space-y-5">
          <div>
            <h3 className="font-display text-base font-bold text-neutral-900">
              Your Personal Verdict
            </h3>
            <p className="text-xs text-neutral-500 mt-1">
              Record which video won this comparison in your private archive.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onVote(comparison.id, 'frontier')}
              className={`w-full min-h-[48px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                comparison.votes.userVote === 'frontier'
                  ? 'border-botanical-800 bg-botanical-900 text-white'
                  : 'border-botanical-200 bg-botanical-50/50 text-botanical-950 hover:bg-botanical-100/70'
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                {comparison.votes.userVote === 'frontier' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <ThumbsUp className="w-4 h-4 shrink-0" />
                )}
                <span>Multi-AI Frontier</span>
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {comparison.votes.userVote === 'frontier' ? 'Selected' : 'Pick Winner'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onVote(comparison.id, 'baseline')}
              className={`w-full min-h-[48px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                comparison.votes.userVote === 'baseline'
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                {comparison.votes.userVote === 'baseline' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <ThumbsUp className="w-4 h-4 shrink-0" />
                )}
                <span>ChatGPT Baseline</span>
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {comparison.votes.userVote === 'baseline' ? 'Selected' : 'Pick Winner'}
              </span>
            </button>
          </div>

          {/* Automated vs Personal Alignment Summary */}
          <div className="space-y-2 pt-2 border-t border-neutral-100">
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-neutral-100">
              <div
                className="bg-botanical-800 transition-all duration-300"
                style={{ width: `${frontierPct}%` }}
              />
              <div
                className="bg-neutral-400 transition-all duration-300"
                style={{ width: `${baselinePct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-neutral-500 font-mono tabular-nums">
              <span>Multi-AI {frontierPct}%</span>
              <span>Private Log</span>
              <span>Baseline {baselinePct}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
