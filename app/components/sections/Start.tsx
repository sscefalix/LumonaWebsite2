"use client";
import { CopyIP } from "../ui/CopyButton";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { steps } from "../../content";
import { ip, version } from "../../server";
import { Button } from "../ui/Button";
import { StepList } from "../ui/StepList";
import { StepPreview } from "../ui/StepPreview";

const CAPTIONS = [`Java Edition ${version}`, ip, "Lumona SMP"] as const;

function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

export function Start() {
  const [current, setCurrent] = useState(0);
  const total = steps.length;

  function move(offset: number) {
    setCurrent((index) => wrapIndex(index + offset, total));
  }

  return (
    <section id="start">
      <h2 data-reveal="">Как начать играть?</h2>
      <div className="onboard" data-reveal="">
        <div className="route">
          <StepList steps={steps} current={current} onSelect={setCurrent} />
          <div className="gameActions" data-reveal="" data-delay="120">
            <CopyIP />
            <Button
              endIcon={<ArrowRight size={17} aria-hidden />}
              onClick={() => move(1)}
            >
              {current === total - 1 ? "Сначала" : "Далее"}
            </Button>
          </div>
        </div>
        <StepPreview
          total={total}
          onMove={move}
          current={current}
          image={`/step${current}.webp`}
          caption={CAPTIONS[current] ?? ""}
        />
      </div>
    </section>
  );
}
