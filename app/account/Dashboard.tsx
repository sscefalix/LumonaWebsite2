"use client";
import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import type { AuthUser } from "../lib/types";
import { AccountSidebar } from "./AccountSidebar";
import { AccountData } from "./AccountData";
import { AccountPanels } from "./AccountPanels";
import { sectionFor } from "./profile";
import { useTabTransition } from "./useTabTransition";

export function Dashboard({
  user,
  children,
}: {
  user: AuthUser;
  children?: ReactNode;
}) {
  const player = user.minecraft?.player ?? user.username;
  const { tab, body, leaving } = useTabTransition(
    sectionFor(useSelectedLayoutSegment()),
  );
  return (
    <AccountData key={JSON.stringify([user.id, player])}>
      <div className="accountLayout">
        <AccountSidebar player={player} />
        <div
          className="accountBody"
          ref={body}
          inert={leaving}
          aria-busy={leaving}
        >
          <AccountPanels tab={tab} player={player} user={user} />
          {children}
        </div>
      </div>
    </AccountData>
  );
}
