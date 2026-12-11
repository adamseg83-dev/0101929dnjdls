import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Pause, Play } from 'lucide-react';
import { FreeViewPlayerConfig } from '../types';

export function formatFreePlayerTime(sec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function hexToRgbTuple(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = (hex || '').replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return fallback;
}

export interface FreeViewNeonPlayerProps {
  config: FreeViewPlayerConfig;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onUpdatePosition: (posX: number, posY: number) => void;
  timeRef: React.RefObject<HTMLSpanElement | null>;
  durationRef: React.RefObject<HTMLSpanElement | null>;
  fillRef: React.RefObject<HTMLDivElement | null>;
  glowFillRef: React.RefObject<HTMLDivElement | null>;
  dotWrapperRef: React.RefObject<HTMLDivElement | null>;
  durationSecRef: React.RefObject<number>;
  initialTime?: number;
  initialDuration?: number;
}

export const FreeViewNeonPlayer: React.FC<FreeViewNeonPlayerProps> = React.memo(
  ({
    config,
    isPlaying,
    onTogglePlay,
    onSeek,
    onUpdatePosition,
    timeRef,
    durationRef,
    fillRef,
    glowFillRef,
    dotWrapperRef,
    durationSecRef,
    initialTime = 0,
    initialDuration = 8,
  }) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const trackHitRef = useRef<HTMLDivElement>(null);

    const dragSessionRef = useRef<{
      pointerId: number;
      startClientX: number;
      startClientY: number;
      originPctX: number;
      originPctY: number;
      lastPctX: number;
      lastPctY: number;
      moved: boolean;
    } | null>(null);

    const seekSessionRef = useRef<{
      pointerId: number;
    } | null>(null);

    const onUpdatePosRef = useRef(onUpdatePosition);
    onUpdatePosRef.current = onUpdatePosition;
    const onSeekRef = useRef(onSeek);
    onSeekRef.current = onSeek;

    // Sync initial visual ratio on mount/prop change without fighting 60fps imperative updates
    useEffect(() => {
      const dur = Math.max(0.1, durationSecRef.current || initialDuration || 8);
      const ratio = Math.max(0, Math.min(1, initialTime / dur));
      const pct = (ratio * 100).toFixed(3);
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      if (glowFillRef.current) glowFillRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      if (dotWrapperRef.current) dotWrapperRef.current.style.transform = `translate3d(${pct}%, 0, 0)`;
    }, [dotWrapperRef, durationSecRef, fillRef, glowFillRef, initialDuration, initialTime]);

    const handleMoveStart = useCallback(
      (e: React.PointerEvent<HTMLElement>) => {
        if (!config.draggable) return;
        const target = e.target as HTMLElement | null;
        if (target && target.closest('[data-player-seek="true"], button')) return;

        e.stopPropagation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }

        dragSessionRef.current = {
          pointerId: e.pointerId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          originPctX: config.posX,
          originPctY: config.posY,
          lastPctX: config.posX,
          lastPctY: config.posY,
          moved: false,
        };
      },
      [config.draggable, config.posX, config.posY]
    );

    const handleMoveDrag = useCallback((e: React.PointerEvent<HTMLElement>) => {
      const s = dragSessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      const dx = e.clientX - s.startClientX;
      const dy = e.clientY - s.startClientY;
      if (!s.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
      s.moved = true;

      const vw = Math.max(240, window.innerWidth || 412);
      const vh = Math.max(320, window.innerHeight || 915);
      const nextX = Math.max(-20, Math.min(120, s.originPctX + (dx / vw) * 100));
      const nextY = Math.max(-10, Math.min(110, s.originPctY + (dy / vh) * 100));
      s.lastPctX = nextX;
      s.lastPctY = nextY;

      if (rootRef.current) {
        rootRef.current.style.left = `${nextX.toFixed(2)}%`;
        rootRef.current.style.top = `${nextY.toFixed(2)}%`;
      }
    }, []);

    const handleMoveEnd = useCallback((e: React.PointerEvent<HTMLElement>) => {
      const s = dragSessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      dragSessionRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      if (s.moved) {
        onUpdatePosRef.current(
          Number(s.lastPctX.toFixed(1)),
          Number(s.lastPctY.toFixed(1))
        );
      }
    }, []);

    const scrubFromClientX = useCallback(
      (clientX: number) => {
        const track = trackHitRef.current;
        if (!track) return;
        const rect = track.getBoundingClientRect();
        if (rect.width <= 1) return;
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        const dur = Math.max(0.1, durationSecRef.current || 8);
        const nextTime = ratio * dur;
        const pct = (ratio * 100).toFixed(3);
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
        if (glowFillRef.current) glowFillRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
        if (dotWrapperRef.current) dotWrapperRef.current.style.transform = `translate3d(${pct}%, 0, 0)`;
        if (timeRef.current) timeRef.current.textContent = formatFreePlayerTime(nextTime);
        onSeekRef.current(nextTime);
      },
      [dotWrapperRef, durationSecRef, fillRef, glowFillRef, timeRef]
    );

    const handleSeekDown = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!config.interactiveSeek) return;
        e.stopPropagation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        seekSessionRef.current = { pointerId: e.pointerId };
        scrubFromClientX(e.clientX);
      },
      [config.interactiveSeek, scrubFromClientX]
    );

    const handleSeekMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const s = seekSessionRef.current;
        if (!s || s.pointerId !== e.pointerId) return;
        scrubFromClientX(e.clientX);
      },
      [scrubFromClientX]
    );

    const handleSeekEnd = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
      const s = seekSessionRef.current;
      if (!s || s.pointerId !== e.pointerId) return;
      seekSessionRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    }, []);

    const styles = useMemo(() => {
      const [lr, lg, lb] = hexToRgbTuple(config.lineColor, [0, 240, 255]);
      const [tr, tg, tb] = hexToRgbTuple(config.trackBgColor, [22, 50, 66]);
      const [dr, dg, db] = hexToRgbTuple(config.dotColor, [255, 46, 147]);
      const [nr, ng, nb] = hexToRgbTuple(config.numberColor, [0, 240, 255]);

      const lineGlowOpacity = Math.min(0.95, 0.22 + config.lineGlowStrength * 0.28);
      const glowHeightPx = Math.max(
        config.lineHeightPx + 4,
        Math.round(config.lineHeightPx * (2.5 + config.lineGlowStrength * 1.9))
      );
      const bloomOpacity = Math.min(1.0, config.dotBloomIntensity * 0.58);
      const numberShadow =
        config.lineGlowStrength > 0.05
          ? `0 1px 2px rgba(0,0,0,0.92), 0 0 ${Math.round(4 + config.lineGlowStrength * 5)}px rgba(${nr}, ${ng}, ${nb}, ${Math.min(0.9, 0.35 + config.lineGlowStrength * 0.25).toFixed(2)})`
          : '0 1px 2px rgba(0,0,0,0.95)';

      return {
        activeCoreBg: `linear-gradient(180deg, rgba(255,255,255,0.92) 0%, rgba(${lr},${lg},${lb},1) 48%, rgba(${lr},${lg},${lb},0.92) 100%)`,
        activeGlowBg: `linear-gradient(180deg, transparent 0%, rgba(${lr},${lg},${lb},${(lineGlowOpacity * 0.48).toFixed(2)}) 34%, rgba(${lr},${lg},${lb},${lineGlowOpacity.toFixed(2)}) 50%, rgba(${lr},${lg},${lb},${(lineGlowOpacity * 0.48).toFixed(2)}) 66%, transparent 100%)`,
        trackUnfilledBg: `rgba(${tr}, ${tg}, ${tb}, 0.72)`,
        trackGlowHintBg: `linear-gradient(180deg, transparent 0%, rgba(${lr},${lg},${lb},0.16) 50%, transparent 100%)`,
        dotBloomBg: `radial-gradient(circle, rgba(255,255,255,${Math.min(0.95, bloomOpacity).toFixed(2)}) 0%, rgba(${dr},${dg},${db},${Math.min(0.92, bloomOpacity).toFixed(2)}) 24%, rgba(${dr},${dg},${db},${(bloomOpacity * 0.45).toFixed(2)}) 52%, rgba(${dr},${dg},${db},0.08) 74%, transparent 88%)`,
        dotCoreBg: `radial-gradient(circle, #ffffff 0%, #ffffff 34%, rgba(${dr},${dg},${db},1) 76%, rgba(${dr},${dg},${db},0.9) 100%)`,
        glowHeightPx,
        numberStyle: {
          color: config.numberColor,
          fontSize: `${config.numberSizePx}px`,
          textShadow: numberShadow,
        } as React.CSSProperties,
      };
    }, [
      config.dotBloomIntensity,
      config.dotColor,
      config.lineColor,
      config.lineGlowStrength,
      config.lineHeightPx,
      config.numberColor,
      config.numberSizePx,
      config.trackBgColor,
    ]);

    if (!config.enabled) return null;

    return (
      <div
        ref={rootRef}
        onPointerDown={handleMoveStart}
        onPointerMove={handleMoveDrag}
        onPointerUp={handleMoveEnd}
        onPointerCancel={handleMoveEnd}
        style={{
          left: `${config.posX}%`,
          top: `${config.posY}%`,
          width: `${config.widthPct}vw`,
          maxWidth: '100vw',
          opacity: config.opacity,
          transform: `translate3d(-50%, -50%, 0) scale(${config.scale})`,
          transformOrigin: 'center center',
        }}
        title={config.draggable ? 'Drag numbers to move player · Tap line to seek' : 'Tap line to seek'}
        className={`fixed z-20 flex items-center gap-2 px-0.5 py-0.5 select-none pointer-events-auto ${
          config.draggable ? 'cursor-grab active:cursor-grabbing touch-none' : ''
        }`}
      >
        {config.showPlayPauseBtn && (
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            style={{
              color: config.numberColor,
              textShadow: styles.numberStyle.textShadow,
            }}
            className="w-7 h-7 flex items-center justify-center shrink-0 bg-transparent active:scale-90 transition-transform"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        )}

        {/* Left Current Time (Same Style as Right Duration) */}
        <span
          ref={timeRef}
          style={styles.numberStyle}
          className="font-mono-tabular font-bold leading-none tracking-tight shrink-0 min-w-[3.1ch] text-right"
        >
          {formatFreePlayerTime(initialTime)}
        </span>

        {/* Center Neon Glowing Line + GPU-Composited Bloom Scrubber Dot */}
        <div
          ref={trackHitRef}
          data-player-seek="true"
          role="slider"
          aria-label="Free view playback seek bar"
          onPointerDown={handleSeekDown}
          onPointerMove={handleSeekMove}
          onPointerUp={handleSeekEnd}
          onPointerCancel={handleSeekEnd}
          className={`relative flex-1 min-w-[60px] h-[36px] flex items-center touch-none ${
            config.interactiveSeek ? 'cursor-pointer' : 'pointer-events-none'
          }`}
        >
          {/* Ambient neon track halo */}
          <div
            style={{
              height: `${Math.max(8, Math.round(styles.glowHeightPx * 0.72))}px`,
              background: styles.trackGlowHintBg,
            }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full pointer-events-none"
          />

          {/* Unfilled base line */}
          <div
            style={{
              height: `${config.lineHeightPx}px`,
              backgroundColor: styles.trackUnfilledBg,
            }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full pointer-events-none"
          />

          {/* Active Neon Line Glow Layer (GPU transform scaleX) */}
          <div
            ref={glowFillRef}
            style={{
              height: `${styles.glowHeightPx}px`,
              background: styles.activeGlowBg,
              transform: 'scaleX(0)',
              transformOrigin: 'left center',
              willChange: 'transform',
            }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full pointer-events-none"
          />

          {/* Active Neon Line Crisp Core (GPU transform scaleX) */}
          <div
            ref={fillRef}
            style={{
              height: `${config.lineHeightPx}px`,
              background: styles.activeCoreBg,
              transform: 'scaleX(0)',
              transformOrigin: 'left center',
              willChange: 'transform',
            }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full pointer-events-none"
          />

          {/* Scrubber Dot "•" Wrapper (100% width so translate3d(pct%, 0, 0) lands exact on track!) */}
          <div
            ref={dotWrapperRef}
            style={{
              transform: 'translate3d(0%, 0, 0)',
              willChange: 'transform',
            }}
            className="absolute inset-0 pointer-events-none"
          >
            {/* Outer Neon Bloom Halo */}
            <div
              style={{
                left: 0,
                top: '50%',
                width: `${config.dotBloomSizePx}px`,
                height: `${config.dotBloomSizePx}px`,
                background: styles.dotBloomBg,
                transform: 'translate3d(-50%, -50%, 0)',
              }}
              className="absolute rounded-full pointer-events-none"
            />
            {/* Bright Core Dot "•" */}
            <div
              style={{
                left: 0,
                top: '50%',
                width: `${config.dotSizePx}px`,
                height: `${config.dotSizePx}px`,
                background: styles.dotCoreBg,
                transform: 'translate3d(-50%, -50%, 0)',
              }}
              className="absolute rounded-full pointer-events-none"
            />
          </div>
        </div>

        {/* Right Total Duration (Exact Same Style as Left Current Time) */}
        <span
          ref={durationRef}
          style={styles.numberStyle}
          className="font-mono-tabular font-bold leading-none tracking-tight shrink-0 min-w-[3.1ch] text-left"
        >
          {formatFreePlayerTime(initialDuration)}
        </span>
      </div>
    );
  }
);
