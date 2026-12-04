export type AppTab = 'home' | 'archive' | 'researcher' | 'chat' | 'voice';

export interface ImageAttachment {
  id: string;
  dataUrl: string; // data:image/jpeg;base64,... for preview
  base64: string; // raw base64 payload for Gemini inlineData
  mimeType: string;
  label: string;
  source: 'upload' | 'paste' | 'camera' | 'screen';
}

export interface VideoScene {
  id: string;
  title: string;
  subtitle: string;
  bullets: string[];
  narration: string;
  formulaOrMetric?: string;
  chartLabel?: string;
  chartValues?: { label: string; value: number }[];
  citation?: string;
  durationSec: number;
}

export interface VideoDeck {
  label: string;
  modelBadge: string;
  summary: string;
  voiceName: 'Charon' | 'Kore' | 'Zephyr';
  scenes: VideoScene[];
  coverImage?: string;
}

export interface ScoreCriterion {
  name: string;
  baselineScore: number;
  frontierScore: number;
  rationale: string;
}

export interface ComparisonScoreboard {
  baselineTotal: number;
  frontierTotal: number;
  winner: 'frontier' | 'baseline';
  verdictHeadline: string;
  verdictSummary: string;
  criteria: ScoreCriterion[];
}

export interface DualVideoComparison {
  id: string;
  question: string;
  title: string;
  category: string;
  createdAt: number; // Unix ms timestamp used for 24h Home vs Archive partition
  source: 'arena' | 'chat' | 'researcher' | 'voice';
  baselineVideo: VideoDeck;
  frontierVideo: VideoDeck;
  scoreboard: ComparisonScoreboard;
  votes: {
    baseline: number;
    frontier: number;
    userVote?: 'baseline' | 'frontier';
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  suggestedVideoTopic?: string;
  attachments?: {
    id: string;
    dataUrl: string;
    label: string;
    source: 'upload' | 'paste' | 'camera' | 'screen';
  }[];
}

export interface GroundedCitation {
  title: string;
  uri: string;
}

export interface ResearchRubricRow {
  dimension: string;
  score: number;
  confidence: 'High' | 'Moderate' | 'Emerging';
  notes: string;
}

export interface ResearchReport {
  id: string;
  query: string;
  createdAt: number;
  attachmentPreviews?: {
    id: string;
    dataUrl: string;
    label: string;
  }[];
  executiveSummary: string;
  firstPrinciples: {
    coreMechanism: string;
    governingEquationsOrLaws: string[];
    keyVariables: string[];
  };
  multiPerspectiveConsensus: {
    consensusStatement: string;
    perspectives: {
      viewpoint: string;
      stance: string;
      evidenceStrength: string;
    }[];
  };
  verifiableProtocol: {
    objective: string;
    materialsAndTools: string[];
    steps: {
      stepNumber: number;
      action: string;
      verificationCheck: string;
    }[];
    safetyAndControls: string;
  };
  marketAndSafety: {
    marketReadiness: string;
    economicDrivers: string[];
    safetyAndRegulatoryRisks: string[];
    mitigationControls: string;
  };
  scoringRubric: {
    overallScore: number;
    rows: ResearchRubricRow[];
  };
  citations: GroundedCitation[];
}

export interface VoiceTranscriptEntry {
  id: string;
  speaker: 'user' | 'agent';
  text: string;
  timestamp: number;
}
