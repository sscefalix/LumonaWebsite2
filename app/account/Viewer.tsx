"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { skinStyle } from "../utils/skin";

const limbs = [
  [4, 0, 8, 8, 8, 0, 0, 32, 0],
  [4, 8, 8, 12, 4, 16, 16, 16, 32],
  [0, 8, 4, 12, 4, 40, 16, 40, 32],
  [12, 8, 4, 12, 4, 32, 48, 48, 48],
  [4, 20, 4, 12, 4, 0, 16, 0, 32],
  [8, 20, 4, 12, 4, 16, 48, 0, 48],
];
const slimLimbs = limbs.map((limb, index) =>
  index === 2
    ? [1, 8, 3, 12, 4, 40, 16, 40, 32]
    : index === 3
      ? [12, 8, 3, 12, 4, 32, 48, 48, 48]
      : limb,
);

function useTexture(source: string) {
  const [resolved, set] = useState({ source: "", slim: false, url: "" });
  useEffect(() => {
    if (!source) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = () =>
      set({ source, slim: false, url: "/images/default-skin.png" });
    img.onload = () => {
      if (img.width !== img.height || img.width % 64 !== 0) {
        set({ source, slim: false, url: "/images/default-skin.png" });
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, 64, 64);
      // У узких рук последние две колонки развёртки прозрачны.
      const slim = ctx
        .getImageData(54, 20, 2, 12)
        .data.every((v, i) => i % 4 !== 3 || !v);
      set({ source, slim, url: source });
    };
    img.src = source;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [source]);
  return resolved.source === source && source
    ? resolved
    : { url: source || "/images/default-skin.png", slim: false };
}

function Block({ part, outer }: { part: number[]; outer: boolean }) {
  const [, , w, h, d, x, y, u, v] = part;
  const faces = [
    [d, d, w, h, 0, 0, d],
    [d + w + d, d, w, h, 180, 0, d],
    [0, d, d, h, -90, 0, w],
    [d + w, d, d, h, 90, 0, w],
    [d, 0, w, d, 0, 90, h],
    [d + w, 0, w, d, 0, -90, h],
  ];
  return (
    <div
      className="skinBlock"
      style={{ transform: outer ? "scale(1.055)" : "none" }}
    >
      {faces.map(([l, t, a, b, ry, rx, z], i) => (
        <i
          key={i}
          style={{
            width: a + "em",
            height: b + "em",
            backgroundPosition:
              -(l + (outer ? u : x)) + "em " + -(t + (outer ? v : y)) + "em",
            transform:
              "translate(-50%,-50%) rotateY(" +
              ry +
              "deg) rotateX(" +
              rx +
              "deg) translateZ(" +
              z / 2 +
              "em)",
          }}
        />
      ))}
    </div>
  );
}
export function Viewer({
  skin,
  upload,
}: {
  skin: string;
  upload?: (v: string) => void;
}) {
  const [angle, turn] = useState([-26, -9]),
    [scale, zoom] = useState(1),
    [pose, play] = useState(0),
    [error, warn] = useState("");
  const clamp = (v: number) => Math.min(1.6, Math.max(0.7, v));
  return (
    <div className="skinStudio">
      <div
        className="turntable"
        tabIndex={0}
        role="group"
        aria-label="Вращение скина мышью или стрелками"
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            turn(([a, b]) => [
              a + e.movementX * 0.85,
              Math.min(60, Math.max(-60, b - e.movementY * 0.55)),
            ]);
        }}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            turn(([x, y]) => [
              x +
                (e.key === "ArrowLeft" ? -12 : e.key === "ArrowRight" ? 12 : 0),
              Math.max(
                -60,
                Math.min(
                  60,
                  y +
                    (e.key === "ArrowUp"
                      ? 10
                      : e.key === "ArrowDown"
                        ? -10
                        : 0),
                ),
              ),
            ]);
          }
        }}
      >
        <SkinModel skin={skin} angle={angle} scale={scale} pose={pose} />
      </div>
      <div className="gameTools">
        {["Ожидание", "Ходьба", "Прыжок"].map((p, i) => (
          <button
            type="button"
            key={p}
            aria-pressed={i === pose}
            onClick={() => play(i)}
          >
            {p}
          </button>
        ))}
        <button
          aria-label="Уменьшить"
          onClick={() => zoom(clamp(scale - 0.15))}
        >
          <ZoomOut size={18} />
        </button>
        <button
          aria-label="Увеличить"
          onClick={() => zoom(clamp(scale + 0.15))}
        >
          <ZoomIn size={18} />
        </button>
        <button
          aria-label="Сбросить вид"
          onClick={() => {
            turn([-26, -9]);
            zoom(1);
            play(0);
          }}
        >
          <RotateCcw size={18} />
        </button>
        {upload && (
          <>
            <label>
              Загрузить скин
              <input
                className="sr-only"
                type="file"
                accept="image/png"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    if (file.type !== "image/png" || file.size > 262144)
                      throw Error();
                    const img = await createImageBitmap(file);
                    if (img.width !== 64 || img.height !== 64) throw Error();
                    const canvas = document.createElement("canvas");
                    canvas.width = canvas.height = 64;
                    canvas.getContext("2d")!.drawImage(img, 0, 0);
                    img.close();
                    upload(canvas.toDataURL());
                    warn("");
                  } catch {
                    warn("Выбери PNG 64 × 64 до 256 КБ.");
                  }
                }}
              />
            </label>
            {skin && <button onClick={() => upload("")}>Вернуть скин</button>}
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function SkinModel({
  skin,
  angle,
  scale = 1,
  pose,
}: {
  skin: string;
  angle?: number[];
  scale?: number;
  pose?: number;
}) {
  const texture = useTexture(skin);
  return (
    <div
      className="avatar3"
      data-model={texture.slim ? "slim" : "classic"}
      data-pose={pose}
      style={{
        ...skinStyle(texture.url),
        transform: angle
          ? "scale(" +
            scale +
            ") rotateX(" +
            angle[1] +
            "deg) rotateY(" +
            angle[0] +
            "deg)"
          : undefined,
      }}
    >
      {(texture.slim ? slimLimbs : limbs).map((part, i) => (
        <div
          className={"skinPart limb" + i}
          key={i}
          style={
            {
              left: part[0] + "em",
              top: part[1] + "em",
              width: part[2] + "em",
              height: part[3] + "em",
            } as CSSProperties
          }
        >
          <Block part={part} outer={false} />
          <Block part={part} outer />
        </div>
      ))}
    </div>
  );
}
