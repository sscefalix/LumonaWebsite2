"use client";
import { memo, useId, type CSSProperties } from "react";

const SNOWFLAKES = Array.from({ length: 104 }, (_, index) => ({
  x: (index * 137 + index * index * 3) % 239,
  y: (index * 31 + index * index) % 37,
  opacity: index % 3 === 0 ? 1 : 0.42,
}));

const HILL_COLORS = ["#466688", "#294363", "#192e4a"] as const;

const HILLS = HILL_COLORS.map((fill, layer) =>
  Array.from({ length: 120 }, (_, index) => {
    const height = Math.round(
      23 +
        layer * 9 +
        5 * Math.sin(index * 0.18 + layer * 4) +
        3 * Math.cos(index * 0.32 + layer) +
        Math.sin(index * 37) * 1.3,
    );
    return {
      x: index * 2,
      y: height,
      fill,
      stroke: layer === 0 && height < 21 ? "#d5eaff" : "none",
    };
  }),
);

const TREE_POSITIONS = [
  2, 9, 15, 51, 60, 74, 89, 101, 109, 118, 149, 164, 170, 182, 193, 201, 208,
  215, 223, 232, 239,
] as const;
const TREE_SCALES = [1.4, 0.7, 1, 0.6] as const;
const TREES = TREE_POSITIONS.map((x, index) => {
  const scale = TREE_SCALES[index % TREE_SCALES.length];
  return {
    x,
    transform: `translate(${x} 46) scale(${scale}) translate(0 -15)`,
  };
});

// Один пиксель пейзажа соответствует одной единице viewBox.
export const Winter = memo(function Winter() {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className="winter"
      viewBox="0 0 240 52"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden
    >
      <defs>
        <linearGradient id={`${id}sky`} x2="0" y2="1">
          <stop stopColor="#0d1733" />
          <stop offset="1" stopColor="#5c98bc" />
        </linearGradient>
        <radialGradient id={`${id}light`}>
          <stop stopColor="#bcfaff" />
          <stop offset="1" stopColor="#499fea" stopOpacity="0" />
        </radialGradient>
        <g id={`${id}fir`}>
          <path
            fill="#102037"
            d="M0 0h1v3h1v3h1v2h-1v2h2v3h-3v2h-1v-2h-3v-3h2V8h-1V6h1V3h1z"
          />
          <path
            fill="#bad5f0"
            d="M0 0h1v3h1v2h-1V4h-1v2h-1V3h1zM-2 7h2v1h-2zM-3 10h2v1h-2z"
          />
        </g>
      </defs>
      <rect width="240" height="52" fill={`url(#${id}sky)`} />
      <circle cx="157" cy="15" r="26" fill={`url(#${id}light)`} />
      <path
        fill="#e1faff"
        d="M154 9h6v1h2v2h1v6h-1v2h-2v1h-6v-1h-2v-2h-1v-6h1v-2h2z"
      />
      {SNOWFLAKES.map((flake, index) => (
        <rect
          key={index}
          x={flake.x}
          y={flake.y}
          width="1"
          height="1"
          fill="#fff"
          opacity={flake.opacity}
        />
      ))}
      {HILLS.map((rects, layer) => (
        <g key={layer}>
          {rects.map((rect, index) => (
            <rect
              key={index}
              x={rect.x}
              y={rect.y}
              width="2"
              height="40"
              fill={rect.fill}
              stroke={rect.stroke}
              strokeDasharray="2 100"
            />
          ))}
        </g>
      ))}
      <path fill="#13223d" d="M128 35h15v11h-15zM140 29h2v7h-2z" />
      <path
        fill="#d2e7ff"
        d="M125 36v-2h2v-2h2v-2h2v-2h2v-2h4v2h2v2h2v2h2v2h2v2h-4v-2h-2v-2h-2v-2h-4v2h-2v2h-2v2z"
      />
      <path fill="#ffce88" d="M130 38h2v3h-2zM138 38h2v3h-2zM134 32h2v2h-2z" />
      {TREES.map((tree) => (
        <use key={tree.x} href={`#${id}fir`} transform={tree.transform} />
      ))}
      <path fill="#dfedff" d="M0 44h56v1h70v-1h32v1h54v-1h28v8H0z" />
      <path fill="#a2bcda" d="M0 48h240v4H0z" />
    </svg>
  );
});

const SKIN_PARTS = [
  [4, 0, 8, 8, 8, 8, 40, 8],
  [4, 8, 8, 12, 20, 20, 20, 36],
  [0, 8, 4, 12, 44, 20, 44, 36],
  [12, 8, 4, 12, 36, 52, 52, 52],
  [4, 20, 4, 12, 4, 20, 4, 36],
  [8, 20, 4, 12, 20, 52, 4, 52],
] as const;

const SKIN_STYLES: CSSProperties[] = SKIN_PARTS.map(
  ([x, y, width, height, u, v, a, b]) => {
    const backgroundPosition = [
      [a, b],
      [u, v],
    ]
      .map(
        ([left, top]) =>
          `${(left / (64 - width)) * 100}% ${(top / (64 - height)) * 100}%`,
      )
      .join(",");
    return {
      left: `${(x / 16) * 100}%`,
      top: `${(y / 32) * 100}%`,
      width: `${(width / 16) * 100}%`,
      height: `${(height / 32) * 100}%`,
      backgroundSize: `${6400 / width}% ${6400 / height}%`,
      backgroundPosition,
    };
  },
);

export const Skin = memo(function Skin() {
  return (
    <span className="fullSkin" aria-hidden>
      {SKIN_STYLES.map((style, index) => (
        <i key={index} style={style} />
      ))}
    </span>
  );
});
