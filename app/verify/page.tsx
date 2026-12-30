import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Header } from "../components/sections/Header";
import { getCurrentAuthUser } from "../../server/modules/auth/current-user";
import { VerifyForm } from "./VerifyForm";
import "./verify.css";

export const metadata: Metadata = {
  title: "Привязка Minecraft — Lumona SMP",
  robots: { index: false },
};

export default async function VerifyPage() {
  const user = await getCurrentAuthUser();
  if (!user) redirect("/login");
  if (user.linked && user.minecraft) redirect("/account");

  return (
    <>
      <Header />
      <main className="verifyPage">
        <div className="verifyIntro">
          <small>Привязка аккаунта</small>
          <h1>
            Привяжи <span>Minecraft</span>
          </h1>
          <p>
            Твой Discord-аккаунт ещё не связан с Minecraft. Привяжи игровой
            аккаунт, чтобы открыть профиль, банк и наказания.
          </p>
        </div>
        <VerifyForm />
      </main>
    </>
  );
}
