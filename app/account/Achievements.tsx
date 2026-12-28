import { Check, Trophy } from "lucide-react";
import { goals } from "./profile";

export function Achievements() {
  return (
    <section className="accountCard">
      <h2>
        <Trophy />
        Достижения
      </h2>
      {goals.map((goal, index) => (
        <div className="goal" key={goal.name}>
          <img src={`/item${index}.webp`} alt="" />
          <div>
            <div className="accountRow">
              <strong>{goal.name}</strong>
              {goal.count === goal.total ? (
                <Check size={18} />
              ) : (
                <small>
                  {goal.count} / {goal.total}
                </small>
              )}
            </div>
            <small>{goal.description}</small>
            <progress
              aria-label={goal.name}
              value={goal.count}
              max={goal.total}
            />
          </div>
        </div>
      ))}
    </section>
  );
}
