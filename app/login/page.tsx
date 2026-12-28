import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { FaDiscord } from "react-icons/fa";
import { Button } from "../components/ui/Button";
import { Logo } from "../components/ui/Logo";
import { ThemeToggle } from "../components/ui/ThemeToggle";
import { currentPlayer } from "./session";
import { login, preview } from "./actions";
import { LoginPanel } from "./LoginPanel";
import "./login.css";

export const metadata: Metadata = {
  title: "Личный кабинет — Lumona",
  robots: { index: false },
};

const ERROR_MESSAGES: Record<string, string> = {
  config: "Вход через Discord пока не настроен.",
  discord: "Вход не завершён. Попробуй ещё раз.",
};
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await currentPlayer()) redirect("/account");
  const { error } = await searchParams;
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
          <p>Используй аккаунт Discord, чтобы войти в личный кабинет игрока.</p>
          <form action={login}>
            <Button
              fullWidth
              size="lg"
              type="submit"
              startIcon={<FaDiscord size={25} />}
            >
              Войти через Discord
            </Button>
          </form>
          <form action={preview} className="mt-3">
            <Button fullWidth variant="secondary" type="submit">
              Открыть демо-кабинет
            </Button>
          </form>
          {error && (
            <p role="alert">
              {ERROR_MESSAGES[error] ?? "Вход не завершён. Попробуй ещё раз."}
            </p>
          )}
        </div>
      </LoginPanel>
    </main>
  );
}
