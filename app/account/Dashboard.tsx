"use client";
import { useEffect, useState } from "react";
import {
  Camera,
  Clock3,
  Diamond,
  ImageIcon,
  Shirt,
  Swords,
  Trophy,
} from "lucide-react";
import { FaDiscord } from "react-icons/fa";
import { motion } from "framer-motion";
import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { Button } from "../components/ui/Button";
import { ActiveGlass } from "../components/ui/Navigation";
import { ScenePanel } from "../components/ui/ScenePanel";
import { demoSkin } from "../server";
import { skinStyle } from "../utils/skin";
import { logout } from "../login/actions";
import { Bank } from "./Bank";
import { Skin, Winter } from "./Art";
import { DepthCard } from "./DepthCard";
import { Status } from "./Status";
import { Activity } from "./Activity";
import { Achievements } from "./Achievements";
import {
  COVER_IMAGES,
  INITIAL_BALANCE,
  METRIC_IMAGES,
  avatars,
  covers,
  goals,
  routes,
  tabs,
} from "./profile";
import { useTabTransition } from "./useTabTransition";

const LOOK_STORAGE_PREFIX = "lumona.look.";

const metrics = [
  { title: "Наиграно", icon: Clock3, value: "37 ч", note: "22 ч за неделю" },
  { title: "Достижения", icon: Trophy, value: "1 / 3", note: "Одно получено" },
  {
    title: "Лучшее место",
    icon: Swords,
    value: "#66",
    note: "По убийствам мобов",
  },
  {
    title: "Баланс",
    icon: Diamond,
    value: "915 АР",
    note: "На четырёх картах",
  },
];

function isValidIndex(value: unknown, length: number): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value < length
  );
}

function tabFromSegment(segment: string | null): number {
  if (!segment) return 0;
  const index = routes.findIndex((route) => route === `/account/${segment}`);
  return index === -1 ? 0 : index;
}

type DashboardProps = {
  name: string;
  profileKey: string;
  children: React.ReactNode;
};

export function Dashboard({ children, name, profileKey }: DashboardProps) {
  const router = useRouter();
  const segment = useSelectedLayoutSegment();
  const selected = tabFromSegment(segment);
  const { tab, body, leaving } = useTabTransition(selected);
  const [cover, setCover] = useState(0);
  const [avatar, setAvatar] = useState(0);
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const lookKey = `${LOOK_STORAGE_PREFIX}${profileKey}`;

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem(lookKey) ?? "null",
      );
      if (!Array.isArray(stored)) return;
      const [storedCover, storedAvatar] = stored;
      if (isValidIndex(storedCover, covers.length)) setCover(storedCover);
      if (isValidIndex(storedAvatar, avatars.length)) setAvatar(storedAvatar);
    } catch {
      // Повреждённые настройки внешнего вида игнорируем.
    }
  }, [lookKey]);

  function applyLook(nextCover: number, nextAvatar: number) {
    setCover(nextCover);
    setAvatar(nextAvatar);
    try {
      localStorage.setItem(lookKey, JSON.stringify([nextCover, nextAvatar]));
    } catch {
      // Без хранилища выбор действует до перезагрузки.
    }
  }

  const head = avatar ? (
    <img className="profileAvatar" src={`/item${avatar - 1}.webp`} alt="" />
  ) : (
    <span
      className="skinHead"
      style={demoSkin ? skinStyle(demoSkin) : undefined}
    />
  );

  const banner = (
    <div className={`profileCover cover${cover}`}>
      {!cover && <Winter />}
      <Skin />
      <div className="coverTools">
        <button
          type="button"
          onClick={() => applyLook((cover + 1) % covers.length, avatar)}
        >
          <ImageIcon size={15} />
          Фон
        </button>
        <button
          type="button"
          onClick={() => applyLook(cover, (avatar + 1) % avatars.length)}
        >
          <Camera size={15} />
          Аватарка
        </button>
      </div>
    </div>
  );

  return (
    <div className="accountLayout">
      <aside className="profileSide">
        <div className="sideUser">
          {head}
          <div>
            <strong>{name}</strong>
            <small>Личный кабинет</small>
          </div>
        </div>
        <motion.div layoutScroll className="tabList">
          {tabs.map((title, index) => (
            <Link
              href={routes[index]}
              scroll={false}
              key={title}
              aria-current={selected === index ? "page" : undefined}
            >
              {selected === index && <ActiveGlass id="player-tab" />}
              <span className="menuItemArt" aria-hidden="true" />
              {title}
            </Link>
          ))}
        </motion.div>
        <form action={logout}>
          <button type="submit">
            <span className="menuItemArt" aria-hidden="true" />
            Выйти из аккаунта
          </button>
        </form>
      </aside>
      <div
        className="accountBody"
        ref={body}
        inert={leaving}
        aria-busy={leaving}
      >
        <div hidden={tab !== 3}>
          <Bank name={name} onBalance={setBalance} />
        </div>
        {tab !== 3 && (
          <div className={tab === 0 ? "tabPane overview" : "tabPane"} key={tab}>
            {tab === 0 ? (
              <>
                <ScenePanel
                  className={`playerScene world${cover}`}
                  image={COVER_IMAGES[cover]}
                >
                  <div className="playerTag">
                    {head}
                    <strong>Житель Lumona</strong>
                  </div>
                  <h1>{name}</h1>
                  <small>С нами с 10 декабря · Не в игре</small>
                  <Button
                    variant="primary"
                    startIcon={<Shirt size={18} />}
                    href={routes[1]}
                  >
                    В гардероб
                  </Button>
                </ScenePanel>
                <Status storageKey={`lumona.status.${profileKey}`} />
                <div className="quickStats">
                  {metrics.map(({ title, icon: Icon, value, note }, index) => (
                    <DepthCard
                      image={METRIC_IMAGES[index]}
                      key={title}
                      onClick={() =>
                        router.push(index === 3 ? routes[3] : routes[2], {
                          scroll: false,
                        })
                      }
                    >
                      <small>
                        <Icon size={16} />
                        {title}
                      </small>
                      <strong>{index === 3 ? `${balance} АР` : value}</strong>
                      <small>{note}</small>
                    </DepthCard>
                  ))}
                </div>
                <div className="badgePanel">
                  <h2>Мои цели</h2>
                  <div className="badgeList">
                    {goals.map((goal, index) => (
                      <div key={goal.name}>
                        <img src={`/item${index}.webp`} alt="" />
                        <div>
                          <strong>{goal.name}</strong>
                          <small>
                            {index
                              ? `${goal.count} / ${goal.total}`
                              : "Выполнено"}
                          </small>
                          <progress
                            value={goal.count}
                            max={goal.total}
                            aria-label={goal.name}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="profileLinks">
                  <h2>Аккаунты</h2>
                  <div>
                    {head}
                    <div>
                      <small>Minecraft</small>
                      {name}
                    </div>
                  </div>
                  <div>
                    <FaDiscord size={27} />
                    <div>
                      <small>Discord</small>
                      {name}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <h1>{tabs[tab]}</h1>
                {tab === 1 && (
                  <section className="profileTop">
                    {banner}
                    {[covers, avatars].map((options, optionIndex) => (
                      <div className="lookOptions" key={optionIndex}>
                        <h2>{optionIndex ? "Аватарка" : "Обложка"}</h2>
                        {options.map((label, index) => (
                          <button
                            type="button"
                            key={label}
                            aria-pressed={
                              (optionIndex ? avatar : cover) === index
                            }
                            onClick={() =>
                              optionIndex
                                ? applyLook(cover, index)
                                : applyLook(index, avatar)
                            }
                          >
                            {optionIndex ? (
                              index ? (
                                <img src={`/item${index - 1}.webp`} alt="" />
                              ) : (
                                <Skin />
                              )
                            ) : null}
                            {label}
                          </button>
                        ))}
                      </div>
                    ))}
                  </section>
                )}
                {tab === 2 && (
                  <>
                    <Activity />
                    <Achievements />
                  </>
                )}
                {tab === 4 && (
                  <ScenePanel className="playerScene" image="lore-book">
                    <h2>Активных наказаний нет</h2>
                    <p>В истории нет предупреждений, мутов или блокировок.</p>
                  </ScenePanel>
                )}
              </>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
