import { Header } from "./components/sections/Header";
import { Hero } from "./components/sections/Hero";
import { Benefits } from "./components/sections/Benefits";
import { Start } from "./components/sections/Start";
import { FAQ } from "./components/sections/FAQ";
import { Invitation } from "./components/sections/Invitation";
import { Footer } from "./components/sections/Footer";
import { MotionProvider } from "./components/ui/MotionProvider";
import { currentPlayer, previewEnabled } from "./login/session";
export default async function Page() {
  const player = await currentPlayer();
  return (
    <MotionProvider>
      <Header signedIn={!!player || (await previewEnabled())} />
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
