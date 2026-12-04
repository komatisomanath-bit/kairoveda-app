import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality, ThinkingLevel, Type } from '@google/genai';
import {
  fallbackChatReply,
  fallbackResearch,
  fallbackDualVideo,
  fallbackEdgeTtsWav,
} from './fallbackEngine.js';
import {
  getFeed,
  addComparisonToFeed,
  addResearchToFeed,
  runAutonomousResearchCycle,
  startAutonomousScheduler,
} from './autonomousResearcher.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please verify your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please retry in a few seconds.',
    };
  }
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  return { status: 500, message: raw || 'Unexpected server error while contacting Gemini.' };
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kairoveda', timestamp: Date.now() });
  });

  // Autonomous 24/7 Feed (Main Research + Auto-Solved Problems + ChatGPT Synced Videos)
  app.get('/api/feed', (_req, res) => {
    res.json(getFeed());
  });

  app.post('/api/auto-research/run', async (_req, res) => {
    try {
      const result = await runAutonomousResearchCycle();
      res.json(result);
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Compatibility alias for ChatGPT browser extension / webhook ingest
  app.post('/api/ingest', async (req, res) => {
    const body = req.body as { query?: string; chatgpt_answer?: string; question?: string; contextText?: string };
    const question = (body.question || body.query || '').trim();
    const contextText = (body.contextText || body.chatgpt_answer || '').trim();
    if (!question) {
      res.status(400).json({ error: 'Question/query is required.' });
      return;
    }
    const comparison = await fallbackDualVideo(question, contextText, 'arena');
    addComparisonToFeed(comparison);
    res.json(comparison);
  });

  // 1. Multi-turn Interactive Agent Chat
  app.post('/api/chat', async (req, res) => {
    try {
      const { history = [], message } = req.body as {
        history?: { role: 'user' | 'model'; text: string }[];
        message?: string;
      };
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      const ai = getGeminiClient();
      const contents = [
        ...history.slice(-16).map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
        { role: 'user', parts: [{ text: message.trim() }] },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction:
            'You are KairoVeda Agent, a private personal scientific and technical AI advisor. Give clear, structured, well-reasoned answers using plain prose, concise bullet lists where helpful, and real quantitative figures when applicable. Keep replies engaging, thorough, and ready to be converted into an educational video comparison.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Empty response returned by Gemini.' });
        return;
      }

      res.json({
        reply,
        suggestedVideoTopic: message.trim().slice(0, 120),
      });
    } catch {
      const reply = await fallbackChatReply((req.body as { message?: string })?.message || '');
      res.json({
        reply,
        suggestedVideoTopic: ((req.body as { message?: string })?.message || '').trim().slice(0, 120),
      });
    }
  });

  // 2. Deep Multi-AI Agent Researcher (Grounded Search + Structured Multi-Skill Rubric)
  app.post('/api/research', async (req, res) => {
    try {
      const { query } = req.body as { query?: string };
      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Research query is required.' });
        return;
      }

      const ai = getGeminiClient();
      const cleanQuery = query.trim();

      // Step A: Grounded web research using Google Search tool
      const groundedResp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Conduct an exhaustive multi-perspective scientific and technical investigation on: "${cleanQuery}".
Cover:
1. First-principles physical, biological, mathematical, or engineering mechanisms and governing equations/laws.
2. Multi-perspective consensus across leading research labs, industry benchmarks, and critical counter-arguments.
3. A verifiable, step-by-step laboratory, computational, or field evaluation protocol with concrete verification checks.
4. Quantitative assessment of evidence maturity, reproducibility, feasibility, novelty, and clarity.`,
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction:
            'You are a multidisciplinary Frontier Research Panel synthesizing verified scientific literature, engineering standards, and empirical benchmarks with complete factual rigor.',
        },
      });

      const groundedText = (groundedResp.text ?? '').trim();
      const rawChunks = groundedResp.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const citationsMap = new Map<string, { title: string; uri: string }>();
      for (const chunk of rawChunks) {
        const web = (chunk as { web?: { uri?: string; title?: string } }).web;
        if (web?.uri) {
          citationsMap.set(web.uri, {
            title: web.title || web.uri,
            uri: web.uri,
          });
        }
      }
      const citations = Array.from(citationsMap.values()).slice(0, 10);

      // Step B: Distill grounded synthesis into strict structured rubric JSON
      const structuredResp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Transform the following grounded multi-perspective research synthesis for "${cleanQuery}" into the exact JSON structure requested. Preserve all specific numbers, equations, methods, and nuances faithfully.

GROUNDED SYNTHESIS:
${groundedText}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              firstPrinciples: {
                type: Type.OBJECT,
                properties: {
                  coreMechanism: { type: Type.STRING },
                  governingEquationsOrLaws: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  keyVariables: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['coreMechanism', 'governingEquationsOrLaws', 'keyVariables'],
              },
              multiPerspectiveConsensus: {
                type: Type.OBJECT,
                properties: {
                  consensusStatement: { type: Type.STRING },
                  perspectives: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        viewpoint: { type: Type.STRING },
                        stance: { type: Type.STRING },
                        evidenceStrength: { type: Type.STRING },
                      },
                      required: ['viewpoint', 'stance', 'evidenceStrength'],
                    },
                  },
                },
                required: ['consensusStatement', 'perspectives'],
              },
              verifiableProtocol: {
                type: Type.OBJECT,
                properties: {
                  objective: { type: Type.STRING },
                  materialsAndTools: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  steps: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        stepNumber: { type: Type.INTEGER },
                        action: { type: Type.STRING },
                        verificationCheck: { type: Type.STRING },
                      },
                      required: ['stepNumber', 'action', 'verificationCheck'],
                    },
                  },
                  safetyAndControls: { type: Type.STRING },
                },
                required: ['objective', 'materialsAndTools', 'steps', 'safetyAndControls'],
              },
              scoringRubric: {
                type: Type.OBJECT,
                properties: {
                  overallScore: { type: Type.INTEGER },
                  rows: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        dimension: { type: Type.STRING },
                        score: { type: Type.INTEGER },
                        confidence: { type: Type.STRING },
                        notes: { type: Type.STRING },
                      },
                      required: ['dimension', 'score', 'confidence', 'notes'],
                    },
                  },
                },
                required: ['overallScore', 'rows'],
              },
            },
            required: [
              'executiveSummary',
              'firstPrinciples',
              'multiPerspectiveConsensus',
              'verifiableProtocol',
              'scoringRubric',
            ],
          },
        },
      });

      const parsed = JSON.parse((structuredResp.text ?? '{}').trim());
      res.json({
        id: `res_${Date.now()}`,
        query: cleanQuery,
        createdAt: Date.now(),
        ...parsed,
        citations,
      });
    } catch {
      const q = ((req.body as { query?: string })?.query || '').trim();
      const result = await fallbackResearch(q);
      addResearchToFeed(result);
      res.json(result);
    }
  });

  // 3. Dual-Video Comparison Generator (ChatGPT Baseline Video vs Multi-AI Frontier Research Video)
  app.post('/api/dual-video', async (req, res) => {
    try {
      const { question, contextText, source = 'arena' } = req.body as {
        question?: string;
        contextText?: string;
        source?: 'arena' | 'chat' | 'researcher' | 'voice';
      };

      if (!question || typeof question !== 'string' || !question.trim()) {
        res.status(400).json({ error: 'A question or topic is required to generate dual videos.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Create a side-by-side Dual-Video Comparison script and automated evaluation scoreboard for the question:
"${question.trim()}"
${contextText ? `\nIncorporate key insights from this context:\n${contextText.slice(0, 2500)}\n` : ''}

Produce TWO distinctly structured explainer video decks:
1. "baselineVideo" (ChatGPT Baseline Video): 4 scenes representing a conventional generalist single-LLM summary — helpful overview, surface-level talking points, general recommendations, and basic chart numbers. Each scene durationSec should be 5 to 6 seconds.
2. "frontierVideo" (Multi-AI Frontier Research Video): 4 rich scenes representing a multi-model verified synthesis — first-principles mechanism/formula, empirical multi-point comparative dataset for chart visualization, verifiable technical/lab protocol step, and citation-grounded strategic conclusion. Each scene durationSec should be 6 to 7 seconds.
3. "scoreboard": An objective "Which One is Greater?" scoring matrix comparing both videos across exactly 4 criteria:
   - "First-Principles Depth"
   - "Evidence & Citation Grounding"
   - "Technical & Lab Actionability"
   - "Visual & Narrative Clarity"
   Score each 0-100 honestly reflecting depth and specificity, calculate baselineTotal and frontierTotal (averages 0-100), declare the winner ("frontier" or "baseline"), and provide a concise verdictHeadline and verdictSummary.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              category: { type: Type.STRING },
              baselineVideo: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  scenes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        subtitle: { type: Type.STRING },
                        bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                        narration: { type: Type.STRING },
                        formulaOrMetric: { type: Type.STRING },
                        chartLabel: { type: Type.STRING },
                        chartValues: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              label: { type: Type.STRING },
                              value: { type: Type.NUMBER },
                            },
                            required: ['label', 'value'],
                          },
                        },
                        durationSec: { type: Type.INTEGER },
                      },
                      required: ['id', 'title', 'subtitle', 'bullets', 'narration', 'durationSec'],
                    },
                  },
                },
                required: ['summary', 'scenes'],
              },
              frontierVideo: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING },
                  scenes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        subtitle: { type: Type.STRING },
                        bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                        narration: { type: Type.STRING },
                        formulaOrMetric: { type: Type.STRING },
                        chartLabel: { type: Type.STRING },
                        chartValues: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              label: { type: Type.STRING },
                              value: { type: Type.NUMBER },
                            },
                            required: ['label', 'value'],
                          },
                        },
                        citation: { type: Type.STRING },
                        durationSec: { type: Type.INTEGER },
                      },
                      required: ['id', 'title', 'subtitle', 'bullets', 'narration', 'durationSec'],
                    },
                  },
                },
                required: ['summary', 'scenes'],
              },
              scoreboard: {
                type: Type.OBJECT,
                properties: {
                  baselineTotal: { type: Type.INTEGER },
                  frontierTotal: { type: Type.INTEGER },
                  winner: { type: Type.STRING },
                  verdictHeadline: { type: Type.STRING },
                  verdictSummary: { type: Type.STRING },
                  criteria: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        baselineScore: { type: Type.INTEGER },
                        frontierScore: { type: Type.INTEGER },
                        rationale: { type: Type.STRING },
                      },
                      required: ['name', 'baselineScore', 'frontierScore', 'rationale'],
                    },
                  },
                },
                required: [
                  'baselineTotal',
                  'frontierTotal',
                  'winner',
                  'verdictHeadline',
                  'verdictSummary',
                  'criteria',
                ],
              },
            },
            required: ['title', 'category', 'baselineVideo', 'frontierVideo', 'scoreboard'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const comparison = {
        id: `cmp_${Date.now()}`,
        question: question.trim(),
        title: parsed.title,
        category: parsed.category,
        createdAt: Date.now(),
        source,
        baselineVideo: {
          label: 'ChatGPT Baseline Video',
          modelBadge: 'Single-Model Generalist',
          voiceName: 'Charon',
          summary: parsed.baselineVideo.summary,
          scenes: parsed.baselineVideo.scenes,
        },
        frontierVideo: {
          label: 'Multi-AI Frontier Research Video',
          modelBadge: 'Multi-AI Verified Synthesis',
          voiceName: 'Kore',
          summary: parsed.frontierVideo.summary,
          scenes: parsed.frontierVideo.scenes,
        },
        scoreboard: {
          ...parsed.scoreboard,
          winner: parsed.scoreboard.winner === 'baseline' ? 'baseline' : 'frontier',
        },
        votes: {
          baseline: 1,
          frontier: 3,
        },
      };

      res.json(comparison);
    } catch {
      const body = req.body as { question?: string; contextText?: string; source?: string };
      const comparison = await fallbackDualVideo(
        body?.question || 'Research Topic',
        body?.contextText || '',
        body?.source || 'arena'
      );
      addComparisonToFeed(comparison);
      res.json(comparison);
    }
  });

  // 4. Natural Speech Synthesis via Gemini TTS (WAV output)
  app.post('/api/tts', async (req, res) => {
    try {
      const { text, voiceName = 'Kore', style = 'Clear, calm, articulate documentary narrator' } =
        req.body as {
          text?: string;
          voiceName?: string;
          style?: string;
        };

      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: text.trim().slice(0, 1200),
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].includes(voiceName)
                  ? voiceName
                  : 'Kore',
              },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'TTS model did not return audio data.' });
        return;
      }

      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch {
      const text = ((req.body as { text?: string })?.text || '').trim();
      const audioBase64 = await fallbackEdgeTtsWav(text);
      res.json({ audioBase64, mimeType: 'audio/wav' });
    }
  });

  // 5. Fallback / Speech-Recognition Voice Turn (Text + Gemini TTS WAV in one call)
  app.post('/api/voice-turn', async (req, res) => {
    try {
      const { history = [], transcript } = req.body as {
        history?: { speaker: 'user' | 'agent'; text: string }[];
        transcript?: string;
      };
      if (!transcript || !transcript.trim()) {
        res.status(400).json({ error: 'Spoken transcript is required.' });
        return;
      }

      const ai = getGeminiClient();
      const contents = [
        ...history.slice(-10).map((item) => ({
          role: item.speaker === 'user' ? 'user' : 'model',
          parts: [{ text: item.text }],
        })),
        { role: 'user', parts: [{ text: transcript.trim() }] },
      ];

      const textResp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are KairoVeda Live Voice Agent on a private personal voice call. Respond naturally in 2 to 4 crisp spoken sentences with zero markdown, no bullet symbols, and no asterisks. Be warm, scientifically accurate, and concise.',
        },
      });

      const replyText = (textResp.text ?? '').trim();
      let audioBase64: string | null = null;

      try {
        const ttsResp = await ai.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: replyText.slice(0, 900),
                  speechMetadata: { style: 'Warm, natural conversational voice assistant' },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Zephyr' },
              },
            },
          },
        });
        audioBase64 = ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? null;
      } catch {
        audioBase64 = null;
      }

      res.json({ replyText, audioBase64, mimeType: 'audio/wav' });
    } catch {
      const transcript = ((req.body as { transcript?: string })?.transcript || '').trim();
      const replyText = (await fallbackChatReply(transcript)).replace(/[*#`•]/g, '').slice(0, 420);
      const audioBase64 = await fallbackEdgeTtsWav(replyText);
      res.json({ replyText, audioBase64, mimeType: 'audio/wav' });
    }
  });

  // 6. MP4 Transcode endpoint (converts browser WebM MediaRecorder captures into true H.264/AAC MP4)
  app.post(
    '/api/transcode-mp4',
    express.raw({ type: ['video/webm', 'application/octet-stream'], limit: '40mb' }),
    async (req, res) => {
      const inputBuf = req.body as Buffer;
      if (!Buffer.isBuffer(inputBuf) || inputBuf.length === 0) {
        res.status(400).json({ error: 'Empty video payload.' });
        return;
      }

      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kairoveda-mp4-'));
      const inFile = path.join(tmpDir, 'input.webm');
      const outFile = path.join(tmpDir, 'output.mp4');

      try {
        fs.writeFileSync(inFile, inputBuf);
        await new Promise<void>((resolve, reject) => {
          const ff = spawn('ffmpeg', [
            '-y',
            '-i',
            inFile,
            '-c:v',
            'libx264',
            '-preset',
            'veryfast',
            '-pix_fmt',
            'yuv420p',
            '-movflags',
            '+faststart',
            '-c:a',
            'aac',
            '-b:a',
            '128k',
            outFile,
          ]);
          ff.on('error', reject);
          ff.on('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`ffmpeg exited with code ${code}`));
          });
        });

        const mp4Buf = fs.readFileSync(outFile);
        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Disposition', 'attachment; filename="kairoveda-video.mp4"');
        res.send(mp4Buf);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'MP4 conversion failed.';
        res.status(500).json({ error: msg });
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  );

  // 7. WebSocket Bridge for Gemini Live Voice API (gemini-3.8-live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '';
    if (reqUrl.startsWith('/ws/live-voice')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', async (clientWs: WebSocket) => {
    let liveSession: {
      sendRealtimeInput: (params: {
        audio?: { data: string; mimeType: string };
        text?: string;
      }) => void;
      close: () => void;
    } | null = null;

    try {
      const ai = getGeminiClient();
      const session = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction:
            'You are KairoVeda Voice Agent, a calm, sharp, private personal research voice assistant on a live two-way audio call. Keep spoken replies concise, conversational, and informative.',
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'ready' }));
            }
          },
          onmessage: (message) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const serverContent = message.serverContent;
            if (serverContent?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'inputTranscript',
                  text: serverContent.inputTranscription.text,
                })
              );
            }
            if (serverContent?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  type: 'outputTranscript',
                  text: serverContent.outputTranscription.text,
                })
              );
            }
            for (const part of serverContent?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(
                  JSON.stringify({
                    type: 'audio',
                    data: part.inlineData.data,
                  })
                );
              }
            }
            if (serverContent?.interrupted) {
              clientWs.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (serverContent?.turnComplete) {
              clientWs.send(JSON.stringify({ type: 'turnComplete' }));
            }
          },
          onerror: (err) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'error',
                  message: err instanceof Error ? err.message : 'Live voice stream error',
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'closed' }));
            }
          },
        },
      });

      liveSession = session as unknown as typeof liveSession;

      clientWs.on('message', (raw) => {
        if (!liveSession) return;
        try {
          const payload = JSON.parse(raw.toString()) as {
            type?: string;
            data?: string;
            text?: string;
          };
          if (payload.type === 'audio' && payload.data) {
            liveSession.sendRealtimeInput({
              audio: { data: payload.data, mimeType: 'audio/pcm;rate=16000' },
            });
          } else if (payload.type === 'text' && payload.text) {
            liveSession.sendRealtimeInput({ text: payload.text });
          }
        } catch {
          // Ignore malformed frame
        }
      });

      clientWs.on('close', () => {
        try {
          liveSession?.close();
        } catch {
          // Ignore close errors
        }
        liveSession = null;
      });
    } catch (err) {
      const formatted = formatApiError(err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'error', message: formatted.message }));
        clientWs.close();
      }
    }
  });

  // Frontend Serving (Vite dev middleware in dev, dist/ in production)
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`KairoVeda server running on http://0.0.0.0:${PORT}`);
    startAutonomousScheduler();
  });
}

startServer().catch((err) => {
  console.error('Failed to start KairoVeda server:', err);
  process.exit(1);
});
