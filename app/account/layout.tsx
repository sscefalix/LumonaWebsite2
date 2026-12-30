import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Header } from "../components/sections/Header";
import { MotionProvider } from "../components/ui/MotionProvider";
import { skinUrlForPlayer } from "../lib/format";
import { getCurrentAuthUser } from "../../server/modules/auth/current-user";
import { Dashboard } from "./Dashboard";
import "./account.css";
import "./panel.css";

export const metadata: Metadata = {
  title: "Личный кабинет — Lumona SMP",
  robots: { index: false },
};

export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentAuthUser();
  if (!user) redirect("/login");
  if (!user.linked || !user.minecraft) redirect("/verify");
  const player = user.minecraft.player;

  return (
    <MotionProvider>
      <Header skin={skinUrlForPlayer(player)} />
      <main className="accountPage">
        <Dashboard user={user}>{children}</Dashboard>
      </main>
    </MotionProvider>
  );
}
