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
  formatMinutes,
  formatNumber,
  pluralizeDays,
  skinUrlForPlayer,
} from "../../lib/format";
import { getSettings } from "../../../server/config";
import { getCurrentAuthUser } from "../../../server/modules/auth/current-user";
import { getProfileService } from "../../../server/modules/profile/profile.service";
import type { PublicPlayer } from "../../lib/types";
import "./players.css";

type Props = { params: Promise<{ player: string }> };

export const dynamic = "force-dynamic";

async function loadProfile(raw: string): Promise<PublicPlayer | null> {
  let nickname = raw;
  try {
    nickname = decodeURIComponent(raw);
  } catch {
    // Оставляем исходный сегмент.
  }
  try {
    return await getProfileService().publicPlayer(nickname);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { player } = await params;
  const profile = await loadProfile(player);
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
  const profile = await loadProfile(player);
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
                {profile.stats && (
                  <span className="playerBadge">
                    {profile.stats.online
                      ? `В сети${profile.stats.server ? ` · ${profile.stats.server}` : ""}`
                      : "Не в сети"}
                  </span>
                )}
              </div>
            </div>
            <CopyButton
              value={profileUrl}
              confirmation="Ссылка скопирована"
              variant="secondary"
            />
          </div>
        </section>

        <section className="playerCard">
          <h2>Статистика</h2>
          {profile.stats ? (
            <div className="playerStatsGrid">
              <div className="playerStat">
                <small>Время в игре</small>
                <strong>{formatMinutes(profile.stats.minutes)}</strong>
              </div>
              <div className="playerStat">
                <small>Активные дни</small>
                <strong>{pluralizeDays(profile.stats.days)}</strong>
              </div>
              <div className="playerStat">
                <small>Лучшая серия</small>
                <strong>{pluralizeDays(profile.stats.bestStreak)}</strong>
              </div>
              <div className="playerStat">
                <small>Убито игроков</small>
                <strong>{formatNumber(profile.stats.playerKills)}</strong>
              </div>
              <div className="playerStat">
                <small>Смертей</small>
                <strong>{formatNumber(profile.stats.deaths)}</strong>
              </div>
              <div className="playerStat">
                <small>Убито мобов</small>
                <strong>{formatNumber(profile.stats.mobKills)}</strong>
              </div>
              <div className="playerStat">
                <small>Сломано блоков</small>
                <strong>{formatNumber(profile.stats.blocksMined)}</strong>
              </div>
              <div className="playerStat">
                <small>Поставлено блоков</small>
                <strong>{formatNumber(profile.stats.blocksPlaced)}</strong>
              </div>
              <div className="playerStat">
                <small>Пройдено</small>
                <strong>
                  {formatNumber(profile.stats.distanceMeters, 1)} м
                </strong>
              </div>
              <div className="playerStat">
                <small>Достижений</small>
                <strong>{formatNumber(profile.stats.advancements)}</strong>
              </div>
            </div>
          ) : (
            <p>Статистика временно недоступна.</p>
          )}
        </section>

        <div className="playerBody">
          <section className="playerCard">
            <h2>Достижения</h2>
            {profile.stats && !profile.achievements.length && (
              <p>У игрока пока нет полученных достижений.</p>
            )}
            {!profile.stats && <p>Достижения временно недоступны.</p>}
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
