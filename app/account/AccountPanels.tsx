import { useState, useEffect } from "react";
import type { AuthUser } from "../lib/types";
import { sections, type Section } from "./profile";
import { Overview } from "./Overview";
import { useActivitySummary } from "./AccountData";
import { Bank } from "./Bank";
import { Penalties } from "./Penalties";
import { Wardrobe } from "./Wardrobe";
import { Activity } from "./Activity";
import { LumonaPass } from "./LumonaPass";
import { Quests } from "./Quests";
import { Rankings } from "./Rankings";
import { Achievements } from "./Achievements";

function Progress({ achievements }: { achievements: boolean }) {
  const props = useActivitySummary();
  return achievements ? <Achievements {...props} /> : <Activity {...props} />;
}
type PanelProps = { tab: Section; player: string; user: AuthUser };
function Panel({ tab, player, user }: PanelProps) {
  switch (tab) {
    case "overview":
      return <Overview player={player} user={user} />;
    case "wardrobe":
      return <Wardrobe player={player} />;
    case "statistics":
    case "achievements":
      return <Progress achievements={tab === "achievements"} />;
    case "punishments":
      return <Penalties />;
    case "pass":
      return <LumonaPass player={player} />;
    case "quests":
      return <Quests player={player} />;
    case "rankings":
      return <Rankings player={player} />;
    case "bank":
      return null;
  }
}
export function AccountPanels(props: PanelProps) {
  const { tab, user, player } = props;
  const banking = tab === "bank";
  // Keep the selected card, filters and transfer draft after the first visit.
  const [visitedBank, rememberBank] = useState(banking);
  useEffect(() => {
    if (banking) rememberBank(true);
  }, [banking]);
  return (
    <>
      {(banking || visitedBank) && (
        <div hidden={!banking}>
          <Bank name={player} isSponsor={user.isSponsor} active={banking} />
        </div>
      )}
      {!banking && (
        <div
          className={tab === "overview" ? "tabPane overview" : "tabPane"}
          key={tab}
        >
          {tab !== "overview" && tab !== "punishments" && (
            <h1>{sections[tab].title}</h1>
          )}
          <Panel {...props} />
        </div>
      )}
    </>
  );
}
