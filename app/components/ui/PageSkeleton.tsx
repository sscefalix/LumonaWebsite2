import { Skeleton as Block, SkeletonGroup } from "./Skeleton";
import css from "./PageSkeleton.module.css";

const names = {
  bank: "банка",
  wardrobe: "гардероба",
  rankings: "рейтинга",
  activity: "статистики",
  achievements: "достижений",
  goals: "целей",
  shop: "товаров",
  staff: "команды",
  wiki: "вики",
  article: "статьи",
  player: "профиля",
};
type View = keyof typeof names;
function Lines({ wide = false }: { wide?: boolean }) {
  return (
    <div className={css.lines}>
      <Block width={wide ? "90%" : "64%"} height={16} />
      <Block width={wide ? "75%" : "44%"} height={11} />
    </div>
  );
}
function Rows({ count = 3 }: { count?: number }) {
  return (
    <div className={css.rows}>
      {Array.from({ length: count }, (_, i) => (
        <div className={css.row} key={i}>
          <Block width={42} height={42} radius={12} />
          <Lines wide={i % 2 === 0} />
          <Block width="16%" height={14} />
        </div>
      ))}
    </div>
  );
}
function Grid({
  count = 6,
  compact = false,
}: {
  count?: number;
  compact?: boolean;
}) {
  return (
    <div className={compact ? css.compact : css.grid}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={css.tile}>
          <Block height={compact ? 84 : 154} radius={16} />
          <Lines />
          <Block width="52%" height={32} radius={10} />
        </div>
      ))}
    </div>
  );
}
function Body({ view }: { view: View }) {
  switch (view) {
    case "bank":
      return (
        <>
          <div className={css.split}>
            <div className={css.stack}>
              <Block width="45%" />
              <Block width="66%" height={52} />
              <Block width="86%" height={42} radius={14} />
            </div>
            <Block height={202} radius={19} />
          </div>
          <div className={css.pair}>
            <Rows count={4} />
            <Rows />
          </div>
        </>
      );
    case "rankings":
      return (
        <>
          <div className={css.podium}>
            {[0, 1, 2].map((i) => (
              <div key={i} className={css.tile}>
                <Block width="60%" height={i === 1 ? 150 : 118} radius={15} />
                <Lines />
              </div>
            ))}
          </div>
          <Rows count={5} />
        </>
      );
    case "wardrobe":
      return (
        <>
          <Block width="54%" height={38} radius={12} />
          <div className={css.split}>
            <div className={css.catalog}>
              <Block height={46} radius={14} />
              <Grid compact />
            </div>
            <div className={css.tile}>
              <Block height={312} radius={18} />
              <Lines />
              <Block height={42} radius={14} />
            </div>
          </div>
        </>
      );
    case "activity":
      return (
        <>
          <div className={css.stack}>
            <Block width="36%" height={24} />
            <Block width="56%" height={52} />
            <Block height={10} />
          </div>
          <Rows count={4} />
        </>
      );
    case "achievements":
      return (
        <>
          <Block width="64%" height={42} radius={12} />
          <Grid compact />
        </>
      );
    case "goals":
      return <Rows />;
    case "shop":
      return <Grid />;
    case "staff":
      return (
        <>
          <Block width="44%" height={44} radius={14} />
          <Grid />
        </>
      );
    case "wiki":
      return (
        <>
          <Block height={48} radius={16} />
          <Rows count={6} />
        </>
      );
    case "article":
      return (
        <div className={css.stack}>
          <Block height={210} radius={18} />
          {[1, 2, 3, 4].map((i) => (
            <Lines wide key={i} />
          ))}
        </div>
      );
    case "player":
      return (
        <>
          <Block height={246} radius={26} />
          <div className={css.split}>
            <Rows count={5} />
            <Block height={310} radius={22} />
          </div>
        </>
      );
  }
}
export function PageSkeleton({ view }: { view: View }) {
  return (
    <SkeletonGroup label={"Загрузка " + names[view]} className={css.root}>
      <Body view={view} />
    </SkeletonGroup>
  );
}
export function RouteSkeleton({
  view,
}: {
  view: "staff" | "wiki" | "article" | "player";
}) {
  return (
    <div className={css.page}>
      <div className={css.header}>
        <Block width={126} height={38} />
        <Block width="38%" height={34} />
        <Block width={90} height={38} />
      </div>
      {view !== "player" && <Block width="46%" height={46} radius={12} />}
      <PageSkeleton view={view} />
    </div>
  );
}
