"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { DAYS, WEEKS } from "./profile";

type Week = 0 | 1;

export function Activity() {
  const [week, setWeek] = useState<Week>(1);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const hours: readonly number[] = WEEKS[week];
  const totalHours = hours.reduce((sum, value) => sum + value, 0);

  function showWeek(next: Week) {
    setWeek(next);
    setSelectedDay(null);
  }

  return (
    <section className="accountCard">
      <div className="accountRow">
        <h2>
          <Clock3 />
          Время в игре
        </h2>
        <div className="weekPicker">
          <button
            type="button"
            aria-label="Предыдущая неделя"
            disabled={week === 0}
            onClick={() => showWeek(0)}
          >
            <ChevronLeft size={18} />
          </button>
          {week === 1 ? "Эта неделя" : "Прошлая"}
          <button
            type="button"
            aria-label="Следующая неделя"
            disabled={week === 1}
            onClick={() => showWeek(1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="hoursTotal" aria-live="polite">
        {selectedDay === null ? totalHours : hours[selectedDay]} ч{" "}
        <small>{selectedDay === null ? "за неделю" : DAYS[selectedDay]}</small>
      </div>
      <div className="hoursChart">
        {hours.map((value, index) => (
          <button
            type="button"
            key={DAYS[index]}
            aria-label={`${DAYS[index]}: ${value} ч`}
            aria-pressed={selectedDay === index}
            onClick={() =>
              setSelectedDay((current) => (current === index ? null : index))
            }
          >
            <span>
              <i style={{ height: `${(value / 6) * 100}%` }} />
            </span>
            {DAYS[index]}
          </button>
        ))}
      </div>
    </section>
  );
}
