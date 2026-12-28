import { ScenePanel } from "../ui/ScenePanel";
import { CopyIP } from "../ui/CopyButton";
import { version } from "../../server";
import { Social } from "../ui/Social";
export function Invitation() {
  return (
    <section className="wrap" aria-labelledby="invite-title">
      <ScenePanel className="invitation" image="camp">
        <h2 id="invite-title">
          Заглядывай
          <br />
          на огонёк
        </h2>
        <p>
          Скопируй адрес и добавь Lumona в список серверов Minecraft Java
          Edition {version}.
        </p>
        <div className="buttons">
          <CopyIP variant="primary" />
          <Social label />
        </div>
      </ScenePanel>
    </section>
  );
}
