import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { currentPlayer, previewEnabled } from "../login/session";
import { Header } from "../components/sections/Header";
import { MotionProvider } from "../components/ui/MotionProvider";
import { Dashboard } from "./Dashboard";
import "./account.css";

export const metadata: Metadata = {
  title: "Личный кабинет — Lumona",
  robots: { index: false },
};

export default async function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  const player = await currentPlayer();
  if (!player && !(await previewEnabled())) redirect("/login");

  return (
    <MotionProvider>
      <Header signedIn />
      <main className="accountPage">
        <Dashboard
          name={player?.name ?? "Lumi"}
          profileKey={player?.id ?? "demo"}
        >
          {children}
        </Dashboard>
      </main>
    </MotionProvider>
  );
}
