import { Avatar } from "../components/ui/Avatar";
import Link from "next/link";
import { sections } from "./profile";

import { useRouter } from "next/navigation";
import { Clock3, Diamond, Shirt, Swords, Trophy } from "lucide-react";
import { FaDiscord } from "react-icons/fa";
import { Button } from "../components/ui/Button";
import { ScenePanel } from "../components/ui/ScenePanel";
import { Skeleton } from "../components/ui/Skeleton";
import { PageSkeleton } from "../components/ui/PageSkeleton";
import {
  formatDateLong,
  formatMinutes,
  formatNumber,
  pluralizeDays,
  skinUrlForPlayer,
} from "../lib/format";
import type { ActivityGoal, AuthUser } from "../lib/types";
import { DepthCard } from "./DepthCard";
import { Status } from "./Status";
import { useActivitySummary, useAccountResource } from "./AccountData";
function goalTarget(goal: ActivityGoal): string {
  if (goal.metric === "minutes") {
    return `${Math.round(goal.target / 60)} ч`;
  }
  return `${goal.target} дн.`;
}

export function Overview({ user, player }: { user: AuthUser; player: string }) {
  const skin = skinUrlForPlayer(player);
  const discordName = user.globalName || user.username;
  const head = <Avatar skin={skin} />;
  return (
    <>
      <ScenePanel className="playerScene world0" image="explorer">
        <div className="playerTag">
          {head}
          <strong>{user.isSponsor ? "Спонсор Lumona" : "Житель Lumona"}</strong>
        </div>
        <h1>{player}</h1>
        <Link
          href={`/players/${encodeURIComponent(player)}`}
          className="gameLink"
        >
          Публичный профиль →
        </Link>
        <small>С нами с {formatDateLong(user.createdAt)}</small>
        <Button
          variant="primary"
          startIcon={<Shirt size={18} />}
          href={sections.wardrobe.href}
        >
          В гардероб
        </Button>
      </ScenePanel>
      <Status initialDescription={user.description} />

      <QuickStats />
      <OverviewGoals />
      <div className="profileLinks">
        <h2>Аккаунты</h2>
        <div>
          {head}
          <div>
            <small>Minecraft</small>
            {player}
          </div>
        </div>
        <div>
          {user.avatarUrl ? (
            <img
              className="profileAvatar"
              src={user.avatarUrl}
              alt=""
              referrerPolicy="no-referrer"
            />
          ) : (
            <FaDiscord size={27} />
          )}
          <div>
            <small>Discord</small>
            {discordName}
          </div>
        </div>
      </div>
    </>
  );
}
const METRIC_IMAGES = ["camera", "lore-book", "item1", "item2"] as const;

function QuickStats() {
  const router = useRouter();
  const { summary: activity, loading: activityLoading } = useActivitySummary();
  const bank = useAccountResource((r) => r.bank);
  const balance = bank.data?.cards.reduce(
    (total, card) => total + card.balance,
    0,
  );
  const metrics = [
    {
      title: "Наиграно",
      icon: Clock3,
      value: activity ? formatMinutes(activity.minutes) : null,
      note: "Время на сервере",
      href: sections.statistics.href,
      image: METRIC_IMAGES[0],
    },
    {
      title: "Дней в игре",
      icon: Trophy,
      value: activity ? String(activity.days) : null,
      note: "Активные дни",
      href: sections.statistics.href,
      image: METRIC_IMAGES[1],
    },
    {
      title: "Лучшая серия",
      icon: Swords,
      value: activity ? pluralizeDays(activity.streak) : null,
      note: "Дней подряд",
      href: sections.statistics.href,
      image: METRIC_IMAGES[2],
    },
    {
      title: "Баланс",
      icon: Diamond,
      value: balance != null ? `${formatNumber(balance)} АР` : null,
      note: "На картах банка",
      href: sections.bank.href,
      image: METRIC_IMAGES[3],
    },
  ];

  return (
    <div className="quickStats">
      {metrics.map(({ title, icon: Icon, value, note, href, image }) => (
        <DepthCard
          image={image}
          key={title}
          onClick={() => router.push(href, { scroll: false })}
        >
          <small>
            <Icon size={16} />
            {title}
          </small>
          <strong>
            {value ??
              ((
                href === sections.bank.href ? bank.loading : activityLoading
              ) ? (
                <span role="status" aria-label={"Загрузка показателя " + title}>
                  <Skeleton width="62%" height="0.85em" />
                </span>
              ) : (
                "—"
              ))}
          </strong>
          <small>{note}</small>
        </DepthCard>
      ))}
    </div>
  );
}
function OverviewGoals() {
  const {
    summary: activity,
    loading: activityLoading,
    error: activityError,
    onRetry: loadActivity,
  } = useActivitySummary();
  const earnedGoals = activity?.goals.filter((goal) => goal.earned).length ?? 0;

  return (
    <div className="badgePanel">
      <h2>
        Достижения
        {activity && (
          <small>
            {" "}
            · {earnedGoals} из {activity.goals.length}
          </small>
        )}
      </h2>
      {activityLoading && !activity ? (
        <PageSkeleton view="goals" />
      ) : activityError && !activity ? (
        <p role="alert">
          {activityError}{" "}
          <button type="button" onClick={loadActivity}>
            Повторить
          </button>
        </p>
      ) : (
        <div className="badgeList">
          {(activity?.goals ?? []).map((goal, index) => (
            <div key={goal.id}>
              <img src={`/item${index % 3}.webp`} alt="" />
              <div>
                <strong>{goal.name}</strong>
                <small>
                  {goal.earned ? "Получено" : `Цель: ${goalTarget(goal)}`}
                </small>
                <progress
                  value={goal.earned ? 1 : 0}
                  max={1}
                  aria-label={goal.name}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
