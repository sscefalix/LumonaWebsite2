import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck, Star, Trophy } from "lucide-react";
import { CopyButton } from "../../components/ui/CopyButton";
import { Header } from "../../components/sections/Header";
import { Viewer } from "../../account/Viewer";
import { skinStyle } from "../../utils/skin";
import {
  avatarUrlForPlayer,
  formatDateLong,
  skinUrlForPlayer,
} from "../../lib/format";
import { getSettings } from "../../../server/config";
import { getCurrentAuthUser } from "../../../server/modules/auth/current-user";
import { getProfileService } from "../../../server/modules/profile/profile.service";
import type { PublicPlayer } from "../../lib/types";
import "./players.css";

type Props = { params: Promise<{ player: string }> };

export const dynamic = "force-dynamic";

function loadProfile(raw: string): PublicPlayer | null {
  let nickname = raw;
  try {
    nickname = decodeURIComponent(raw);
  } catch {
    // Оставляем исходный сегмент.
  }
  try {
    return getProfileService().publicPlayer(nickname);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { player } = await params;
  const profile = loadProfile(player);
  return {
    title: `${profile?.player ?? "Профиль игрока"} — Lumona SMP`,
    robots: { index: false },
  };
}

function goalDescription(metric: string, target: number): string {
  if (metric === "minutes")
    return `Время на сервере — ${Math.round(target / 60)} ч`;
  if (metric === "days") return `Дней в игре — ${target}`;
  return `Дней подряд — ${target}`;
}

export default async function PlayerPage({ params }: Props) {
  const { player } = await params;
  const profile = loadProfile(player);
  if (!profile) notFound();

  const user = await getCurrentAuthUser();
  const viewerSkin = user?.minecraft
    ? skinUrlForPlayer(user.minecraft.player)
    : undefined;
  const profileUrl = `${getSettings().frontendUrl}/players/${encodeURIComponent(profile.player)}`;
  const skinUrl = skinUrlForPlayer(profile.player);

  return (
    <>
      <Header skin={viewerSkin} />
      <main className="playersPage">
        <section className="playerHero">
          <div className="playerHeroBackdrop" aria-hidden="true" />
          <div className="playerHeroTop">
            <div
              className="playerHeroPortrait"
              style={skinStyle(skinUrl)}
              aria-hidden="true"
            />
            <div className="playerHeroIdentity">
              <small>Игрок Lumona</small>
              <h1>{profile.player}</h1>
              <div className="playerBadges">
                {profile.isSponsor && (
                  <span className="playerBadge">
                    <Star size={14} /> Спонсор
                  </span>
                )}
                <span className="playerBadge">
                  <ShieldCheck size={14} /> С нами с{" "}
                  {formatDateLong(profile.createdAt)}
                </span>
                <span className="playerBadge">
                  <Trophy size={14} /> Достижений: {profile.achievements.length}
                </span>
              </div>
            </div>
            <CopyButton
              value={profileUrl}
              confirmation="Ссылка скопирована"
              variant="secondary"
            />
          </div>
        </section>

        <div className="playerBody">
          <section className="playerCard">
            <h2>Достижения</h2>
            {!profile.achievements.length && (
              <p>У игрока пока нет полученных достижений.</p>
            )}
            <div className="playerAchievements">
              {profile.achievements.map((achievement) => (
                <div className="playerAchievement" key={achievement.id}>
                  <img src={avatarUrlForPlayer(profile.player)} alt="" />
                  <div>
                    <strong>{achievement.name}</strong>
                    <small>
                      {goalDescription(achievement.metric, achievement.target)}
                    </small>
                  </div>
                  <Trophy size={16} />
                </div>
              ))}
            </div>
          </section>

          <section className="playerCard playerSkinCard">
            <h2>Скин игрока</h2>
            <Viewer skin={skinUrl} />
          </section>
        </div>
      </main>
    </>
  );
}
