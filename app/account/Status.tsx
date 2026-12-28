"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Check, Pencil } from "lucide-react";
import { Button } from "../components/ui/Button";
import { INITIAL_STATUS } from "./profile";

export function Status({ storageKey }: { storageKey: string }) {
  const [status, setStatus] = useState(INITIAL_STATUS);
  const [editing, setEditing] = useState(false);
  const [warning, setWarning] = useState(false);

  useEffect(() => {
    try {
      setStatus(localStorage.getItem(storageKey) || INITIAL_STATUS);
    } catch {
      setWarning(true);
    }
  }, [storageKey]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value =
      String(new FormData(event.currentTarget).get("status") ?? "").trim() ||
      INITIAL_STATUS;
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      setWarning(true);
    }
    setStatus(value);
    setEditing(false);
  }

  if (!editing) {
    return (
      <button
        type="button"
        className="profileStatus"
        aria-label={`Изменить статус: ${status}`}
        onClick={() => setEditing(true)}
      >
        {status}
        <Pencil size={15} />
      </button>
    );
  }

  return (
    <form className="profileEditor" onSubmit={handleSubmit}>
      <input
        autoFocus
        aria-label="Статус игрока"
        name="status"
        defaultValue={status}
        maxLength={54}
        onKeyDown={(event) => {
          if (event.key === "Escape") setEditing(false);
        }}
      />
      <Button type="submit" iconOnly aria-label="Сохранить статус">
        <Check size={18} />
      </Button>
      <small>
        {warning ? "Сохранение недоступно" : "Сохраняется на этом устройстве"}
      </small>
    </form>
  );
}
