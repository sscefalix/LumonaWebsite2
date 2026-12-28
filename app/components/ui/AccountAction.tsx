import { UserRound } from "lucide-react";
import { useId } from "react";
import { HeaderAction } from "./HeaderAction";
import { accountUrl } from "../../server";
import { skinStyle } from "../../utils/skin";

const LABEL = "Личный кабинет";
const UNAVAILABLE_MESSAGE = "Личный кабинет пока недоступен.";

export function AccountAction({ skin }: { skin?: string }) {
  const noticeId = useId();

  if (!skin) {
    return (
      <HeaderAction href="/login" label={LABEL} message={UNAVAILABLE_MESSAGE}>
        <UserRound size={20} strokeWidth={2.4} />
      </HeaderAction>
    );
  }

  const avatar = {
    className: "skinHead",
    title: LABEL,
    "aria-label": LABEL,
    style: skinStyle(skin),
  };

  if (accountUrl) return <a {...avatar} href={accountUrl} />;

  return (
    <>
      <button {...avatar} type="button" popoverTarget={noticeId} />
      <div id={noticeId} popover="auto" className="actionNotice" role="status">
        {UNAVAILABLE_MESSAGE}
      </div>
    </>
  );
}
