"use client";
import { Skeleton } from "../components/ui/Skeleton";
import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCw } from "lucide-react";
import type { Outfit } from "../lib/types";
import {
  createWardrobeScene,
  drawWardrobe,
  type RenderPart,
} from "./wardrobeRenderer";

type WardrobePreviewProps = {
  player: string;
  outfit: Outfit;
};

export function WardrobePreview({ player, outfit }: WardrobePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<{
    parts: RenderPart[];
    fallback: boolean;
  } | null>(null);
  const [angle, setAngle] = useState(0.18);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [fallback, setFallback] = useState(false);
  const lastX = useRef(0);

  const load = useMemo(() => createWardrobeScene(player), [player]);

  useEffect(() => {
    let stale = false;
    setFailed(false);
    setLoading(true);
    load(outfit)
      .then((result) => {
        if (stale) return;
        setScene(result);
        setFallback(result.fallback);
      })
      .catch(() => {
        if (!stale) setFailed(true);
      })
      .finally(() => {
        if (!stale) setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [load, outfit]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scene) return;
    drawWardrobe(canvas, scene.parts, angle, zoom);
  }, [scene, angle, zoom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setZoom((value) =>
        Math.max(
          0.65,
          Math.min(1.6, value + (event.deltaY > 0 ? -0.08 : 0.08)),
        ),
      );
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, []);

  function resize(step: number) {
    setZoom((value) => Math.max(0.65, Math.min(1.6, value + step)));
  }

  return (
    <div className="wardrobeStage">
      <div className="wardrobeControls">
        <button
          type="button"
          aria-label="Уменьшить"
          onClick={() => resize(-0.1)}
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          aria-label="Увеличить"
          onClick={() => resize(0.1)}
        >
          <Plus size={16} />
        </button>
        <button
          type="button"
          aria-label="Вернуть ракурс"
          onClick={() => {
            setAngle(0.18);
            setZoom(1);
          }}
        >
          <RotateCw size={16} />
        </button>
      </div>
      <div className="wardrobeFloor" aria-hidden="true" />
      {outfit.trail && (
        <img
          className="wardrobeTrail"
          src={`/images/cosmetics/${outfit.trail}.png`}
          alt=""
        />
      )}
      <canvas
        ref={canvasRef}
        width={640}
        height={800}
        tabIndex={0}
        aria-label={`Примерка для ${player}. Поворот стрелками влево и вправо.`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          lastX.current = event.clientX;
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const delta = event.clientX - lastX.current;
          lastX.current = event.clientX;
          setAngle((value) => value + delta * 0.016);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            setAngle((value) => value - 0.25);
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            setAngle((value) => value + 0.25);
          }
        }}
      />
      {loading && (
        <div
          className="wardrobeLoading"
          role="status"
          aria-label="Загрузка модели"
        >
          <Skeleton width={62} height={62} radius={9} />
          <Skeleton width={110} height={86} radius={12} />
          <Skeleton width={60} height={86} radius={9} />
        </div>
      )}
      <p className="wardrobeHint">
        {failed
          ? "Не удалось загрузить модель"
          : fallback
            ? "Скин недоступен · манекен"
            : "Потяни, чтобы повернуть"}
      </p>
    </div>
  );
}
