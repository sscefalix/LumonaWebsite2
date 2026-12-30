import { Header } from "./components/sections/Header";
import { Hero } from "./components/sections/Hero";
import { Benefits } from "./components/sections/Benefits";
import { Start } from "./components/sections/Start";
import { FAQ } from "./components/sections/FAQ";
import { Invitation } from "./components/sections/Invitation";
import { Footer } from "./components/sections/Footer";
import { MotionProvider } from "./components/ui/MotionProvider";
import { skinUrlForPlayer } from "./lib/format";
import { getCurrentAuthUser } from "../server/modules/auth/current-user";

export default async function Page() {
  const user = await getCurrentAuthUser();
  const skin = user?.minecraft
    ? skinUrlForPlayer(user.minecraft.player)
    : undefined;

  return (
    <MotionProvider>
      <Header skin={skin} />
      <main>
        <Hero />
        <div className="wrap">
          <Benefits />
          <Start />
          <FAQ />
        </div>
        <Invitation />
      </main>
      <Footer />
    </MotionProvider>
  );
}
