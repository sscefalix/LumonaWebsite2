import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { FaDiscord } from "react-icons/fa";
import { Button } from "../components/ui/Button";
import { Logo } from "../components/ui/Logo";
import { ThemeToggle } from "../components/ui/ThemeToggle";
import { getCurrentAuthUser } from "../../server/modules/auth/current-user";
import { LoginPanel } from "./LoginPanel";
import "./login.css";

export const metadata: Metadata = {
  title: "Вход — Lumona SMP",
  robots: { index: false },
};

function errorMessage(error: string | string[] | undefined): string | null {
  const code = Array.isArray(error) ? error[0] : error;
  if (!code) return null;
  if (code === "join-failed") {
    return "Discord не смог автоматически добавить тебя на сервер Lumona. Попробуй войти ещё раз или напиши администратору.";
  }
  if (code === "access_denied") {
    return "Ты отменил доступ в окне Discord. Попробуй ещё раз.";
  }
  return "Не удалось подтвердить вход через Discord. Попробуй ещё раз.";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const user = await getCurrentAuthUser();
  if (user) redirect(user.linked ? "/account" : "/verify");
  const { error } = await searchParams;
  const message = errorMessage(error);

  return (
    <main className="loginPage">
      <div className="loginNav">
        <a href="/">
          <ArrowLeft size={19} />
          На главную
        </a>
        <ThemeToggle />
      </div>
      <LoginPanel>
        <div className="loginContent">
          <Logo />
          <h1>
            Вход в <em>Lumona</em>
          </h1>
          <p>
            Используй аккаунт Discord, чтобы войти в личный кабинет игрока.
            Пароль на сайте не нужен.
          </p>
          <Button
            fullWidth
            size="lg"
            href="/api/auth/discord/login"
            startIcon={<FaDiscord size={25} />}
          >
            Войти через Discord
          </Button>
          {message && (
            <p role="alert" className="loginError">
              {message}
            </p>
          )}
        </div>
      </LoginPanel>
    </main>
  );
}
