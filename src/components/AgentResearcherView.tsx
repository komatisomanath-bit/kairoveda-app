import React, { useState } from 'react';
import {
  Search,
  FlaskConical,
  ExternalLink,
  Film,
  Loader2,
  CheckCircle2,
  BookOpen,
  Scale,
  Atom,
  ShieldCheck,
  Download,
} from 'lucide-react';
import type { ResearchReport } from '../types';
import { KairoVedaLogo } from './KairoVedaLogo';

interface AgentResearcherViewProps {
  reports: ResearchReport[];
  onAddReport: (report: ResearchReport) => void;
  onTurnIntoDualVideos: (question: string, contextText: string, source: 'researcher') => Promise<void>;
  isGeneratingVideo: boolean;
}

const STARTER_QUERIES = [
  'How do perovskite-silicon tandem solar cells overcome moisture-induced phase degradation?',
  'Evaluate electrochemical direct ocean carbon capture vs land-based direct air capture on kWh per ton CO2',
  'Design a verifiable lab protocol for self-healing Bacillus spore bio-concrete crack closure',
  'Compare solid-state lithium-metal vs silicon-anode batteries for 1,000-cycle EV fast charging',
];

const RESEARCH_SKILLS = [
  { id: 'fp', label: 'First-Principles Science & Governing Laws' },
  { id: 'mp', label: 'Multi-Perspective Consensus Cross-Check' },
  { id: 'pr', label: 'Verifiable Lab / Technical Protocol Design' },
  { id: 'cg', label: 'Live Citation Grounding via Google Search' },
  { id: 'sr', label: 'Structured Quantitative Scoring Rubric' },
];

export const AgentResearcherView: React.FC<AgentResearcherViewProps> = ({
  reports,
  onAddReport,
  onTurnIntoDualVideos,
  isGeneratingVideo,
}) => {
  const [query, setQuery] = useState('');
  const [activeReportId, setActiveReportId] = useState<string | null>(reports[0]?.id ?? null);
  const [isResearching, setIsResearching] = useState(false);
  const [activeSkillStep, setActiveSkillStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const activeReport =
    reports.find((r) => r.id === activeReportId) ?? reports[0] ?? null;

  const runResearch = async (topic: string) => {
    const clean = topic.trim();
    if (!clean || isResearching) return;

    setIsResearching(true);
    setError(null);
    setActiveSkillStep(0);

    const stepTimer = window.setInterval(() => {
      setActiveSkillStep((prev) => Math.min(RESEARCH_SKILLS.length - 1, prev + 1));
    }, 1400);

    try {
      const resp = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Research request failed.');
      }
      onAddReport(data as ResearchReport);
      setActiveReportId(data.id);
      setQuery('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete deep research.');
    } finally {
      window.clearInterval(stepTimer);
      setIsResearching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runResearch(query);
  };

  const handleDownloadReport = (report: ResearchReport) => {
    const lines = [
      `# KairoVeda Deep Research Report`,
      `Personal Edition • Private AI Studio`,
      ``,
      `## Query`,
      report.query,
      ``,
      `Generated: ${new Date(report.createdAt).toLocaleString()}`,
      `Overall Rubric Score: ${report.scoringRubric.overallScore}/100`,
      ``,
      `## Executive Summary`,
      report.executiveSummary,
      ``,
      `## 01. First-Principles Science`,
      report.firstPrinciples.coreMechanism,
      ``,
      `### Governing Equations & Laws`,
      ...report.firstPrinciples.governingEquationsOrLaws.map((eq) => `- ${eq}`),
      ``,
      `### Controlling Variables`,
      report.firstPrinciples.keyVariables.join(', '),
      ``,
      `## 02. Multi-Perspective Consensus`,
      report.multiPerspectiveConsensus.consensusStatement,
      ``,
      ...report.multiPerspectiveConsensus.perspectives.map(
        (p) => `- **${p.viewpoint}** (${p.evidenceStrength}): ${p.stance}`
      ),
      ``,
      `## 03. Verifiable Lab & Technical Protocol`,
      `**Objective:** ${report.verifiableProtocol.objective}`,
      ``,
      `**Materials & Instruments:** ${report.verifiableProtocol.materialsAndTools.join(', ')}`,
      ``,
      ...report.verifiableProtocol.steps.map(
        (s) => `${s.stepNumber}. ${s.action} — *Verification:* ${s.verificationCheck}`
      ),
      ``,
      `**Controls & Safety:** ${report.verifiableProtocol.safetyAndControls}`,
      ``,
      `## 04. Structured Scoring Rubric`,
      ...report.scoringRubric.rows.map(
        (r) => `- **${r.dimension}:** ${r.score}/100 (${r.confidence}) — ${r.notes}`
      ),
      ``,
      `## 05. Grounded Citations`,
      ...(report.citations.length > 0
        ? report.citations.map((c, idx) => `${idx + 1}. [${c.title}](${c.uri})`)
        : ['No external web grounding links returned.']),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const slug = report.query
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kairoveda-research-${slug || 'report'}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Research Composer Header */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-botanical-800">
            Deep Multi-AI Agent Researcher · Grounded Synthesis
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950 [text-wrap:balance]">
            Multi-Skill Scientific & Technical Research
          </h1>
          <p className="text-sm text-neutral-600 max-w-3xl leading-relaxed">
            Every query automatically executes first-principles analysis, multi-perspective consensus,
            a reproducible lab or technical protocol, live web citation grounding, and a structured
            scoring rubric.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter a technical, scientific, ecological, or engineering research question..."
              className="w-full min-h-[48px] pl-11 pr-4 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-botanical-700/25 focus:border-botanical-700"
            />
          </div>
          <button
            type="submit"
            disabled={isResearching || !query.trim()}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-botanical-900 text-white text-sm font-medium hover:bg-botanical-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isResearching ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Researching...</span>
              </>
            ) : (
              <>
                <FlaskConical className="w-4 h-4" />
                <span>Run Deep Research</span>
              </>
            )}
          </button>
        </form>

        {/* Starter Research Prompts */}
        <div className="space-y-2">
          <p className="text-xs text-neutral-500">Suggested investigations</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {STARTER_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={isResearching}
                onClick={() => runResearch(sample)}
                className="text-left px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 hover:border-botanical-300 hover:bg-botanical-50/50 text-xs text-neutral-700 hover:text-botanical-950 transition-colors cursor-pointer disabled:opacity-50"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
      </section>

      {/* Active Research Progress Pipeline */}
      {isResearching && (
        <section className="rounded-2xl border border-botanical-200 bg-botanical-50/60 p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-bold text-botanical-950">
              Executing 5-Skill Multi-AI Research Pipeline
            </h2>
            <span className="font-mono text-xs text-botanical-800 tabular-nums">
              Stage {activeSkillStep + 1} / {RESEARCH_SKILLS.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {RESEARCH_SKILLS.map((skill, idx) => {
              const done = idx < activeSkillStep;
              const current = idx === activeSkillStep;
              return (
                <div
                  key={skill.id}
                  className={`rounded-xl border p-3.5 text-xs transition-colors ${
                    current
                      ? 'border-botanical-600 bg-white text-botanical-950 font-medium'
                      : done
                      ? 'border-botanical-200 bg-botanical-100/50 text-botanical-900'
                      : 'border-neutral-200 bg-white/60 text-neutral-500'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    {done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-botanical-700 shrink-0" />
                    ) : current ? (
                      <Loader2 className="w-3.5 h-3.5 text-botanical-800 animate-spin shrink-0" />
                    ) : (
                      <span className="font-mono text-[11px] text-neutral-400">0{idx + 1}</span>
                    )}
                    <span className="font-mono text-[11px]">
                      {done ? 'Verified' : current ? 'Running' : 'Queued'}
                    </span>
                  </div>
                  <p className="leading-snug">{skill.label}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* History Selector if multiple reports exist */}
      {reports.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {reports.map((rep) => (
            <button
              key={rep.id}
              type="button"
              onClick={() => setActiveReportId(rep.id)}
              className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeReport?.id === rep.id
                  ? 'border-botanical-900 bg-botanical-900 text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-botanical-300'
              }`}
            >
              {rep.query.slice(0, 48)}
              {rep.query.length > 48 ? '...' : ''}
            </button>
          ))}
        </div>
      )}

      {/* Structured Research Report */}
      {activeReport ? (
        <article className="space-y-6">
          {/* Report Top Banner */}
          <div className="rounded-2xl border border-botanical-200 bg-white p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <p className="text-xs text-neutral-500">
                  Completed {new Date(activeReport.createdAt).toLocaleString()} · Rubric Score{' '}
                  <span className="font-mono font-semibold text-botanical-900 tabular-nums">
                    {activeReport.scoringRubric.overallScore}/100
                  </span>{' '}
                  · {activeReport.citations.length} grounded citations
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950 [text-wrap:balance]">
                  {activeReport.query}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownloadReport(activeReport)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-200 bg-white text-neutral-800 text-xs font-semibold hover:bg-neutral-50 hover:border-botanical-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4 text-botanical-800" />
                  <span>Download Report</span>
                </button>
                <button
                  type="button"
                  disabled={isGeneratingVideo}
                  onClick={() =>
                    onTurnIntoDualVideos(
                      activeReport.query,
                      `${activeReport.executiveSummary}\n\nFirst principles: ${activeReport.firstPrinciples.coreMechanism}\n\nProtocol: ${activeReport.verifiableProtocol.objective}`,
                      'researcher'
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-botanical-900 text-white text-xs font-semibold hover:bg-botanical-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {isGeneratingVideo ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Building Dual Videos...</span>
                    </>
                  ) : (
                    <>
                      <Film className="w-4 h-4" />
                      <span>Turn into Dual Videos</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed border-t border-neutral-100 pt-4">
              {activeReport.executiveSummary}
            </p>
          </div>

          {/* 01. First Principles + 02. Multi-Perspective Consensus */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <section className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 text-botanical-900">
                <Atom className="w-4 h-4 shrink-0" />
                <h3 className="font-display text-base font-bold">
                  01. First-Principles Science
                </h3>
              </div>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {activeReport.firstPrinciples.coreMechanism}
              </p>

              <div className="space-y-2 pt-2 border-t border-neutral-100">
                <p className="text-xs font-semibold text-neutral-900">
                  Governing Equations & Laws
                </p>
                <ul className="space-y-1.5">
                  {activeReport.firstPrinciples.governingEquationsOrLaws.map((eq, i) => (
                    <li
                      key={i}
                      className="font-mono text-xs bg-botanical-50/70 border border-botanical-100 rounded-lg px-3 py-2 text-botanical-950"
                    >
                      {eq}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-neutral-100">
                <p className="text-xs font-semibold text-neutral-900">Controlling Variables</p>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {activeReport.firstPrinciples.keyVariables.join(' · ')}
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 text-botanical-900">
                <Scale className="w-4 h-4 shrink-0" />
                <h3 className="font-display text-base font-bold">
                  02. Multi-Perspective Consensus
                </h3>
              </div>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {activeReport.multiPerspectiveConsensus.consensusStatement}
              </p>
              <div className="divide-y divide-neutral-100 border-t border-neutral-100">
                {activeReport.multiPerspectiveConsensus.perspectives.map((p, idx) => (
                  <div key={idx} className="py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-neutral-900">
                        {p.viewpoint}
                      </span>
                      <span className="text-xs text-botanical-800 font-mono">
                        {p.evidenceStrength}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 leading-relaxed">{p.stance}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* 03. Verifiable Lab / Technical Protocol */}
          <section className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-botanical-900">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <h3 className="font-display text-base font-bold">
                  03. Verifiable Lab & Technical Protocol
                </h3>
              </div>
              <span className="text-xs text-neutral-500">
                {activeReport.verifiableProtocol.steps.length} verification checkpoints
              </span>
            </div>

            <p className="text-sm text-neutral-700">
              <strong className="text-neutral-900">Objective:</strong>{' '}
              {activeReport.verifiableProtocol.objective}
            </p>

            <div className="text-xs text-neutral-600 bg-neutral-50 rounded-xl p-4 border border-neutral-100">
              <span className="font-semibold text-neutral-900">Materials & Instruments: </span>
              {activeReport.verifiableProtocol.materialsAndTools.join(' · ')}
            </div>

            <ol className="divide-y divide-neutral-100 border-t border-neutral-100">
              {activeReport.verifiableProtocol.steps.map((step) => (
                <li key={step.stepNumber} className="py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-7 flex gap-3">
                    <span className="font-mono text-xs font-semibold text-botanical-800 tabular-nums pt-0.5 shrink-0">
                      0{step.stepNumber}.
                    </span>
                    <p className="text-sm text-neutral-800 leading-relaxed">{step.action}</p>
                  </div>
                  <div className="md:col-span-5 md:border-l md:border-neutral-100 md:pl-4">
                    <p className="text-xs font-semibold text-botanical-900 mb-0.5">
                      Verification Check
                    </p>
                    <p className="text-xs text-neutral-600 leading-relaxed">
                      {step.verificationCheck}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <p className="text-xs text-neutral-600 border-t border-neutral-100 pt-3">
              <strong className="text-neutral-900">Controls & Safety:</strong>{' '}
              {activeReport.verifiableProtocol.safetyAndControls}
            </p>
          </section>

          {/* 04. Structured Scoring Rubric & 05. Grounded Citations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 rounded-2xl border border-neutral-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-neutral-900">
                  04. Structured Scoring Rubric
                </h3>
                <span className="font-mono text-sm font-bold text-botanical-900 tabular-nums">
                  Overall {activeReport.scoringRubric.overallScore}/100
                </span>
              </div>
              <div className="divide-y divide-neutral-100">
                {activeReport.scoringRubric.rows.map((row) => (
                  <div key={row.dimension} className="px-6 py-4 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-neutral-900">
                        {row.dimension}
                      </span>
                      <span className="text-xs font-mono text-neutral-600 tabular-nums">
                        {row.confidence} ·{' '}
                        <strong className="text-botanical-900">{row.score}/100</strong>
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-botanical-800"
                        style={{ width: `${Math.min(100, row.score)}%` }}
                      />
                    </div>
                    <p className="text-xs text-neutral-600 leading-relaxed">{row.notes}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-neutral-200 bg-white p-6 space-y-4">
              <div className="flex items-center gap-2 text-botanical-900">
                <BookOpen className="w-4 h-4 shrink-0" />
                <h3 className="font-display text-base font-bold">
                  05. Live Citation Grounding
                </h3>
              </div>

              {activeReport.citations.length > 0 ? (
                <ul className="divide-y divide-neutral-100">
                  {activeReport.citations.map((cite, idx) => (
                    <li key={cite.uri} className="py-3">
                      <a
                        href={cite.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-start justify-between gap-3 text-xs hover:text-botanical-900"
                      >
                        <span className="min-w-0">
                          <span className="font-mono text-neutral-400 mr-2">[{idx + 1}]</span>
                          <span className="font-medium text-neutral-800 group-hover:text-botanical-900 underline-offset-2 group-hover:underline">
                            {cite.title}
                          </span>
                          <span className="block text-[11px] text-neutral-400 truncate mt-0.5">
                            {cite.uri}
                          </span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 text-neutral-400 group-hover:text-botanical-800 shrink-0 mt-0.5" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-neutral-500 leading-relaxed">
                  No external web grounding links were returned for this query. Try a topic referencing
                  recent peer-reviewed benchmarks or standards.
                </p>
              )}
            </section>
          </div>
        </article>
      ) : (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/50 p-10 text-center space-y-3">
          <KairoVedaLogo className="w-12 h-12 rounded-xl mx-auto" />
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-neutral-900">
              KairoVeda Deep Research Studio
            </h3>
            <p className="text-xs font-medium text-botanical-800">
              Personal Edition • Private AI Studio
            </p>
          </div>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Ask a question above or select one of the suggested investigations to generate and
            download a citation-grounded multi-skill research dossier.
          </p>
        </div>
      )}
    </div>
  );
};
