import "@fontsource-variable/onest";
import type { Metadata } from "next";
import Script from "next/script";
import type { ReactNode } from "react";
import "./style.css";
import "./sections.css";
import "./home.css";
import "./brand.css";
import "./alpine.css";
import "./faq.css";
import "./patterns.css";
import "./footer.css";
import "./online.css";
import "./interactions.css";
import "./world.css";
import "./season.css";
import { PixelBackdrop } from "./components/ui/PixelBackdrop";
import { themeCss } from "./theme";
import { restoreTheme } from "./themePreference";

export const metadata: Metadata = {
  icons: { icon: "/lumona.png" },
  title: "Lumona — ванильный Minecraft SMP сервер",
  description:
    "Один мир. Тысячи историй. Исследуй мир Lumona, строй города с друзьями и присоединяйся к сообществу Minecraft Java Edition.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <style>{themeCss}</style>
      </head>
      <body>
        <Script
          id="restore-theme"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: restoreTheme }}
        />
        <PixelBackdrop />
        {children}
      </body>
    </html>
  );
}
