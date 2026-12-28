"use client";
import { useEffect, useRef, useState } from "react";
import "./NumberPopIn.css";

type DigitFrame = { current: string; previous: string };

export function NumberPopIn({ value }: { value: number }) {
  const digits = String(value);
  const groupRef = useRef<HTMLSpanElement>(null);
  const [frame, setFrame] = useState<DigitFrame>({
    current: digits,
    previous: digits,
  });

  useEffect(() => {
    if (frame.current === frame.previous) return;
    const group = groupRef.current;
    if (!group) return;

    let active = true;
    const transitions = group.getAnimations({ subtree: true });
    Promise.allSettled(transitions.map((animation) => animation.finished)).then(
      () => {
        if (active) setFrame({ current: digits, previous: digits });
      },
    );
    return () => {
      active = false;
    };
  }, [digits, frame]);

  if (frame.current !== digits) {
    setFrame({ current: digits, previous: frame.current });
  }

  return (
    <>
      <span className="sr-only">{digits}</span>
      <span
        className="t-digit-group is-animating"
        ref={groupRef}
        aria-hidden="true"
        key={digits}
      >
        {[...digits].map((digit, index) => {
          const place = digits.length - 1 - index;
          const previousDigit = frame.previous.at(-1 - place);
          if (previousDigit === digit || !/\d/.test(digit)) {
            return (
              <span className="t-digit" key={place} data-same="">
                {digit}
              </span>
            );
          }
          return (
            <span
              className="t-digit-slot"
              key={place}
              data-stagger={place < 2 ? 2 - place : undefined}
            >
              {previousDigit && (
                <span className="t-digit-old">{previousDigit}</span>
              )}
              <span className="t-digit">{digit}</span>
            </span>
          );
        })}
      </span>
    </>
  );
}
