"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleCheck, Gamepad2, KeyRound, LogOut } from "lucide-react";
import { Button } from "../components/ui/Button";
import { apiErrorMessage, apiFetch, apiSend } from "../lib/api";
import type { VerifyState } from "../lib/types";
import { logout } from "../login/actions";

const CHECK_INTERVAL_MS = 5000;

export function VerifyForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [linked, setLinked] = useState<{ player: string } | null>(null);
  const linkedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let busy = false;

    async function checkStatus() {
      if (busy || linkedRef.current) return;
      busy = true;
      try {
        const state = await apiFetch<VerifyState>("/api/me/verify");
        if (
          !cancelled &&
          state.linked &&
          state.minecraft &&
          !linkedRef.current
        ) {
          linkedRef.current = true;
          router.replace("/account");
        }
      } catch {
        // Временная ошибка сети — повторим при следующей проверке.
      } finally {
        busy = false;
      }
    }

    const timer = window.setInterval(
      () => void checkStatus(),
      CHECK_INTERVAL_MS,
    );
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError("");
    setFieldError("");
    const value = code.trim();
    if (!value) {
      setFieldError("Введи код из Minecraft");
      return;
    }
    setSubmitting(true);
    try {
      const state = await apiSend<VerifyState>("/api/me/verify", "POST", {
        code: value,
      });
      if (!state.linked || !state.minecraft) {
        throw new Error("Unexpected verify response");
      }
      linkedRef.current = true;
      setLinked(state.minecraft);
    } catch (submitError) {
      setError(apiErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  }

  if (linked) {
    return (
      <section className="verifyCard verifySuccess" role="status">
        <span className="verifyIcon" aria-hidden="true">
          <CircleCheck size={28} />
        </span>
        <div>
          <small>Готово</small>
          <h2>Minecraft-аккаунт привязан</h2>
          <p>
            Ник <strong>{linked.player}</strong> теперь связан с твоим Discord.
          </p>
        </div>
        <Button href="/account">Перейти в профиль</Button>
      </section>
    );
  }

  return (
    <div className="verifyGrid">
      <ol className="verifySteps" aria-label="Как привязать аккаунт">
        <li>
          <span className="verifyStepIcon" aria-hidden="true">
            <Gamepad2 size={20} />
          </span>
          <div>
            <strong>01 · Зайди на сервер</strong>
            <p>
              Подключись к серверу Lumona. Если аккаунт ещё не привязан, тебя
              выкинет с сервера и покажет код на экране.
            </p>
          </div>
        </li>
        <li>
          <span className="verifyStepIcon" aria-hidden="true">
            <KeyRound size={20} />
          </span>
          <div>
            <strong>02 · Введи код</strong>
            <p>
              Введи код в бота или на сайте — аккаунты свяжутся автоматически.
            </p>
          </div>
        </li>
      </ol>
      <div className="verifyCard verifyForm">
        <form onSubmit={submit}>
          <div>
            <h2>Код из игры</h2>
            <p>Код появляется на экране при входе на сервер</p>
          </div>
          <label>
            Код из Minecraft
            <input
              type="text"
              value={code}
              placeholder="Например, A1B2C3"
              maxLength={64}
              autoComplete="one-time-code"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={Boolean(fieldError) || undefined}
              onChange={(event) => {
                setCode(event.target.value);
                setFieldError("");
                setError("");
              }}
            />
            {fieldError && <small role="alert">{fieldError}</small>}
          </label>
          {error && (
            <p className="verifyError" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" fullWidth disabled={submitting}>
            {submitting ? "Привязываем…" : "Привязать аккаунт"}
          </Button>
        </form>
        <form action={logout}>
          <Button
            type="submit"
            variant="secondary"
            fullWidth
            startIcon={<LogOut size={15} />}
          >
            Выйти из Discord
          </Button>
        </form>
        <Link href="/" className="verifyBack">
          На главную
        </Link>
      </div>
    </div>
  );
}
