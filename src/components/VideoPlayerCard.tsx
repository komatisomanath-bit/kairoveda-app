import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  Loader2,
  Check,
} from 'lucide-react';
import type { VideoDeck, VideoScene } from '../types';

interface VideoPlayerCardProps {
  deck: VideoDeck;
  variant: 'baseline' | 'frontier';
  questionTitle: string;
  syncCommand?: { action: 'play' | 'pause' | 'reset'; nonce: number } | null;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderVideoFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  deck: VideoDeck,
  variant: 'baseline' | 'frontier',
  sceneIndex: number,
  sceneProgress: number,
  totalProgress: number,
  coverImg: HTMLImageElement | null
) {
  const scene: VideoScene | undefined = deck.scenes[sceneIndex];
  if (!scene) return;

  const isFrontier = variant === 'frontier';
  const ease = 1 - Math.pow(1 - Math.min(1, sceneProgress * 2.2), 3);

  // Canvas background
  ctx.clearRect(0, 0, width, height);
  if (isFrontier) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0c291b');
    grad.addColorStop(0.65, '#14442b');
    grad.addColorStop(1, '#1a5637');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle botanical photographic wash on right if cover image loaded
    if (coverImg && coverImg.complete && coverImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.drawImage(coverImg, 0, 0, width, height);
      ctx.restore();
    }

    // Subtle botanical grid
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 64; x < width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 64; y < height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#f8faf9');
    grad.addColorStop(1, '#edf2ef');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    if (coverImg && coverImg.complete && coverImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.drawImage(coverImg, 0, 0, width, height);
      ctx.restore();
    }
  }

  // Top header metadata line
  const padX = 56;
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = isFrontier ? '#86efac' : '#4b5563';
  ctx.fillText(
    `${deck.label}  ·  Scene ${sceneIndex + 1} of ${deck.scenes.length}`,
    padX,
    54
  );

  // Thin top divider
  ctx.fillStyle = isFrontier ? 'rgba(255,255,255,0.14)' : 'rgba(17,24,21,0.1)';
  ctx.fillRect(padX, 72, width - padX * 2, 1.5);

  // Scene Title
  ctx.save();
  ctx.globalAlpha = Math.min(1, ease + 0.15);
  const slideOffset = (1 - ease) * 16;
  ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = isFrontier ? '#ffffff' : '#111815';
  const titleLines = wrapLines(ctx, scene.title, width - padX * 2);
  let cursorY = 128 + slideOffset;
  for (const line of titleLines.slice(0, 2)) {
    ctx.fillText(line, padX, cursorY);
    cursorY += 50;
  }

  // Subtitle
  ctx.font = '500 22px "DM Sans", sans-serif';
  ctx.fillStyle = isFrontier ? '#bbf7d0' : '#4b5563';
  const subLines = wrapLines(ctx, scene.subtitle, width - padX * 2);
  for (const line of subLines.slice(0, 2)) {
    ctx.fillText(line, padX, cursorY);
    cursorY += 32;
  }
  ctx.restore();

  // Formula / Metric callout strip (Frontier or Baseline if provided)
  if (scene.formulaOrMetric) {
    cursorY += 10;
    drawRoundedRect(ctx, padX, cursorY, width - padX * 2, 54, 10);
    ctx.fillStyle = isFrontier ? 'rgba(255,255,255,0.1)' : 'rgba(20,83,45,0.08)';
    ctx.fill();
    ctx.strokeStyle = isFrontier ? 'rgba(134,239,172,0.35)' : 'rgba(20,83,45,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillStyle = isFrontier ? '#dcfce7' : '#14532d';
    ctx.fillText(scene.formulaOrMetric.slice(0, 82), padX + 20, cursorY + 34);
    cursorY += 74;
  } else {
    cursorY += 16;
  }

  // Content layout: split left bullets / right chart if chartValues exist
  const hasChart = Array.isArray(scene.chartValues) && scene.chartValues.length > 0;
  const leftColWidth = hasChart ? 640 : width - padX * 2;

  // Bullet items with staggered reveal
  let bulletY = cursorY + 12;
  scene.bullets.slice(0, 4).forEach((bullet, idx) => {
    const reveal = Math.max(0, Math.min(1, (sceneProgress * 3.2 - idx * 0.28)));
    ctx.save();
    ctx.globalAlpha = Math.max(0.2, reveal);
    const xShift = (1 - reveal) * 14;

    // Botanical square marker
    ctx.fillStyle = isFrontier ? '#4ade80' : '#166534';
    ctx.fillRect(padX + xShift, bulletY - 12, 8, 8);

    ctx.font = '500 23px "DM Sans", sans-serif';
    ctx.fillStyle = isFrontier ? '#f0fdf4' : '#1f2937';
    const bLines = wrapLines(ctx, bullet, leftColWidth - 28);
    for (const line of bLines.slice(0, 2)) {
      ctx.fillText(line, padX + 24 + xShift, bulletY);
      bulletY += 31;
    }
    bulletY += 12;
    ctx.restore();
  });

  // Animated Data Chart Panel
  if (hasChart && scene.chartValues) {
    const chartX = padX + leftColWidth + 32;
    const chartW = width - chartX - padX;
    const chartY = cursorY;
    const chartH = 260;

    drawRoundedRect(ctx, chartX, chartY, chartW, chartH, 14);
    ctx.fillStyle = isFrontier ? 'rgba(6, 24, 15, 0.55)' : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = isFrontier ? 'rgba(134, 239, 172, 0.22)' : 'rgba(17, 24, 21, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = isFrontier ? '#bbf7d0' : '#14532d';
    ctx.fillText((scene.chartLabel || 'Benchmark Telemetry').slice(0, 40), chartX + 20, chartY + 34);

    const maxVal = Math.max(100, ...scene.chartValues.map((c) => c.value));
    const items = scene.chartValues.slice(0, 4);
    const barGap = 16;
    const availW = chartW - 40;
    const barW = Math.floor((availW - barGap * (items.length - 1)) / items.length);
    const baseBottom = chartY + chartH - 44;
    const maxBarH = 140;

    items.forEach((item, idx) => {
      const grow = Math.min(1, Math.max(0.15, sceneProgress * 2.4 - idx * 0.12));
      const h = Math.round((item.value / maxVal) * maxBarH * grow);
      const bx = chartX + 20 + idx * (barW + barGap);
      const by = baseBottom - h;

      drawRoundedRect(ctx, bx, by, barW, h, 6);
      ctx.fillStyle = isFrontier
        ? idx === items.length - 1
          ? '#4ade80'
          : '#22c55e'
        : '#64748b';
      ctx.fill();

      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillStyle = isFrontier ? '#ffffff' : '#111815';
      const valTxt = String(Math.round(item.value));
      const valW = ctx.measureText(valTxt).width;
      ctx.fillText(valTxt, bx + (barW - valW) / 2, by - 8);

      ctx.font = '500 14px "DM Sans", sans-serif';
      ctx.fillStyle = isFrontier ? '#cbd5e1' : '#4b5563';
      const lbl = item.label.slice(0, 12);
      const lblW = ctx.measureText(lbl).width;
      ctx.fillText(lbl, bx + (barW - lblW) / 2, baseBottom + 22);
    });
  }

  // Bottom Narration Subtitle & Citation Band
  const footerY = height - 118;
  ctx.fillStyle = isFrontier ? 'rgba(6, 20, 13, 0.78)' : 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(0, footerY, width, 118);

  ctx.fillStyle = isFrontier ? 'rgba(255,255,255,0.12)' : 'rgba(17,24,21,0.08)';
  ctx.fillRect(0, footerY, width, 1);

  ctx.font = '500 20px "DM Sans", sans-serif';
  ctx.fillStyle = isFrontier ? '#ecfdf5' : '#1f2937';
  const captionLines = wrapLines(ctx, scene.narration, width - padX * 2);
  ctx.fillText(captionLines[0] || '', padX, footerY + 36);
  if (captionLines[1]) {
    ctx.fillText(captionLines[1], padX, footerY + 64);
  }

  if (scene.citation) {
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.fillStyle = isFrontier ? '#86efac' : '#166534';
    ctx.fillText(`Source: ${scene.citation.slice(0, 96)}`, padX, footerY + 94);
  }

  // Progress bar at very bottom
  ctx.fillStyle = isFrontier ? 'rgba(255,255,255,0.16)' : 'rgba(17,24,21,0.1)';
  ctx.fillRect(0, height - 6, width, 6);
  ctx.fillStyle = isFrontier ? '#4ade80' : '#334155';
  ctx.fillRect(0, height - 6, Math.round(width * Math.min(1, totalProgress)), 6);
}

export const VideoPlayerCard: React.FC<VideoPlayerCardProps> = ({
  deck,
  variant,
  questionTitle,
  syncCommand,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverImgRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());

  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportDone, setExportDone] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const totalDuration = deck.scenes.reduce((acc, s) => acc + Math.max(4, s.durationSec), 0);

  const getSceneAtTime = useCallback(
    (t: number) => {
      let elapsed = 0;
      for (let i = 0; i < deck.scenes.length; i++) {
        const dur = Math.max(4, deck.scenes[i].durationSec);
        if (t < elapsed + dur || i === deck.scenes.length - 1) {
          return {
            sceneIndex: i,
            sceneProgress: Math.min(1, Math.max(0, (t - elapsed) / dur)),
          };
        }
        elapsed += dur;
      }
      return { sceneIndex: 0, sceneProgress: 0 };
    },
    [deck.scenes]
  );

  // Load cover image if present
  useEffect(() => {
    if (!deck.coverImage) {
      coverImgRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = deck.coverImage;
    img.onload = () => {
      coverImgRef.current = img;
    };
  }, [deck.coverImage]);

  // Reset when deck changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setExportDone(false);
    setExportError(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  }, [deck]);

  // Handle synchronized Play/Pause/Reset commands from Comparison Arena
  useEffect(() => {
    if (!syncCommand) return;
    if (syncCommand.action === 'play') {
      setCurrentTime((prev) => (prev >= totalDuration - 0.1 ? 0 : prev));
      setIsPlaying(true);
    } else if (syncCommand.action === 'pause') {
      setIsPlaying(false);
    } else if (syncCommand.action === 'reset') {
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [syncCommand, totalDuration]);

  // Play Gemini TTS audio for the active scene when playing + voiceEnabled
  const { sceneIndex } = getSceneAtTime(currentTime);

  useEffect(() => {
    if (!isPlaying || !voiceEnabled) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      return;
    }

    const scene = deck.scenes[sceneIndex];
    if (!scene?.narration) return;

    let cancelled = false;
    const cacheKey = `${deck.voiceName}:${scene.id}:${scene.narration}`;

    const playDataUrl = (dataUrl: string) => {
      if (cancelled) return;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(dataUrl);
      audioRef.current = audio;
      audio.play().catch(() => {
        // Ignore autoplay restrictions
      });
    };

    const cached = ttsCacheRef.current.get(cacheKey);
    if (cached) {
      playDataUrl(cached);
    } else {
      fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: scene.narration,
          voiceName: deck.voiceName,
          style:
            variant === 'frontier'
              ? 'Authoritative, clear science documentary narrator'
              : 'Neutral, informative explainer presenter',
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { audioBase64?: string } | null) => {
          if (cancelled || !data?.audioBase64) return;
          const url = `data:audio/wav;base64,${data.audioBase64}`;
          ttsCacheRef.current.set(cacheKey, url);
          playDataUrl(url);
        })
        .catch(() => {
          // Silent fallback to visual captions
        });
    }

    return () => {
      cancelled = true;
    };
  }, [isPlaying, voiceEnabled, sceneIndex, deck.scenes, deck.voiceName, variant]);

  // Render canvas frame whenever playback time or deck updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { sceneIndex: idx, sceneProgress } = getSceneAtTime(currentTime);
    renderVideoFrame(
      ctx,
      canvas.width,
      canvas.height,
      deck,
      variant,
      idx,
      sceneProgress,
      currentTime / Math.max(1, totalDuration),
      coverImgRef.current
    );
  }, [currentTime, deck, variant, totalDuration, getSceneAtTime]);

  // Smooth 60fps playback clock without restarting RAF on every tick
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsPlaying(false);
          return totalDuration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration]);

  // Real MP4 Export (captures animated canvas frames + converts via /api/transcode-mp4 if WebM)
  const handleDownloadMp4 = async () => {
    if (exportProgress !== null) return;
    setExportError(null);
    setExportDone(false);
    setExportProgress(5);

    try {
      if (typeof MediaRecorder === 'undefined') {
        throw new Error('Video recording is not supported in this browser. Try Chrome, Edge, or Safari 14.5+.');
      }

      const offscreen = document.createElement('canvas');
      offscreen.width = 1280;
      offscreen.height = 720;
      const ctx = offscreen.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable.');
      if (typeof offscreen.captureStream !== 'function') {
        throw new Error('Canvas stream capture is not supported in this browser.');
      }

      const stream = offscreen.captureStream(30);
      const candidateTypes = [
        'video/mp4;codecs=avc1.42E01E',
        'video/mp4',
        'video/webm;codecs=vp9',
        'video/webm',
      ];
      const mp4Preferred =
        candidateTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';

      const recorder = new MediaRecorder(
        stream,
        mp4Preferred
          ? { mimeType: mp4Preferred, videoBitsPerSecond: 3_500_000 }
          : { videoBitsPerSecond: 3_500_000 }
      );

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const stopped = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mp4Preferred || 'video/webm' }));
      });

      recorder.start();

      // Render a crisp 8-second real-time capture sweeping all scenes proportionally
      const exportRealSeconds = Math.min(10, Math.max(6, deck.scenes.length * 2));
      const fps = 30;
      const totalFrames = exportRealSeconds * fps;
      const frameIntervalMs = 1000 / fps;

      for (let f = 0; f <= totalFrames; f++) {
        const ratio = f / totalFrames;
        const simTime = ratio * totalDuration;
        const { sceneIndex: idx, sceneProgress } = getSceneAtTime(simTime);
        renderVideoFrame(
          ctx,
          offscreen.width,
          offscreen.height,
          deck,
          variant,
          idx,
          sceneProgress,
          ratio,
          coverImgRef.current
        );
        if (f % 6 === 0) {
          setExportProgress(Math.min(82, Math.round(5 + ratio * 75)));
        }
        await new Promise((r) => setTimeout(r, frameIntervalMs));
      }

      recorder.stop();
      const recordedBlob = await stopped;

      let finalBlob = recordedBlob;
      if (!mp4Preferred.startsWith('video/mp4')) {
        setExportProgress(90);
        const transResp = await fetch('/api/transcode-mp4', {
          method: 'POST',
          headers: { 'Content-Type': 'video/webm' },
          body: recordedBlob,
        });
        if (transResp.ok) {
          finalBlob = await transResp.blob();
        }
      }

      setExportProgress(100);
      const slug = questionTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40);
      const fileName = `kairoveda-${variant}-${slug || 'comparison'}.mp4`;

      const url = URL.createObjectURL(finalBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);

      setExportDone(true);
      setTimeout(() => setExportDone(false), 3500);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export MP4.');
    } finally {
      setExportProgress(null);
    }
  };

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isFrontier = variant === 'frontier';

  return (
    <div
      className={`flex flex-col rounded-2xl border bg-white overflow-hidden transition-colors ${
        isFrontier ? 'border-botanical-300' : 'border-neutral-200'
      }`}
    >
      {/* Top Bar of Video Card */}
      <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-neutral-100">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-neutral-900 truncate">
            {deck.label}
          </h3>
          <p className="text-xs text-neutral-500 truncate">
            {deck.modelBadge} · {deck.scenes.length} scenes · {totalDuration}s
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadMp4}
          disabled={exportProgress !== null}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] transition-colors cursor-pointer disabled:opacity-60 ${
            isFrontier
              ? 'bg-botanical-900 text-white hover:bg-botanical-800'
              : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
          }`}
        >
          {exportProgress !== null ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="tabular-nums">MP4 {exportProgress}%</span>
            </>
          ) : exportDone ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Saved MP4</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>Download MP4</span>
            </>
          )}
        </button>
      </div>

      {/* 16:9 HD Canvas Video Viewport */}
      <div className="relative aspect-video bg-neutral-950 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="w-full h-full object-contain block cursor-pointer"
          onClick={() => {
            if (currentTime >= totalDuration - 0.1) setCurrentTime(0);
            setIsPlaying((p) => !p);
          }}
        />
        {!isPlaying && currentTime === 0 && (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            aria-label={`Play ${deck.label}`}
            className="absolute inset-0 flex items-center justify-center bg-black/15 hover:bg-black/25 transition-colors cursor-pointer"
          >
            <span
              className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 ${
                isFrontier
                  ? 'bg-botanical-900 text-white'
                  : 'bg-white text-neutral-900'
              }`}
            >
              <Play className="w-6 h-6 ml-0.5" fill="currentColor" />
            </span>
          </button>
        )}
      </div>

      {/* Scrubber & Transport Controls */}
      <div className="px-5 py-3.5 bg-neutral-50/70 border-t border-neutral-100 space-y-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (currentTime >= totalDuration - 0.1) setCurrentTime(0);
              setIsPlaying((p) => !p);
            }}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white border border-neutral-200 text-neutral-800 hover:border-botanical-400 hover:text-botanical-900 transition-colors cursor-pointer shrink-0"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setCurrentTime(0);
            }}
            aria-label="Restart video"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white border border-neutral-200 text-neutral-700 hover:text-neutral-900 transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <input
            type="range"
            min={0}
            max={totalDuration}
            step={0.1}
            value={Math.min(totalDuration, currentTime)}
            onChange={(e) => setCurrentTime(Number(e.target.value))}
            aria-label="Seek video timeline"
            className="flex-1 accent-botanical-900 h-1.5 cursor-pointer"
          />

          <span className="font-mono text-xs text-neutral-600 tabular-nums whitespace-nowrap shrink-0">
            {formatSec(currentTime)} / {formatSec(totalDuration)}
          </span>

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            aria-label={voiceEnabled ? 'Mute voiceover' : 'Enable voiceover'}
            title={voiceEnabled ? 'Voiceover on' : 'Voiceover muted'}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-white border border-neutral-200 text-neutral-700 hover:text-botanical-900 transition-colors cursor-pointer shrink-0"
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>

        <p className="text-xs text-neutral-600 leading-relaxed">{deck.summary}</p>
        {exportError && (
          <p className="text-xs text-red-700 font-medium">{exportError}</p>
        )}
      </div>
    </div>
  );
};
