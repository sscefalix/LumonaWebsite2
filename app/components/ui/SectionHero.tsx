import "./sectionHero.css";

const sections = {
  wiki: [
    "Вики",
    "Как попасть на сервер, где поселиться и с чего начать строительство первого дома.",
  ],
  staff: [
    "Команда",
    "Знакомься с теми, кто развивает Lumona, помогает игрокам и следит за порядком.",
  ],
};

export function SectionHero({ section }: { section: keyof typeof sections }) {
  const [title, description] = sections[section];
  return (
    <section className="sectionBanner">
      <div>
        <h1>
          {title} <span>Lumona</span>
        </h1>
        <p>{description}</p>
      </div>
      <div className="sectionArt" aria-hidden="true">
        <img
          src={`/images/artwork/${section}-hero.webp`}
          alt=""
          fetchPriority="high"
        />
      </div>
    </section>
  );
}
