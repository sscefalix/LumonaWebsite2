import { useId } from "react";
import { ActiveGlass } from "../components/ui/Navigation";

type SwitcherProps = {
  labels: readonly string[];
  value: number;
  choose: (index: number) => void;
};

export function Switcher({ labels, value, choose }: SwitcherProps) {
  const id = useId();
  return (
    <div className="gameTools seasonSwitch">
      {labels.map((label, index) => (
        <button
          type="button"
          key={label}
          aria-pressed={index === value}
          onClick={() => choose(index)}
        >
          {index === value && <ActiveGlass id={id} />}
          {label}
        </button>
      ))}
    </div>
  );
}
