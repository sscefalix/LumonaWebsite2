import type { Metadata } from "next";
import { Header } from "../components/sections/Header";
import { skinUrlForPlayer } from "../lib/format";
import type { StaffMember } from "../lib/types";
import { getCurrentAuthUser } from "../../server/modules/auth/current-user";
import { getContentService } from "../../server/http/endpoints/content.endpoints";
import { StaffDirectory } from "./StaffDirectory";
import "./staff.css";

export const metadata: Metadata = {
  title: "Состав — Lumona SMP",
  description:
    "Команда сервера Lumona SMP: администрация, модераторы и разработчики.",
};

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const user = await getCurrentAuthUser();
  const skin = user?.minecraft
    ? skinUrlForPlayer(user.minecraft.player)
    : undefined;
  let members: StaffMember[] | null = null;
  try {
    members = await getContentService().listStaff();
  } catch {
    members = null;
  }
  return (
    <>
      <Header skin={skin} />
      <main className="staffPage">
        <div className="pageHeading">
          <small>Команда</small>
          <h1>Состав Lumona</h1>
          <p>
            Люди, которые развивают сервер, следят за порядком и помогают
            игрокам.
          </p>
        </div>
        <StaffDirectory members={members} failed={members === null} />
      </main>
    </>
  );
}
