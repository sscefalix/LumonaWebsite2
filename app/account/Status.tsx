"use client";
import { useState, type FormEvent } from "react";
import { Check, Pencil } from "lucide-react";
import { Button } from "../components/ui/Button";
import { apiErrorMessage, apiSend } from "../lib/api";

export function Status({ initialDescription }: { initialDescription: string }) {
  const [description, setDescription] = useState(initialDescription);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const value = String(new FormData(event.currentTarget).get("status") ?? "")
      .trim()
      .slice(0, 70);
    setSaving(true);
    setError("");
    try {
      const result = await apiSend<{ description: string }>(
        "/api/me/description",
        "PUT",
        { description: value },
      );
      setDescription(result.description);
      setEditing(false);
    } catch (submitError) {
      setError(apiErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        className="profileStatus"
        aria-label={`Изменить статус: ${description || "Пусто"}`}
        onClick={() => {
          setError("");
          setEditing(true);
        }}
      >
        {description || "Добавить статус"}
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
        defaultValue={description}
        maxLength={70}
        onKeyDown={(event) => {
          if (event.key === "Escape") setEditing(false);
        }}
      />
      <Button
        type="submit"
        iconOnly
        aria-label="Сохранить статус"
        loading={saving}
      >
        <Check size={18} />
      </Button>
      <small>
        {error ? (
          <span role="alert">{error}</span>
        ) : (
          "Сохраняется в профиле Lumona"
        )}
      </small>
    </form>
  );
}
