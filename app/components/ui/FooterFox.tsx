"use client";
import type { PointerEvent } from "react";

function Eye({ position }: { position: string }) {
  return (
    <g transform={position}>
      <g className="foxEye">
        <path
          d="M-52 -42H-40V-55H40V-42H52V12H40V23H-40V12H-52Z"
          fill="var(--fox-lid)"
        />
        <path d="M-43 -38H43V9H32V15H-32V9H-43Z" fill="var(--fox-iris)" />
        <g className="foxGaze">
          <rect
            x="-33"
            y="-46"
            width="66"
            height="54"
            fill="var(--fox-pupil)"
          />
          <rect x="-28" y="-42" width="22" height="22" fill="var(--white)" />
          <rect x="11" y="-12" width="12" height="12" fill="var(--white)" />
        </g>
      </g>
    </g>
  );
}

export function FooterFox() {
  function look(event: PointerEvent<HTMLDivElement>) {
    const fox = event.currentTarget;
    const rect = fox.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    fox.style.setProperty("--gaze-x", x * 12 - y * 4 + "px");
    fox.style.setProperty("--gaze-y", y * 7 + x * 3 + "px");
  }
  return (
    <div className="footerFox" onPointerMove={look}>
      <div className="foxPose">
        <img src="/fox.webp" alt="" loading="lazy" draggable={false} />
        <svg viewBox="0 0 724 724" aria-hidden="true">
          <Eye position="translate(249 365) rotate(-15)" />
          <Eye position="translate(410 301) rotate(-30) scale(.86 1)" />
        </svg>
      </div>
    </div>
  );
}
