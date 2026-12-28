import { ScenePanel } from "../ui/ScenePanel";
import { benefits } from "../../content";
export function Benefits() {
  return (
    <section id="about">
      <h2 data-reveal="">Почему Lumona?</h2>
      {benefits.map(([title, desc], index) => (
        <ScenePanel
          key={title}
          className={"story" + index}
          image={"story" + index}
        >
          <h3>{title}</h3>
          <p>{desc}</p>
        </ScenePanel>
      ))}
    </section>
  );
}
