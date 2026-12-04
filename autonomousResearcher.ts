import fs from 'fs';
import path from 'path';
import { fallbackDualVideo, fallbackResearch } from './fallbackEngine.js';

const DATA_DIR = path.resolve(process.env.KAIROVEDA_DATA_DIR || path.join(process.cwd(), 'data'));
const FEED_FILE = path.join(DATA_DIR, 'kairoveda_feed.json');

export const IDEA_TITLE =
  '100% Natural Plant-Fiber Reusable Toothbrush (PALF + ISO 20126 + Staple-Free Bio-Anchoring)';

const AUTONOMOUS_TOPICS = [
  {
    id: 'main_research',
    isMain: true,
    question:
      'Main Research: 100% Natural Plant-Fiber Reusable Toothbrush — Solving Neem Failure with Pineapple Leaf Fiber (PALF), CIPET ATR-FTIR Audit, and ISO 20126 End-Rounding',
  },
  {
    id: 'prob_wet_recovery',
    isMain: false,
    question:
      'Problem Solving #1: How to prevent wet bristle splaying and achieve >85% flexural spring-back in PALF natural toothbrush bristles after 30 days of brushing?',
  },
  {
    id: 'prob_iso20126',
    isMain: false,
    question:
      'Problem Solving #2: How to achieve ISO 20126 hemispherical end-rounding on natural cellulose fibers using -20°C cryogenic diamond tumbling and cellulase enzymes?',
  },
  {
    id: 'prob_anchoring',
    isMain: false,
    question:
      'Problem Solving #3: Staple-Free & Epoxy-Free Tuft Anchoring — Friction-Fit Hardwood Micro-Pegs vs. Purified Shellac/Pine Rosin Hot-Melt (85°C) (>15 N Pull Force)',
  },
  {
    id: 'prob_antimicrobial',
    isMain: false,
    question:
      'Problem Solving #4: Preventing microbial & mold growth on 100% plant-based bristles using food-grade Carnauba wax + Neem-extract hydrophobic micro-coating',
  },
  {
    id: 'prob_ftir_audit',
    isMain: false,
    question:
      'Problem Solving #5: Forensic ATR-FTIR Spectroscopy Protocol at CIPET to distinguish real cellulose bristles (3340 cm⁻¹) from synthetic Castor Bio-Nylon (1640/1540 cm⁻¹)',
  },
];

export interface FeedStore {
  ideaTitle: string;
  nextTopicIndex: number;
  lastAutoRunAt: number;
  comparisons: Record<string, unknown>[];
  researchReports: Record<string, unknown>[];
}

function ensureStore(): FeedStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(FEED_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(FEED_FILE, 'utf-8')) as FeedStore;
      if (Array.isArray(parsed.comparisons) && Array.isArray(parsed.researchReports)) {
        return parsed;
      }
    } catch {
      // Re-initialize if corrupt
    }
  }
  const initial: FeedStore = {
    ideaTitle: IDEA_TITLE,
    nextTopicIndex: 0,
    lastAutoRunAt: 0,
    comparisons: [],
    researchReports: [],
  };
  fs.writeFileSync(FEED_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

function saveStore(store: FeedStore) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  // Keep latest 60 items so storage stays fast
  store.comparisons = store.comparisons.slice(0, 60);
  store.researchReports = store.researchReports.slice(0, 60);
  fs.writeFileSync(FEED_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

export function getFeed(): FeedStore {
  return ensureStore();
}

export function addComparisonToFeed(comparison: Record<string, unknown>) {
  const store = ensureStore();
  const id = String(comparison.id || '');
  store.comparisons = [comparison, ...store.comparisons.filter((c) => c.id !== id)];
  saveStore(store);
}

export function addResearchToFeed(report: Record<string, unknown>) {
  const store = ensureStore();
  const id = String(report.id || '');
  store.researchReports = [report, ...store.researchReports.filter((r) => r.id !== id)];
  saveStore(store);
}

export async function runAutonomousResearchCycle(): Promise<{
  comparison: Record<string, unknown>;
  researchReport: Record<string, unknown>;
}> {
  const store = ensureStore();
  const topic = AUTONOMOUS_TOPICS[store.nextTopicIndex % AUTONOMOUS_TOPICS.length];
  store.nextTopicIndex = (store.nextTopicIndex + 1) % AUTONOMOUS_TOPICS.length;

  const researchReport = await fallbackResearch(topic.question);
  const comparison = await fallbackDualVideo(
    topic.question,
    researchReport.executiveSummary,
    'researcher'
  );

  const taggedComparison = {
    ...comparison,
    isMainResearch: topic.isMain,
    autonomousTag: topic.isMain ? 'MAIN RESEARCH' : '24/7 AUTO PROBLEM-SOLVING',
  };

  store.lastAutoRunAt = Date.now();
  store.researchReports = [researchReport, ...store.researchReports];
  store.comparisons = [taggedComparison, ...store.comparisons];
  saveStore(store);

  console.log(`[24/7 Auto-Research] Solved & generated Dual-Video: ${topic.question.slice(0, 70)}...`);
  return { comparison: taggedComparison, researchReport };
}

export function startAutonomousScheduler() {
  const store = ensureStore();
  if (store.comparisons.length === 0) {
    // Seed Main Research + Problem #1 immediately on boot without needing user chat
    void runAutonomousResearchCycle().then(() => runAutonomousResearchCycle());
  }

  // Run autonomously every 6 hours 24/7
  const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
  setInterval(() => {
    void runAutonomousResearchCycle();
  }, SIX_HOURS_MS);
}
