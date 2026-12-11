"use client";

import React, { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import styles from "./thinking-control.module.scss";
import {
  THINKING_LEVELS,
  THINKING_MODES,
  getThinkingLevelInfo,
  getThinkingModeInfo,
  normalizeThinkingLevel,
} from "../utils/thinking";
import type { ThinkingMode } from "../store/config";

type Particle = {
  x: number;
  y: number;
  vx: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  orbit: number;
};

const TRACK_PADDING = 12;
const RAIL_Y = 41;
const MAX_LEVEL = THINKING_LEVELS.length - 1;

export function ThinkingControl(props: {
  mode: ThinkingMode;
  level: number;
  onChange: (mode: ThinkingMode, level: number) => void;
  disabled?: boolean;
}) {
  const level = normalizeThinkingLevel(props.level);
  const levelInfo = getThinkingLevelInfo(level);
  const modeInfo = getThinkingModeInfo(props.mode);
  const pct = level / MAX_LEVEL;

  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const levelRef = useRef(level);
  const draggingRef = useRef(false);
  const burstRef = useRef(0);

  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    levelRef.current = level;
  }, [level]);

  const initParticles = (width: number, height: number) => {
    const count = Math.max(28, Math.min(56, Math.round(width / 9)));
    particlesRef.current = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0.08 + Math.random() * 0.22,
      size: 0.7 + Math.random() * 1.7,
      alpha: 0.12 + Math.random() * 0.42,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.1,
      orbit: 0.2 + Math.random() * 0.8,
    }));
  };

  useEffect(() => {
    const track = trackRef.current;
    const canvas = canvasRef.current;
    if (!track || !canvas) return;

    const resize = () => {
      const rect = track.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      sizeRef.current = { width, height, dpr };

      if (particlesRef.current.length === 0) {
        initParticles(width, height);
      } else {
        for (const particle of particlesRef.current) {
          particle.x = Math.min(particle.x, width);
          particle.y = Math.min(particle.y, height);
        }
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(track);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let frame = 0;
    let disposed = false;

    const draw = (now: number) => {
      if (disposed) return;
      const { width, height, dpr } = sizeRef.current;
      if (width <= 0 || height <= 0) {
        frame = requestAnimationFrame(draw);
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const currentLevel = levelRef.current;
      const thumbX =
        TRACK_PADDING +
        (width - TRACK_PADDING * 2) * (currentLevel / MAX_LEVEL);
      const time = reduceMotion ? 0 : now / 1000;
      const burstAge = now - burstRef.current;
      const burst = burstAge >= 0 && burstAge < 700 ? 1 - burstAge / 700 : 0;
      const isDragging = draggingRef.current;

      for (const particle of particlesRef.current) {
        if (!reduceMotion) {
          particle.x += particle.vx * (isDragging ? 2.4 : 1);
          if (particle.x > width) particle.x -= width;
          if (particle.x < 0) particle.x += width;
        }

        const distance = Math.abs(particle.x - thumbX);
        const near = Math.max(0, 1 - distance / 96);
        const y =
          RAIL_Y +
          Math.sin(time * particle.speed + particle.phase) *
            15 *
            particle.orbit;
        const alpha = Math.min(
          1,
          particle.alpha * (0.3 + near * 0.95 + burst * near * 0.9),
        );
        const radius =
          particle.size * (1 + near * 0.9 + burst * near * 1.8);

        ctx.beginPath();
        ctx.arc(particle.x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(29, 147, 171, ${alpha})`;
        ctx.fill();
      }

      const halo = ctx.createRadialGradient(
        thumbX,
        RAIL_Y,
        0,
        thumbX,
        RAIL_Y,
        36,
      );
      halo.addColorStop(
        0,
        `rgba(29, 147, 171, ${0.2 + (isDragging ? 0.14 : 0) + burst * 0.12})`,
      );
      halo.addColorStop(1, "rgba(29, 147, 171, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(thumbX, RAIL_Y, 36, 0, Math.PI * 2);
      ctx.fill();

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
    };
  }, []);

  const updateLevel = (next: number) => {
    const normalized = normalizeThinkingLevel(next);
    if (normalized === level) return;
    burstRef.current = performance.now();
    props.onChange(props.mode, normalized);
  };

  const levelFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return level;
    const rect = track.getBoundingClientRect();
    const usable = Math.max(1, rect.width - TRACK_PADDING * 2);
    const ratio = Math.max(
      0,
      Math.min(1, (clientX - rect.left - TRACK_PADDING) / usable),
    );
    return Math.round(ratio * MAX_LEVEL);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (props.disabled) return;
    event.preventDefault();
    trackRef.current?.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setDragging(true);
    updateLevel(levelFromClientX(event.clientX));
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || props.disabled) return;
    updateLevel(levelFromClientX(event.clientX));
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    setDragging(false);
    try {
      trackRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // pointer capture may already be released
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (props.disabled) return;
    let next = level;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = level - 1;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = level + 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = MAX_LEVEL;
        break;
      default:
        return;
    }
    event.preventDefault();
    updateLevel(next);
  };

  return (
    <div className={clsx(styles.wrap, props.disabled && styles.disabled)}>
      <div className={styles.modeRow}>
        <div className={styles.modeText}>
          <div className={styles.modeLabel}>思考程序</div>
          <div className={styles.modeDesc}>{modeInfo.description}</div>
        </div>
        <select
          className={styles.modeSelect}
          aria-label="思考程序"
          value={props.mode}
          disabled={props.disabled}
          onChange={(event) =>
            props.onChange(event.currentTarget.value as ThinkingMode, level)
          }
        >
          {THINKING_MODES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.levelRow}>
        <span className={styles.levelLabel}>思考强度</span>
        <span className={styles.levelValue}>
          {props.mode === "auto" ? "模型默认" : levelInfo.label}
        </span>
      </div>

      <div
        ref={trackRef}
        className={clsx(styles.track, dragging && styles.dragging)}
        role="slider"
        tabIndex={props.disabled ? -1 : 0}
        aria-label="思考强度"
        aria-valuemin={0}
        aria-valuemax={MAX_LEVEL}
        aria-valuenow={level}
        aria-valuetext={`${modeInfo.shortLabel} · ${levelInfo.label}`}
        aria-disabled={props.disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKeyDown}
        style={{ "--pct": pct } as React.CSSProperties}
      >
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
        <div className={styles.rail}>
          <div
            className={styles.progress}
            style={{ width: `calc((100% - 24px) * ${pct})` }}
          />
        </div>
        <div
          className={styles.thumb}
          style={{ left: `calc(12px + (100% - 24px) * ${pct})` }}
        >
          <span className={styles.thumbCore} />
        </div>
        <div className={styles.labels}>
          {THINKING_LEVELS.map((item) => (
            <span
              key={item.key}
              className={clsx(
                styles.label,
                item.value === level && styles.active,
              )}
              aria-hidden="true"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => updateLevel(item.value)}
            >
              {item.label}
            </span>
          ))}
        </div>
      </div>

      <div className={styles.hint}>
        {props.mode === "auto"
          ? "自动模式不发送思考参数；切换到具体思考程序后，滑块才会生效。"
          : `${modeInfo.shortLabel} · ${levelInfo.label}${
              levelInfo.value > 0 ? ` · effort=${levelInfo.effort}` : ""
            }`}
      </div>
    </div>
  );
}
