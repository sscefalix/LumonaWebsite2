import { Avatar } from "../components/ui/Avatar";
import Link from "next/link";
import { sections } from "./profile";

import { ChevronRight } from "lucide-react";
import { AccountMenu } from "../components/ui/AccountMenu";
import { logout } from "../login/actions";
import { skinUrlForPlayer } from "../lib/format";
export function AccountSidebar({ player }: { player: string }) {
  return (
    <aside className="profileSide">
      <Link
        className="sideUser"
        href={sections.overview.href}
        scroll={false}
        title="Обзор профиля"
      >
        <Avatar skin={skinUrlForPlayer(player)} />
        <div>
          <strong>{player}</strong>
          <small>Личный кабинет</small>
        </div>
        <ChevronRight className="sideArrow" size={17} aria-hidden />
      </Link>
      <AccountMenu />
      <form action={logout}>
        <button type="submit">
          <span className="menuItemArt" aria-hidden="true" />
          Выйти из аккаунта
        </button>
      </form>
    </aside>
  );
}
