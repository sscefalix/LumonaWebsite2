import { FooterFox } from "../ui/FooterFox";
import { Nav } from "../ui/Navigation";
import { Logo } from "../ui/Logo";
import { CopyIP } from "../ui/CopyButton";
import { Social } from "../ui/Social";
import { ArrowUp } from "lucide-react";
import { version } from "../../server";

export function Footer() {
  return (
    <footer className="siteFooter">
      <div className="footerMain" data-reveal="">
        <div className="footerIdentity">
          <Logo />
          <p>
            Ванильное выживание
            <br />
            Minecraft Java Edition {version}
          </p>
        </div>
        <div>
          <h3>Навигация</h3>
          <Nav />
        </div>
        <div>
          <h3>Адрес сервера</h3>
          <CopyIP />
        </div>
        <div>
          <h3>Сообщество</h3>
          <div className="networks">
            <Social />
            <Social name="Telegram" />
            <Social name="VK" />
          </div>
        </div>
      </div>
      <div className="footerMark" data-reveal="art" aria-hidden="true">
        <span>LUM</span>
        <FooterFox />
        <span>NA</span>
      </div>
      <div className="legal" data-reveal="">
        <span>© {new Date().getFullYear()} Lumona</span>
        <span>Сервер не связан с Mojang или Microsoft.</span>
        <a className="back" href="#home">
          Наверх <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  );
}
