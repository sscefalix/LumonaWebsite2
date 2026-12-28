import type { Step } from "../../content";

type StepListProps = {
  steps: readonly Step[];
  current: number;
  onSelect: (index: number) => void;
};

export function StepList({ steps, current, onSelect }: StepListProps) {
  return (
    <>
      {steps.map(([title, description], index) => (
        <div
          className="stop"
          data-reveal=""
          data-delay={index * 65}
          data-complete={index < current}
          key={title}
        >
          <button
            type="button"
            aria-pressed={index === current}
            onClick={() => onSelect(index)}
          >
            <span className="number">{index + 1}</span>
            <span>
              <b>{title}</b>
              <span className="detail">
                <span>{description}</span>
              </span>
            </span>
          </button>
        </div>
      ))}
    </>
  );
}
